'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { PlanType, PlanLimits, PlanDetail, SubscriptionUsage } from '@/types';
import { subscriptionApi } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/razorpay';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

export const DEFAULT_FREE_LIMITS: PlanLimits = {
  maxBooks: 1,
  maxSessionsPerMonth: 5,
  maxDurationPerSession: 5,
  hasSessionHistory: false,
};

interface SubscriptionContextType {
  plan: PlanType;
  limits: PlanLimits;
  usage: SubscriptionUsage | null;
  plans: PlanDetail[];
  currency: string;
  isLoaded: boolean;
  isLoading: boolean;
  isProcessingPayment: boolean;
  purchasePlan: (newPlan: PlanType) => Promise<boolean>;
  updatePlan: (newPlan: PlanType) => Promise<boolean>;
  cancelSubscription: () => Promise<boolean>;
  refreshSubscription: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  const [plan, setPlan] = useState<PlanType>('free');
  const [limits, setLimits] = useState<PlanLimits>(DEFAULT_FREE_LIMITS);
  const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
  const [plans, setPlans] = useState<PlanDetail[]>([]);
  const [currency, setCurrency] = useState<string>('INR');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Fetch available plan tiers
  const fetchPlans = useCallback(async () => {
    try {
      const res = await subscriptionApi.getPlans();
      if (res.success && res.data.plans) {
        setPlans(res.data.plans);
        if (res.data.currency) {
          setCurrency(res.data.currency);
        }
      }
    } catch (err) {
      console.error('Failed to fetch plan catalog:', err);
    }
  }, []);

  // Fetch user current subscription & usage
  const refreshSubscription = useCallback(async () => {
    if (!isAuthenticated) {
      setPlan('free');
      setLimits(DEFAULT_FREE_LIMITS);
      setUsage(null);
      setIsLoaded(true);
      return;
    }

    try {
      const res = await subscriptionApi.getCurrentSubscription();
      if (res.success && res.data) {
        setPlan(res.data.plan || 'free');
        setLimits(res.data.limits || DEFAULT_FREE_LIMITS);
        setUsage(res.data.usage || null);
      }
    } catch (err) {
      console.error('Failed to fetch current subscription:', err);
    } finally {
      setIsLoaded(true);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    refreshSubscription();
  }, [refreshSubscription, user]);

  /**
   * Purchases a plan via Razorpay Checkout
   */
  const purchasePlan = async (newPlan: PlanType): Promise<boolean> => {
    if (newPlan === 'free') {
      return cancelSubscription();
    }

    setIsProcessingPayment(true);

    try {
      // 1. Ensure Razorpay SDK is loaded
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load Razorpay payment gateway. Please check your internet connection.');
        setIsProcessingPayment(false);
        return false;
      }

      // 2. Create Razorpay order on backend
      const orderRes = await subscriptionApi.createRazorpayOrder(newPlan);
      if (!orderRes.success || !orderRes.data) {
        toast.error(orderRes.data?.plan || 'Could not initiate payment order.');
        setIsProcessingPayment(false);
        return false;
      }

      const orderData = orderRes.data;

      // 3. Open Razorpay Checkout Modal
      return new Promise<boolean>((resolve) => {
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'Bookified',
          description: `Subscription to ${orderData.planDetail?.name || newPlan.toUpperCase()} Plan`,
          order_id: orderData.orderId,
          prefill: {
            name: user?.name || orderData.userName || '',
            email: user?.email || orderData.userEmail || '',
          },
          theme: {
            color: '#663820',
          },
          handler: async (response: any) => {
            try {
              // 4. Verify payment on backend with cryptographic signature
              const verifyRes = await subscriptionApi.verifyRazorpayPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan: newPlan,
              });

              if (verifyRes.success) {
                setPlan(newPlan);
                if (verifyRes.data?.limits) {
                  setLimits(verifyRes.data.limits);
                }
                toast.success(
                  verifyRes.message || `Successfully activated ${newPlan.toUpperCase()} plan!`
                );
                await refreshSubscription();
                resolve(true);
              } else {
                toast.error('Payment verification failed.');
                resolve(false);
              }
            } catch (err: any) {
              toast.error(err.message || 'Payment verification failed. Please contact support.');
              resolve(false);
            } finally {
              setIsProcessingPayment(false);
            }
          },
          modal: {
            ondismiss: () => {
              setIsProcessingPayment(false);
              toast.info('Payment checkout closed.');
              resolve(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', (response: any) => {
          setIsProcessingPayment(false);
          toast.error(
            `Payment failed: ${response.error?.description || 'Transaction could not be processed'}`
          );
          resolve(false);
        });

        rzp.open();
      });
    } catch (err: any) {
      console.error('Purchase plan error:', err);
      toast.error(err.message || 'Failed to initialize subscription checkout');
      setIsProcessingPayment(false);
      return false;
    }
  };

  const updatePlan = async (newPlan: PlanType): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await subscriptionApi.updatePlan(newPlan);
      if (res.success && res.data) {
        setPlan(res.data.plan);
        setLimits(res.data.limits);
        toast.success(res.message || `Switched to ${newPlan.toUpperCase()} plan!`);
        await refreshSubscription();
        return true;
      }
      return false;
    } catch (err: any) {
      toast.error(err.message || 'Failed to update subscription plan');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const cancelSubscription = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await subscriptionApi.cancelSubscription();
      if (res.success) {
        setPlan('free');
        setLimits(DEFAULT_FREE_LIMITS);
        toast.info('Your subscription has been cancelled. You are now on the Free plan.');
        await refreshSubscription();
        return true;
      }
      return false;
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel subscription');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SubscriptionContext.Provider
      value={{
        plan,
        limits,
        usage,
        plans,
        currency,
        isLoaded,
        isLoading,
        isProcessingPayment,
        purchasePlan,
        updatePlan,
        cancelSubscription,
        refreshSubscription,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};
