import { Response } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middlewares/auth.middleware';
import User from '../models/user.model';
import Book from '../models/book.model';
import VoiceSession from '../models/voice-session.model';
import Payment from '../models/payment.model';
import {
  PLAN_DETAILS,
  PLAN_LIMITS,
  PLANS,
  PlanType,
  getCurrentBillingPeriodStart,
  getPlanAmountInSubunits,
} from '../config/constants';
import razorpayInstance, {
  getRazorpayKeyId,
  getRazorpayKeySecret,
  RAZORPAY_CURRENCY,
} from '../config/razorpay';

export const getPlans = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      data: {
        plans: Object.values(PLAN_DETAILS),
        currency: RAZORPAY_CURRENCY,
        razorpayKeyId: getRazorpayKeyId(),
      },
    });
  } catch (error: any) {
    console.error('Get plans error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch subscription plans',
    });
  }
};

export const getCurrentSubscription = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const userId = user._id.toString();

    const plan: PlanType = user.plan || PLANS.FREE;
    const limits = PLAN_LIMITS[plan];
    const planDetail = PLAN_DETAILS[plan];
    const billingPeriodStart = user.billingPeriodStart || getCurrentBillingPeriodStart();

    const bookCount = await Book.countDocuments({ userId });
    const sessionCount = await VoiceSession.countDocuments({
      userId,
      billingPeriodStart: { $gte: billingPeriodStart },
    });

    res.status(200).json({
      success: true,
      data: {
        plan,
        planDetail,
        limits,
        subscriptionStatus: user.subscriptionStatus,
        billingPeriodStart,
        usage: {
          booksCount: bookCount,
          maxBooks: limits.maxBooks,
          booksRemaining: Math.max(0, limits.maxBooks - bookCount),
          sessionsThisMonth: sessionCount,
          maxSessionsPerMonth: limits.maxSessionsPerMonth,
          sessionsRemaining:
            limits.maxSessionsPerMonth === Infinity
              ? Infinity
              : Math.max(0, limits.maxSessionsPerMonth - sessionCount),
          maxDurationPerSessionMinutes: limits.maxDurationPerSession,
          hasSessionHistory: limits.hasSessionHistory,
        },
      },
    });
  } catch (error: any) {
    console.error('Get current subscription error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch subscription details',
    });
  }
};

/**
 * Creates a Razorpay Order for purchasing/upgrading a subscription plan
 */
export const createRazorpayOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { plan } = req.body;

    if (!plan || (plan !== PLANS.STANDARD && plan !== PLANS.PRO)) {
      res.status(400).json({
        success: false,
        error: 'Invalid plan specified for payment. Paid plans: standard, pro',
      });
      return;
    }

    const keyId = getRazorpayKeyId();
    const keySecret = getRazorpayKeySecret();

    if (!keyId || !keySecret) {
      res.status(500).json({
        success: false,
        error: 'Razorpay is not properly configured on server. Please contact administrator.',
      });
      return;
    }

    const amountInSubunits = getPlanAmountInSubunits(plan as PlanType, RAZORPAY_CURRENCY);
    if (amountInSubunits <= 0) {
      res.status(400).json({
        success: false,
        error: 'Selected plan has no valid price.',
      });
      return;
    }

    const receipt = `rcpt_${user._id.toString().slice(-6)}_${Date.now()}`;

    // Create Razorpay Order
    const options = {
      amount: amountInSubunits,
      currency: RAZORPAY_CURRENCY,
      receipt,
      notes: {
        userId: user._id.toString(),
        userName: user.name,
        userEmail: user.email,
        plan,
      },
    };

    const order = await razorpayInstance.orders.create(options);

    // Save pending payment record in DB
    await Payment.create({
      userId: user._id,
      orderId: order.id,
      plan,
      amount: order.amount,
      currency: order.currency,
      status: 'created',
      receipt,
      notes: options.notes,
    });

    const planDetail = PLAN_DETAILS[plan as PlanType];

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        plan,
        planDetail,
        userName: user.name,
        userEmail: user.email,
      },
    });
  } catch (error: any) {
    console.error('Create Razorpay order error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create payment order',
    });
  }
};

/**
 * Verifies Razorpay payment signature and activates the user subscription
 */
export const verifyRazorpayPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan) {
      res.status(400).json({
        success: false,
        error: 'Missing required payment verification parameters',
      });
      return;
    }

    const keySecret = getRazorpayKeySecret();
    if (!keySecret) {
      res.status(500).json({
        success: false,
        error: 'Razorpay secret key is not configured on server',
      });
      return;
    }

    // Verify HMAC SHA-256 signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      // Mark payment as failed if record exists
      await Payment.findOneAndUpdate(
        { orderId: razorpay_order_id },
        { status: 'failed', paymentId: razorpay_payment_id, signature: razorpay_signature }
      );

      res.status(400).json({
        success: false,
        error: 'Payment verification failed. Invalid signature.',
      });
      return;
    }

    // Update payment record to paid
    await Payment.findOneAndUpdate(
      { orderId: razorpay_order_id },
      {
        status: 'paid',
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      },
      { upsert: true }
    );

    // Upgrade user subscription
    const previousPlan = user.plan;
    user.plan = plan as PlanType;
    user.subscriptionStatus = 'active';
    user.billingPeriodStart = getCurrentBillingPeriodStart();
    await user.save();

    const newLimits = PLAN_LIMITS[user.plan];
    const planDetail = PLAN_DETAILS[user.plan];

    res.status(200).json({
      success: true,
      message: `Payment successful! Upgraded from ${previousPlan} to ${plan.toUpperCase()} plan.`,
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
        plan: user.plan,
        planDetail,
        limits: newLimits,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
      },
    });
  } catch (error: any) {
    console.error('Verify Razorpay payment error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Payment verification failed',
    });
  }
};

/**
 * Get payment transaction history for the logged-in user
 */
export const getPaymentHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const payments = await Payment.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: {
        payments,
      },
    });
  } catch (error: any) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch payment history',
    });
  }
};

export const updatePlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { plan } = req.body;

    if (!plan || !Object.values(PLANS).includes(plan)) {
      res.status(400).json({
        success: false,
        error: `Invalid plan specified. Available plans: ${Object.values(PLANS).join(', ')}`,
      });
      return;
    }

    const previousPlan = user.plan;
    user.plan = plan as PlanType;
    user.subscriptionStatus = 'active';
    user.billingPeriodStart = getCurrentBillingPeriodStart();
    await user.save();

    const newLimits = PLAN_LIMITS[user.plan];
    const planDetail = PLAN_DETAILS[user.plan];

    res.status(200).json({
      success: true,
      message: `Successfully switched from ${previousPlan} to ${plan} plan!`,
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
        plan: user.plan,
        planDetail,
        limits: newLimits,
      },
    });
  } catch (error: any) {
    console.error('Update plan error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update subscription plan',
    });
  }
};

export const cancelSubscription = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    user.plan = PLANS.FREE;
    user.subscriptionStatus = 'cancelled';
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Subscription cancelled. Account reverted to Free plan.',
      data: {
        user: {
          id: user._id.toString(),
          plan: user.plan,
          subscriptionStatus: user.subscriptionStatus,
        },
      },
    });
  } catch (error: any) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to cancel subscription',
    });
  }
};
