import { ReactNode } from 'react';
import { Control, FieldPath, FieldValues } from 'react-hook-form';
import { LucideIcon } from 'lucide-react';
import z from 'zod';
import { UploadSchema } from '@/lib/zod';

// ============================================
// USER & AUTH TYPES
// ============================================

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role?: 'admin' | 'user';
  plan: PlanType;
  subscriptionStatus: 'active' | 'cancelled' | 'past_due';
  createdAt?: string;
}

export interface AdminBookInfo {
  id: string;
  title: string;
  author: string;
  slug: string;
  fileURL: string;
  coverURL?: string;
  fileSize: number;
  totalSegments: number;
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'user';
  plan: PlanType;
  subscriptionStatus: 'active' | 'cancelled' | 'past_due';
  billingPeriodStart?: string;
  createdAt: string;
  updatedAt?: string;
  books: AdminBookInfo[];
  booksCount: number;
}

export interface AdminUsersResponse {
  success: boolean;
  data: {
    users: AdminUserRecord[];
    totalUsers: number;
    totalAdmins: number;
    totalBooks: number;
  };
  error?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    user: User;
    token: string;
  };
}

// ============================================
// SUBSCRIPTION TYPES
// ============================================

export type PlanType = 'free' | 'standard' | 'pro';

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

export interface SubscriptionUsage {
  booksCount: number;
  maxBooks: number;
  booksRemaining: number;
  sessionsThisMonth: number;
  maxSessionsPerMonth: number;
  sessionsRemaining: number;
  maxDurationPerSessionMinutes: number;
  hasSessionHistory: boolean;
}

export interface SubscriptionData {
  plan: PlanType;
  planDetail: PlanDetail;
  limits: PlanLimits;
  subscriptionStatus: string;
  billingPeriodStart: string;
  usage: SubscriptionUsage;
}

export interface RazorpayOrderData {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  plan: PlanType;
  planDetail?: PlanDetail;
  userName?: string;
  userEmail?: string;
}

export interface RazorpayVerificationPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  plan: PlanType;
}

export interface PaymentHistoryItem {
  _id: string;
  userId: string;
  orderId: string;
  paymentId?: string;
  plan: PlanType;
  amount: number;
  currency: string;
  status: 'created' | 'paid' | 'failed';
  receipt: string;
  createdAt: string;
}

// ============================================
// BOOK & SEGMENT TYPES
// ============================================

export interface IBook {
  _id: string;
  userId: string | { _id: string; name: string; email: string };
  title: string;
  slug: string;
  author: string;
  persona?: string;
  fileURL: string;
  fileBlobKey?: string;
  coverURL?: string;
  coverBlobKey?: string;
  fileSize: number;
  totalSegments: number;
  createdAt: string;
  updatedAt: string;
}

export interface IBookSegment {
  _id: string;
  userId: string;
  bookId: string;
  content: string;
  segmentIndex: number;
  pageNumber?: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Messages {
  role: 'user' | 'assistant' | 'system' | string;
  content: string;
  timestamp?: string;
}

export interface IVoiceSession {
  _id: string;
  userId: string;
  bookId: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  billingPeriodStart: string;
  messages?: Messages[];
  createdAt: string;
  updatedAt: string;
}

// ============================================
// FORM & INPUT TYPES
// ============================================

export type BookUploadFormValues = z.infer<typeof UploadSchema>;

export interface CreateBookInput {
  title: string;
  author: string;
  persona?: string;
  fileURL: string;
  fileBlobKey?: string;
  coverURL?: string;
  coverBlobKey?: string;
  fileSize: number;
}

export interface TextSegment {
  text: string;
  segmentIndex: number;
  pageNumber?: number;
  wordCount: number;
}

export interface BookCardProps {
  id: string;
  title: string;
  author: string;
  coverURL?: string;
  slug: string;
  userId?: string;
  showDelete?: boolean;
  onDelete?: (id: string) => void;
}

export interface ShadowBoxProps {
  children: ReactNode;
  className?: string;
}

export interface VoiceSelectorProps {
  disabled?: boolean;
  className?: string;
  value?: string;
  onChange: (voiceId: string) => void;
}

export interface InputFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  disabled?: boolean;
}

export interface FileUploadFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  acceptTypes: string[];
  disabled?: boolean;
  icon: LucideIcon;
  placeholder: string;
  hint: string;
}

export interface StartSessionResult {
  success: boolean;
  sessionId?: string;
  maxDurationMinutes?: number;
  hasSessionHistory?: boolean;
  error?: string;
  isBillingError?: boolean;
}

export interface EndSessionResult {
  success: boolean;
  error?: string;
}
