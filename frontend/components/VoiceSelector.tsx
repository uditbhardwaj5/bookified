'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { voiceCategories, voiceOptions } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { VoiceSelectorProps } from '@/types';
import { Volume2, Square, Loader2 } from 'lucide-react';

const VoiceSelector = ({ value, onChange, disabled, className }: VoiceSelectorProps) => {
    const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
    const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
    const [timeLeft, setTimeLeft] = useState<number>(15);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const stopAudio = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        setPlayingVoiceId(null);
        setIsLoadingAudio(false);
        setTimeLeft(15);
    }, []);

    useEffect(() => {
        return () => {
            stopAudio();
        };
    }, [stopAudio]);

    const handleTogglePreview = (e: React.MouseEvent, voiceId: string) => {
        e.preventDefault();
        e.stopPropagation();

        if (playingVoiceId === voiceId) {
            stopAudio();
            return;
        }

        stopAudio();

        setIsLoadingAudio(true);
        setPlayingVoiceId(voiceId);
        setTimeLeft(15);

        // Load distinct audio sample for this voice
        const previewUrl = `/voices/${voiceId}.mp3?v=${Date.now()}`;
        const audio = new Audio(previewUrl);
        audio.loop = true; // Loop voice sample so preview lasts full 15 seconds
        audioRef.current = audio;

        audio.oncanplaythrough = () => {
            setIsLoadingAudio(false);
        };

        audio.play()
            .then(() => {
                setIsLoadingAudio(false);

                // Precise 15-second countdown timer
                intervalRef.current = setInterval(() => {
                    setTimeLeft((prev) => {
                        if (prev <= 1) {
                            stopAudio();
                            return 15;
                        }
                        return prev - 1;
                    });
                }, 1000);

                timerRef.current = setTimeout(() => {
                    stopAudio();
                }, 15000);
            })
            .catch((err) => {
                console.warn('Audio play error:', err);
                stopAudio();
            });

        audio.onerror = (e) => {
            console.error('Audio load error:', e);
            stopAudio();
        };
    };

    const renderVoiceCard = (voiceId: string) => {
        const voice = voiceOptions[voiceId as keyof typeof voiceOptions];
        const isSelected = value === voiceId;
        const isPlaying = playingVoiceId === voiceId;

        return (
            <Label
                key={voiceId}
                className={cn(
                    'voice-selector-option relative group flex flex-col justify-between p-4 rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden min-h-[150px]',
                    isSelected
                        ? 'voice-selector-option-selected border-[#663820] bg-[#fff6e5]/60 shadow-md ring-1 ring-[#663820]'
                        : 'voice-selector-option-default border-gray-200 bg-white hover:border-[#8B7355]/40 hover:bg-[#f8f4e9]/30',
                    disabled && 'voice-selector-option-disabled'
                )}
            >
                <RadioGroupItem value={voiceId} id={voiceId} className="sr-only" />

                <div className="flex flex-col justify-between h-full w-full gap-3">
                    {/* Top: Name + Radio Dot */}
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2.5">
                            <div className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                                isSelected ? "border-[#663820] bg-[#663820]" : "border-gray-300"
                            )}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                            <span className="font-bold text-[#212a3b] text-base">{voice.name}</span>
                        </div>
                        <p className="text-xs text-[#666] leading-relaxed mt-1">
                            {voice.description}
                        </p>
                    </div>

                    {/* Bottom: Full-Width Dedicated Preview Button */}
                    <button
                        type="button"
                        onClick={(e) => handleTogglePreview(e, voiceId)}
                        disabled={disabled}
                        className={cn(
                            'w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all border cursor-pointer mt-2',
                            isPlaying
                                ? 'bg-[#663820] text-white border-[#663820] shadow-md animate-pulse'
                                : 'bg-[#fff6e5] text-[#663820] border-[#8B7355]/30 hover:bg-[#663820] hover:text-white hover:border-[#663820]'
                        )}
                        title="Listen to 15s voice preview"
                    >
                        {isPlaying ? (
                            isLoadingAudio ? (
                                <div className="flex items-center gap-2">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Loading...</span>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between w-full px-1">
                                    <div className="flex items-center gap-2">
                                        <Square className="w-3.5 h-3.5 fill-current" />
                                        <span>Stop Preview</span>
                                    </div>
                                    <span className="font-mono font-bold text-amber-200 text-xs px-1.5 py-0.5 bg-black/20 rounded">{timeLeft}s</span>
                                </div>
                            )
                        ) : (
                            <div className="flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Preview Voice (15s)</span>
                            </div>
                        )}
                    </button>
                </div>
            </Label>
        );
    };

    return (
        <div className={cn('space-y-6', className)}>
            <RadioGroup
                value={value}
                onValueChange={onChange}
                disabled={disabled}
                className="space-y-8"
            >
                {/* Male Voices */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[#663820] uppercase tracking-wider">Male Voices</h4>
                        <span className="text-xs text-[#888]">Click Preview to hear voice sample</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {voiceCategories.male.map((voiceId) => renderVoiceCard(voiceId))}
                    </div>
                </div>

                {/* Female Voices */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[#663820] uppercase tracking-wider">Female Voices</h4>
                        <span className="text-xs text-[#888]">Click Preview to hear voice sample</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {voiceCategories.female.map((voiceId) => renderVoiceCard(voiceId))}
                    </div>
                </div>
            </RadioGroup>
        </div>
    );
};

export default VoiceSelector;
