'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import UserMenu from '@/components/UserMenu';
import { cn } from '@/lib/utils';
import { LogIn } from 'lucide-react';

const baseNavItems = [
  { label: 'Home', href: '/' },
  { label: 'Add New', href: '/books/new' },
  { label: 'Pricing', href: '/subscriptions' },
];

const Navbar = () => {
  const pathName = usePathname();
  const { user, isAuthenticated, openAuthModal, isLoading } = useAuth();

  const navItems =
    user?.role === 'admin'
      ? [...baseNavItems, { label: 'Admin Panel', href: '/admin' }]
      : baseNavItems;

  return (
    <header className="w-full fixed z-50 bg-(--bg-primary) border-b border-[rgba(33,42,59,0.06)]">
      <div className="wrapper navbar-height py-4 flex justify-between items-center">
        <Link href="/" className="flex gap-1.5 items-center">
          <Image src="/assets/logo.png" alt="Bookified" width={42} height={26} priority />
          <span className="logo-text">Bookified</span>
        </Link>

        <nav className="w-fit flex gap-7.5 items-center">
          {navItems.map(({ label, href }) => {
            const isActive =
              pathName === href ||
              (href === '/' && pathName === '/') ||
              (href !== '/' && href !== '/#library' && pathName.startsWith(href));

            return (
              <Link
                href={href}
                key={label}
                className={cn(
                  'nav-link-base flex items-center gap-1.5',
                  isActive ? 'nav-link-active' : 'text-black hover:opacity-70'
                )}
              >
                {label}
              </Link>
            );
          })}

          <div className="flex gap-4 items-center">
            {isLoading ? (
              <div className="w-9 h-9 rounded-full bg-gray-200 animate-pulse" />
            ) : isAuthenticated ? (
              <UserMenu />
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('sign-in')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#212a3b] hover:bg-[#3d485e] text-white text-sm font-semibold shadow-xs transition-all cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
