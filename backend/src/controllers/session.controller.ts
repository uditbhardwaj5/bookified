import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import VoiceSession from '../models/voice-session.model';
import { PLAN_LIMITS, PLANS, PlanType, getCurrentBillingPeriodStart } from '../config/constants';

export const startVoiceSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const userId = user._id.toString();
    const { bookId } = req.body;

    if (!bookId) {
      res.status(400).json({ success: false, error: 'Book ID is required' });
      return;
    }

    const plan: PlanType = user.plan || PLANS.FREE;
    const limits = PLAN_LIMITS[plan];
    const billingPeriodStart = user.billingPeriodStart || getCurrentBillingPeriodStart();

    // Check monthly session count
    const sessionCount = await VoiceSession.countDocuments({
      userId,
      billingPeriodStart: { $gte: billingPeriodStart },
    });

    if (sessionCount >= limits.maxSessionsPerMonth) {
      res.status(403).json({
        success: false,
        isBillingError: true,
        error: `You have reached the monthly voice session limit for your ${plan} plan (${limits.maxSessionsPerMonth} sessions). Please upgrade your plan for more sessions.`,
      });
      return;
    }

    const session = await VoiceSession.create({
      userId,
      bookId,
      startedAt: new Date(),
      billingPeriodStart,
      durationSeconds: 0,
      messages: [],
    });

    res.status(201).json({
      success: true,
      message: 'Voice session started',
      data: {
        sessionId: session._id.toString(),
        maxDurationMinutes: limits.maxDurationPerSession,
        hasSessionHistory: limits.hasSessionHistory,
      },
    });
  } catch (error: any) {
    console.error('Start session error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to start voice session',
    });
  }
};

export const updateSessionMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: sessionId } = req.params;
    const { durationSeconds, messages } = req.body;

    const session = await VoiceSession.findByIdAndUpdate(
      sessionId,
      {
        durationSeconds: durationSeconds || 0,
        messages: messages || [],
      },
      { new: true }
    );

    if (!session) {
      res.status(404).json({ success: false, error: 'Voice session not found' });
      return;
    }

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error: any) {
    console.error('Update session error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update voice session messages',
    });
  }
};

export const endVoiceSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: sessionId } = req.params;
    const { durationSeconds, messages } = req.body;

    const updateData: any = {
      endedAt: new Date(),
      durationSeconds: durationSeconds || 0,
    };

    if (messages && Array.isArray(messages)) {
      updateData.messages = messages;
    }

    const session = await VoiceSession.findByIdAndUpdate(sessionId, updateData, { new: true });

    if (!session) {
      res.status(404).json({ success: false, error: 'Voice session not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Voice session ended successfully',
      data: session,
    });
  } catch (error: any) {
    console.error('End session error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to end voice session',
    });
  }
};

export const getBookConversations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const userId = user._id.toString();
    const { bookId } = req.params;

    const plan: PlanType = user.plan || PLANS.FREE;
    const limits = PLAN_LIMITS[plan];

    // If free plan does not allow session history, return empty messages list
    if (!limits.hasSessionHistory) {
      res.status(200).json({
        success: true,
        data: {
          messages: [],
          totalDurationSeconds: 0,
          hasSessionHistory: false,
        },
      });
      return;
    }

    const sessions = await VoiceSession.find({ userId, bookId }).sort({ createdAt: 1 }).lean();

    const messages: any[] = [];
    let totalDurationSeconds = 0;

    sessions.forEach((session) => {
      if (session.durationSeconds && typeof session.durationSeconds === 'number') {
        totalDurationSeconds += session.durationSeconds;
      }
      if (session.messages && Array.isArray(session.messages)) {
        session.messages.forEach((m) => {
          messages.push({ role: m.role, content: m.content });
        });
      }
    });

    res.status(200).json({
      success: true,
      data: {
        messages,
        totalDurationSeconds,
        hasSessionHistory: true,
      },
    });
  } catch (error: any) {
    console.error('Get book conversations error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch book conversations',
    });
  }
};
