'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Vapi from '@vapi-ai/web';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { DEFAULT_VOICE, VOICE_SETTINGS, ASSISTANT_ID } from '@/lib/constants';
import { getVoice } from '@/lib/utils';
import { IBook, Messages } from '@/types';
import { sessionApi, vapiApi } from '@/lib/api';

export function useLatestRef<T>(value: T) {
  const ref = useRef(value);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref;
}

const TIMER_INTERVAL_MS = 1000;
const SECONDS_PER_MINUTE = 60;

let vapiInstance: InstanceType<typeof Vapi> | null = null;

export type CallStatus =
  | 'idle'
  | 'connecting'
  | 'starting'
  | 'listening'
  | 'thinking'
  | 'speaking';

export function useVapi(
  book: IBook,
  initialMessages: Messages[] = [],
  initialDuration: number = 0
) {
  const { user, userId, isAuthenticated } = useAuth();
  const { limits } = useSubscription();

  const [status, setStatus] = useState<CallStatus>('idle');
  const [messages, setMessages] = useState<Messages[]>(initialMessages);
  const [currentMessage, setCurrentMessage] = useState('');
  const [currentUserMessage, setCurrentUserMessage] = useState('');
  const [duration, setDuration] = useState(initialDuration);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [isBillingError, setIsBillingError] = useState(false);

  useEffect(() => {
    if (initialMessages && initialMessages.length > 0 && messages.length === 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  useEffect(() => {
    if (initialDuration > 0 && duration === 0) {
      setDuration(initialDuration);
    }
  }, [initialDuration, duration]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const sessionElapsedRef = useRef(0);
  const isStoppingRef = useRef(false);

  const maxDurationSeconds = limits?.maxDurationPerSession
    ? limits.maxDurationPerSession * 60
    : 15 * 60;
  const maxDurationRef = useLatestRef(maxDurationSeconds);
  const durationRef = useLatestRef(duration);
  const messagesRef = useLatestRef(messages);
  const voice = book.persona || DEFAULT_VOICE;

  // Initialize or get Vapi instance
  const getVapiClient = useCallback(async () => {
    if (vapiInstance) return vapiInstance;

    let apiKey = process.env.NEXT_PUBLIC_VAPI_API_KEY;
    try {
      const configRes = await vapiApi.getConfig();
      if (configRes.success && configRes.data?.apiKey) {
        apiKey = configRes.data.apiKey;
      }
    } catch {
      // Use fallback
    }

    if (!apiKey) {
      throw new Error('Vapi API Key is missing. Please set NEXT_PUBLIC_VAPI_API_KEY.');
    }

    vapiInstance = new Vapi(apiKey);
    return vapiInstance;
  }, []);

  // Setup Vapi event handlers
  useEffect(() => {
    let client: InstanceType<typeof Vapi> | null = null;

    const setupVapi = async () => {
      try {
        client = await getVapiClient();

        const handlers = {
          'call-start': () => {
            isStoppingRef.current = false;
            setStatus('starting');
            setCurrentMessage('');
            setCurrentUserMessage('');

            startTimeRef.current = Date.now();
            sessionElapsedRef.current = 0;
            const baseDuration = initialDuration;

            timerRef.current = setInterval(() => {
              if (startTimeRef.current) {
                const elapsed = Math.floor(
                  (Date.now() - startTimeRef.current) / TIMER_INTERVAL_MS
                );
                sessionElapsedRef.current = elapsed;
                const newDuration = baseDuration + elapsed;
                setDuration(newDuration);

                // Enforce time limits
                if (newDuration >= maxDurationRef.current) {
                  client?.stop();
                  setLimitError(
                    `Session time limit (${Math.floor(
                      maxDurationRef.current / SECONDS_PER_MINUTE
                    )} minutes) reached. Upgrade your plan for longer sessions.`
                  );
                }
              }
            }, TIMER_INTERVAL_MS);
          },

          'call-end': () => {
            setStatus('idle');
            setCurrentMessage('');
            setCurrentUserMessage('');

            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }

            if (sessionIdRef.current) {
              sessionApi
                .endVoiceSession(
                  sessionIdRef.current,
                  sessionElapsedRef.current,
                  messagesRef.current
                )
                .catch((err) => console.error('Failed to end voice session:', err));
              sessionIdRef.current = null;
            }

            startTimeRef.current = null;
          },

          'speech-start': () => {
            if (!isStoppingRef.current) {
              setStatus('speaking');
            }
          },

          'speech-end': () => {
            if (!isStoppingRef.current) {
              setStatus('listening');
            }
          },

          message: (message: {
            type: string;
            role: string;
            transcriptType: string;
            transcript: string;
          }) => {
            if (message.type !== 'transcript') return;

            if (message.role === 'user' && message.transcriptType === 'final') {
              if (!isStoppingRef.current) {
                setStatus('thinking');
              }
              setCurrentUserMessage('');
            }

            if (message.role === 'user' && message.transcriptType === 'partial') {
              setCurrentUserMessage(message.transcript);
              return;
            }

            if (message.role === 'assistant' && message.transcriptType === 'partial') {
              setCurrentMessage(message.transcript);
              return;
            }

            if (message.transcriptType === 'final') {
              if (message.role === 'assistant') setCurrentMessage('');
              if (message.role === 'user') setCurrentUserMessage('');

              const newMsg: Messages = { role: message.role, content: message.transcript };

              setMessages((prev) => {
                const isDupe = prev.some(
                  (m) => m.role === newMsg.role && m.content === newMsg.content
                );
                const updated = isDupe ? prev : [...prev, newMsg];
                if (sessionIdRef.current && !isDupe) {
                  const sid = sessionIdRef.current;
                  const dur = sessionElapsedRef.current;
                  queueMicrotask(() => {
                    sessionApi
                      .updateSessionMessages(sid, dur, updated)
                      .catch((err) => console.error('Failed to save message:', err));
                  });
                }
                return updated;
              });
            }
          },

          error: (error: Error) => {
            console.error('Vapi error:', error);
            setStatus('idle');
            setCurrentMessage('');
            setCurrentUserMessage('');

            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }

            if (sessionIdRef.current) {
              sessionApi
                .endVoiceSession(
                  sessionIdRef.current,
                  sessionElapsedRef.current,
                  messagesRef.current
                )
                .catch((err) => console.error('Failed to end voice session on error:', err));
              sessionIdRef.current = null;
            }

            const errorMessage = error.message?.toLowerCase() || '';
            if (errorMessage.includes('timeout') || errorMessage.includes('silence')) {
              setLimitError(
                'Session ended due to inactivity. Click the mic to start again.'
              );
            } else if (
              errorMessage.includes('network') ||
              errorMessage.includes('connection')
            ) {
              setLimitError('Connection lost. Please check your internet and try again.');
            } else {
              setLimitError('Session ended. Click the mic to start again.');
            }

            startTimeRef.current = null;
          },
        };

        Object.entries(handlers).forEach(([event, handler]) => {
          client?.on(event as any, handler as any);
        });
      } catch (err) {
        console.error('Failed to init Vapi client:', err);
      }
    };

    setupVapi();

    return () => {
      const currentDuration = sessionElapsedRef.current;
      if (sessionIdRef.current && client) {
        client.stop();
        sessionApi
          .endVoiceSession(sessionIdRef.current, currentDuration, messagesRef.current)
          .catch((err) => console.error('Failed to end voice session on unmount:', err));
        sessionIdRef.current = null;
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [getVapiClient, initialDuration]);

  const start = useCallback(async () => {
    if (!isAuthenticated) {
      setLimitError('Please sign in to start a voice session.');
      return;
    }

    setLimitError(null);
    setIsBillingError(false);
    setStatus('connecting');

    try {
      // 1. Check session limit & create session in backend
      const result = await sessionApi.startVoiceSession(book._id);

      if (!result.success || !result.data) {
        setLimitError(result.error || 'Session limit reached. Please upgrade your plan.');
        setIsBillingError(!!result.isBillingError);
        setStatus('idle');
        return;
      }

      sessionIdRef.current = result.data.sessionId;

      const client = await getVapiClient();
      let assistantId = ASSISTANT_ID;

      try {
        const configRes = await vapiApi.getConfig();
        if (configRes.success && configRes.data?.assistantId) {
          assistantId = configRes.data.assistantId;
        }
      } catch {
        // Fallback to constants
      }

      const firstMessage = `Hey, good to meet you. Quick question before we dive in - have you actually read ${book.title} yet, or are we starting fresh?`;

      await client.start(assistantId, {
        firstMessage,
        variableValues: {
          title: book.title,
          author: book.author,
          bookId: book._id,
        },
        voice: {
          provider: '11labs' as const,
          voiceId: getVoice(voice).id,
          model: 'eleven_turbo_v2_5' as const,
          stability: VOICE_SETTINGS.stability,
          similarityBoost: VOICE_SETTINGS.similarityBoost,
          style: VOICE_SETTINGS.style,
          useSpeakerBoost: VOICE_SETTINGS.useSpeakerBoost,
        },
      });
    } catch (err: any) {
      console.error('Failed to start call:', err);
      setStatus('idle');
      setLimitError(
        err.message || 'Failed to start voice session. Please try again later.'
      );
      if (err.isBillingError) {
        setIsBillingError(true);
      }
    }
  }, [book._id, book.title, book.author, voice, isAuthenticated, getVapiClient]);

  const stop = useCallback(async () => {
    isStoppingRef.current = true;
    try {
      const client = await getVapiClient();
      client.stop();
    } catch (e) {
      console.error('Stop error:', e);
    }
  }, [getVapiClient]);

  const clearError = useCallback(() => {
    setLimitError(null);
    setIsBillingError(false);
  }, []);

  const isActive =
    status === 'starting' ||
    status === 'listening' ||
    status === 'thinking' ||
    status === 'speaking';

  return {
    status,
    isActive,
    messages,
    currentMessage,
    currentUserMessage,
    duration,
    start,
    stop,
    limitError,
    isBillingError,
    maxDurationSeconds,
    clearError,
  };
}

export default useVapi;
