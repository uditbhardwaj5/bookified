'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import {
  Check,
  Crown,
  CreditCard,
  Lock,
  Loader2,
} from 'lucide-react';
import { PlanType } from '@/types';

export default function SubscriptionsPage() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const {
    plan: currentPlan,
    plans,
    purchasePlan,
    cancelSubscription,
    isLoading,
    isProcessingPayment,
  } = useSubscription();
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<PlanType | null>(null);

  const handlePlanAction = async (targetPlan: PlanType) => {
    if (!isAuthenticated) {
      openAuthModal('sign-in');
      return;
    }

    if (targetPlan === currentPlan) {
      return;
    }

    setSelectedPlanForCheckout(targetPlan);
    try {
      if (targetPlan === 'free') {
        await cancelSubscription();
      } else {
        await purchasePlan(targetPlan);
      }
    } finally {
      setSelectedPlanForCheckout(null);
    }
  };

  const isBusy = isLoading || isProcessingPayment;

  return (
    <div className="container wrapper py-8 max-w-6xl">
      {/* Hero Header */}
      <div className="flex flex-col items-center text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-bold font-serif text-[#212a3b]">
          Choose Your Plan
        </h1>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-16">
        {plans.map((p) => {
          const isCurrent = currentPlan === p.id;
          const isPopular = p.popular;
          const isProcessingThis = selectedPlanForCheckout === p.id && isBusy;
          const symbol = p.currencySymbol || (p.currency === 'USD' ? '$' : '₹');

          return (
            <div
              key={p.id}
              className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all bg-white border ${
                isPopular
                  ? 'border-2 border-[#663820] shadow-xl md:-translate-y-2'
                  : 'border-[rgba(33,42,59,0.12)] shadow-md hover:shadow-lg'
              }`}
            >
              {/* Popular Badge */}
              {isPopular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#663820] text-white text-xs font-bold uppercase tracking-wider shadow-md flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>Most Popular</span>
                </div>
              )}

              <div>
                {/* Plan Header */}
                <div className="mb-6">
                  <h3 className="text-2xl font-serif font-bold text-[#212a3b]">{p.name}</h3>
                  <p className="text-sm text-gray-500 mt-2 min-h-[40px]">{p.description}</p>
                </div>

                {/* Price */}
                <div className="mb-8 pb-6 border-b border-gray-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl sm:text-5xl font-extrabold text-[#212a3b]">
                      {symbol}{p.price}
                    </span>
                    <span className="text-gray-500 font-medium">/{p.interval}</span>
                  </div>
                  {p.price > 0 && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                      <Lock className="w-3 h-3" />
                      <span>Razorpay Secure Checkout (UPI & Cards)</span>
                    </div>
                  )}
                </div>

                {/* Feature List */}
                <ul className="space-y-3.5 mb-8">
                  {p.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-[#212a3b]">
                      <div className="mt-0.5 p-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action CTA Button */}
              <div>
                <button
                  type="button"
                  disabled={isCurrent || isBusy}
                  onClick={() => handlePlanAction(p.id)}
                  className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#f3e4c7] text-[#212a3b] cursor-default border border-[#212a3b]/10'
                      : isPopular
                      ? 'bg-[#663820] hover:bg-[#522c19] text-white shadow-md disabled:opacity-75'
                      : 'bg-[#212a3b] hover:bg-[#3d485e] text-white shadow-xs disabled:opacity-75'
                  }`}
                >
                  {isProcessingThis ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Initiating Payment...</span>
                    </>
                  ) : isCurrent ? (
                    <span>Your Current Plan</span>
                  ) : !isAuthenticated ? (
                    <span>Get Started</span>
                  ) : p.price === 0 ? (
                    <span>Downgrade to Free</span>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Upgrade with Razorpay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

