'use server';

import {EndSessionResult, StartSessionResult, Messages} from "@/types";
import {connectToDatabase} from "@/database/mongoose";
import VoiceSession from "@/database/models/voice-session.model";
import {serializeData} from "@/lib/utils";

export const startVoiceSession = async (clerkId: string, bookId: string): Promise<StartSessionResult> => {
    try {
        await connectToDatabase();

        // Limits/Plan to see whether a session is allowed.
        const { getUserPlan } = await import("@/lib/subscription.server");
        const { PLAN_LIMITS, getCurrentBillingPeriodStart } = await import("@/lib/subscription-constants");

        const plan = await getUserPlan();
        const limits = PLAN_LIMITS[plan];
        const billingPeriodStart = getCurrentBillingPeriodStart();

        const sessionCount = await VoiceSession.countDocuments({
            clerkId,
            billingPeriodStart
        });

        if (sessionCount >= limits.maxSessionsPerMonth) {
            const { revalidatePath } = await import("next/cache");
            revalidatePath("/");

            return {
                success: false,
                error: `You have reached the monthly session limit for your ${plan} plan (${limits.maxSessionsPerMonth}). Please upgrade for more sessions.`,
                isBillingError: true,
            };
        }

        const session = await VoiceSession.create({
            clerkId,
            bookId,
            startedAt: new Date(),
            billingPeriodStart,
            durationSeconds: 0,
        });

        return {
            success: true,
            sessionId: session._id.toString(),
            maxDurationMinutes: limits.maxDurationPerSession,
        }
    } catch (e) {
        console.error('Error starting voice session', e);
        return { success: false, error: 'Failed to start voice session. Please try again later.' }
    }
}

export const saveVoiceSessionMessages = async (sessionId: string, durationSeconds: number, messages: Messages[]): Promise<EndSessionResult> => {
    try {
        await connectToDatabase();

        const result = await VoiceSession.findByIdAndUpdate(sessionId, {
            durationSeconds,
            messages,
        });

        if (!result) return { success: false, error: 'Voice session not found.' };

        return { success: true };
    } catch (e) {
        console.error('Error saving voice session messages', e);
        return { success: false, error: 'Failed to save voice session messages.' };
    }
};

export const endVoiceSession = async (sessionId: string, durationSeconds: number, messages?: Messages[]): Promise<EndSessionResult> => {
    try {
        await connectToDatabase();

        const updateData: Record<string, unknown> = {
            endedAt: new Date(),
            durationSeconds,
        };

        if (messages && messages.length > 0) {
            updateData.messages = messages;
        }

        const result = await VoiceSession.findByIdAndUpdate(sessionId, updateData);

        if(!result) return { success: false, error: 'Voice session not found.' }

        return { success: true }
    } catch (e) {
        console.error('Error ending voice session', e);
        return { success: false, error: 'Failed to end voice session. Please try again later.' }
    }
}

export const getBookConversations = async (bookId: string) => {
    try {
        await connectToDatabase();

        const { auth } = await import("@clerk/nextjs/server");
        const { userId } = await auth();

        if (!userId) {
            return { success: false, error: "Unauthorized" };
        }

        const sessions = await VoiceSession.find({ clerkId: userId, bookId })
            .sort({ createdAt: 1 })
            .lean();

        const messages: Messages[] = [];
        let totalDurationSeconds = 0;

        sessions.forEach((session) => {
            if (session.durationSeconds && typeof session.durationSeconds === 'number') {
                totalDurationSeconds += session.durationSeconds;
            }
            if (session.messages && Array.isArray(session.messages)) {
                session.messages.forEach((m: { role: string; content: string }) => {
                    messages.push({ role: m.role, content: m.content });
                });
            }
        });

        return {
            success: true,
            data: {
                messages: serializeData(messages),
                totalDurationSeconds,
            },
        };
    } catch (e) {
        console.error('Error fetching book conversations', e);
        return { success: false, error: e };
    }
}


