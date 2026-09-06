'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { X, Lock, Mail, User, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react';
import Image from 'next/image';

const AuthModal = () => {
  const { isAuthModalOpen, authModalMode, closeAuthModal, openAuthModal, login, register } =
    useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const isSignUp = authModalMode === 'sign-up';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isSignUp) {
        if (!name.trim()) {
          return;
        }
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-[#ffffff] rounded-2xl shadow-2xl border border-[rgba(33,42,59,0.12)] p-6 sm:p-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with Logo */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex items-center gap-1.5 mb-2">
            <Image src="/assets/logo.png" alt="Bookified" width={42} height={26} />
            <span className="text-2xl font-serif font-bold text-[#212a3b]">Bookified</span>
          </div>
          <p className="text-sm text-[#3d485e]">
            {isSignUp
              ? 'Create an account to start interactive voice book discussions'
              : 'Sign in to access your library and voice sessions'}
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex p-1 mb-6 bg-[#f3e4c7]/50 rounded-xl border border-[rgba(33,42,59,0.08)]">
          <button
            type="button"
            onClick={() => openAuthModal('sign-in')}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
              !isSignUp
                ? 'bg-[#ffffff] text-[#212a3b] shadow-xs'
                : 'text-[#3d485e] hover:text-[#212a3b]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('sign-up')}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
              isSignUp
                ? 'bg-[#ffffff] text-[#212a3b] shadow-xs'
                : 'text-[#3d485e] hover:text-[#212a3b]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
              {isSignUp ? 'Email Address' : 'Email or Username'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type={isSignUp ? 'email' : 'text'}
                required
                placeholder={isSignUp ? 'reader@example.com' : 'reader@example.com or admin'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#212a3b] uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-[#f8f4e9]/40 border border-[rgba(33,42,59,0.15)] rounded-xl text-sm text-[#212a3b] placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#212a3b] focus:bg-white transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {isSignUp && (
              <p className="text-[11px] text-gray-500 mt-1">Must be at least 6 characters</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 px-4 bg-[#212a3b] hover:bg-[#3d485e] text-white font-medium rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isSignUp ? 'Creating account...' : 'Signing in...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#f3e4c7]" />
                <span>{isSignUp ? 'Sign Up & Start Reading' : 'Sign In'}</span>
              </>
            )}
          </button>
        </form>

        {/* Footer switch prompt */}
        <div className="mt-6 text-center text-xs text-[#3d485e]">
          {isSignUp ? (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => openAuthModal('sign-in')}
                className="font-semibold text-[#663820] hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </p>
          ) : (
            <p>
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => openAuthModal('sign-up')}
                className="font-semibold text-[#663820] hover:underline cursor-pointer"
              >
                Create one for free
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
