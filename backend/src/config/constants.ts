export const PLANS = {
  FREE: 'free',
  STANDARD: 'standard',
  PRO: 'pro',
} as const;

export type PlanType = (typeof PLANS)[keyof typeof PLANS];

export interface PlanLimits {
  maxBooks: number;
  maxSessionsPerMonth: number;
  maxDurationPerSession: number; // in minutes
  hasSessionHistory: boolean;
}

export interface PlanDetail {
  id: PlanType;
  name: string;
  price: number;
  currency?: string;
  currencySymbol?: string;
  interval: string;
  description: string;
  popular?: boolean;
  limits: PlanLimits;
  features: string[];
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  [PLANS.FREE]: {
    maxBooks: 1,
    maxSessionsPerMonth: 5,
    maxDurationPerSession: 5,
    hasSessionHistory: false,
  },
  [PLANS.STANDARD]: {
    maxBooks: 10,
    maxSessionsPerMonth: 100,
    maxDurationPerSession: 15,
    hasSessionHistory: true,
  },
  [PLANS.PRO]: {
    maxBooks: 100,
    maxSessionsPerMonth: Infinity,
    maxDurationPerSession: 60,
    hasSessionHistory: true,
  },
};

export const PLAN_DETAILS: Record<PlanType, PlanDetail> = {
  [PLANS.FREE]: {
    id: PLANS.FREE,
    name: 'Free Reader',
    price: 0,
    currency: 'INR',
    currencySymbol: '₹',
    interval: 'forever',
    description: 'Perfect for exploring interactive voice book conversations.',
    limits: PLAN_LIMITS[PLANS.FREE],
    features: [
      '1 Book in your personal library',
      '5 Voice sessions per month',
      '5 Minutes per session',
      'High-quality AI voice models',
      'Standard AI latency',
    ],
  },
  [PLANS.STANDARD]: {
    id: PLANS.STANDARD,
    name: 'Standard Scholar',
    price: 499,
    currency: 'INR',
    currencySymbol: '₹',
    interval: 'month',
    description: 'Ideal for active readers wanting deeper discussions and history.',
    popular: true,
    limits: PLAN_LIMITS[PLANS.STANDARD],
    features: [
      '10 Books in your personal library',
      '100 Voice sessions per month',
      '15 Minutes per session',
      'Full conversation history & transcripts',
      'All 5 ElevenLabs AI personas',
      'Faster response synthesis',
    ],
  },
  [PLANS.PRO]: {
    id: PLANS.PRO,
    name: 'Pro Bibliophile',
    price: 999,
    currency: 'INR',
    currencySymbol: '₹',
    interval: 'month',
    description: 'Uncapped conversational freedom for research and avid learners.',
    limits: PLAN_LIMITS[PLANS.PRO],
    features: [
      '100 Books in your personal library',
      'Unlimited voice sessions',
      '60 Minutes per session',
      'Priority response streaming',
      'Full conversation history & transcripts',
      'All premium voice personas',
      'Priority support',
    ],
  },
};

export const getPlanAmountInSubunits = (plan: PlanType, currency: string = 'INR'): number => {
  if (currency.toUpperCase() === 'USD') {
    const usdPrices: Record<PlanType, number> = {
      [PLANS.FREE]: 0,
      [PLANS.STANDARD]: 900, // $9.00 in cents
      [PLANS.PRO]: 1900, // $19.00 in cents
    };
    return usdPrices[plan] || 0;
  }

  // Default INR in paise (1 INR = 100 paise)
  const inrPrices: Record<PlanType, number> = {
    [PLANS.FREE]: 0,
    [PLANS.STANDARD]: 49900, // ₹499 in paise
    [PLANS.PRO]: 99900, // ₹999 in paise
  };
  return inrPrices[plan] || 0;
};

export const getCurrentBillingPeriodStart = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
};

// ElevenLabs Voice Options
export const voiceOptions = {
  dave: { id: 'CYw3kZ02Hs0563khs1Fj', name: 'Dave', description: 'Young male, British-Essex, casual & conversational' },
  daniel: { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', description: 'Middle-aged male, British, authoritative but warm' },
  chris: { id: 'iP95p4xoKVk53GoZ742B', name: 'Chris', description: 'Male, casual & easy-going' },
  rachel: { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', description: 'Young female, American, calm & clear' },
  sarah: { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', description: 'Young female, American, soft & approachable' },
};

export const DEFAULT_VOICE = 'rachel';

export const VOICE_SETTINGS = {
  stability: 0.45,
  similarityBoost: 0.75,
  style: 0,
  useSpeakerBoost: true,
  speed: 1.0,
};

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
