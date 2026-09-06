'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import Link from 'next/link';
import { LogOut, BookOpen, Crown, User as UserIcon, Sparkles } from 'lucide-react';

const UserMenu = () => {
  const { user, logout } = useAuth();
  const { plan } = useSubscription();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  const planBadgeColor =
    plan === 'pro'
      ? 'bg-amber-600 text-white'
      : plan === 'standard'
      ? 'bg-[#663820] text-white'
      : 'bg-[#f3e4c7] text-[#212a3b] border border-[#212a3b]/20';

  return (
    <div className="relative" ref={menuRef}>
      {/* Avatar / Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 p-1.5 rounded-full hover:bg-black/5 transition-colors cursor-pointer"
        aria-label="User menu"
      >
        <div className="w-9 h-9 rounded-full bg-[#212a3b] text-[#f8f4e9] flex items-center justify-center font-medium text-sm shadow-xs">
          {initials}
        </div>
        <span className="hidden sm:inline text-sm font-semibold text-[#212a3b] max-w-[120px] truncate">
          {user.name}
        </span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[rgba(33,42,59,0.12)] p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* User Info Header */}
          <div className="px-3.5 py-3 border-b border-gray-100">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-bold text-[#212a3b] truncate">{user.name}</p>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${planBadgeColor}`}>
                {plan}
              </span>
            </div>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>

          {/* Menu Items */}
          <div className="py-1.5 space-y-0.5">
            <Link
              href="/#my-books"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#212a3b] hover:bg-[#f8f4e9] rounded-xl transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#663820]" />
              <span>My Books</span>
            </Link>

            <Link
              href="/subscriptions"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between px-3.5 py-2 text-sm text-[#212a3b] hover:bg-[#f8f4e9] rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>Subscription Plan</span>
              </div>
              {plan === 'free' && (
                <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  Upgrade
                </span>
              )}
            </Link>

            {user.role === 'admin' && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-purple-700 font-medium hover:bg-purple-50 rounded-xl transition-colors"
              >
                <UserIcon className="w-4 h-4 text-purple-700" />
                <span>Admin Panel</span>
              </Link>
            )}
          </div>

          {/* Divider & Sign Out */}
          <div className="pt-1.5 border-t border-gray-100">
            <button
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
