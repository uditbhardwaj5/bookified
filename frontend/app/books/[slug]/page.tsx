'use client';

import React, { useState, useEffect, use } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, LogIn } from 'lucide-react';
import { bookApi, sessionApi } from '@/lib/api';
import VapiControls from '@/components/VapiControls';
import { IBook, Messages } from '@/types';
import { sampleBooks } from '@/lib/constants';

export default function BookDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { isAuthenticated, isLoading: isAuthLoading, openAuthModal } = useAuth();
  const router = useRouter();

  const [book, setBook] = useState<IBook | null>(null);
  const [initialMessages, setInitialMessages] = useState<Messages[]>([]);
  const [initialDuration, setInitialDuration] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadBookData = async () => {
      setIsLoading(true);
      try {
        // 1. Fetch book details
        const bookRes = await bookApi.getBookBySlug(slug);

        if (!bookRes.success || !bookRes.data) {
          // Check if it's a sample book
          const sample = sampleBooks.find((s) => s.slug === slug);
          if (sample) {
            if (isMounted) {
              setBook(sample as unknown as IBook);
              setIsLoading(false);
            }
            return;
          }
          if (isMounted) {
            setError('Book not found');
            setIsLoading(false);
          }
          return;
        }

        const foundBook = bookRes.data;
        if (isMounted) {
          setBook(foundBook);
        }

        // 2. If authenticated, fetch previous conversation history
        if (isAuthenticated) {
          try {
            const convRes = await sessionApi.getBookConversations(foundBook._id);
            if (convRes.success && convRes.data && isMounted) {
              setInitialMessages(convRes.data.messages || []);
              setInitialDuration(convRes.data.totalDurationSeconds || 0);
            }
          } catch {
            // Ignore error for conversation history
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load book');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadBookData();

    return () => {
      isMounted = false;
    };
  }, [slug, isAuthenticated]);

  if (isLoading || isAuthLoading) {
    return (
      <div className="book-page-container flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-[#212a3b] animate-spin" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="book-page-container flex flex-col items-center justify-center min-h-[60vh] text-center">
        <h2 className="text-2xl font-serif font-bold text-[#212a3b] mb-2">Book Not Found</h2>
        <p className="text-sm text-gray-500 mb-6">
          The book you are looking for does not exist or has been removed.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 bg-[#212a3b] text-white rounded-xl text-sm font-semibold hover:bg-[#3d485e] transition-colors"
        >
          Back to Library
        </Link>
      </div>
    );
  }

  return (
    <div className="book-page-container">
      <Link href="/" className="back-btn-floating">
        <ArrowLeft className="size-6 text-[#212a3b]" />
      </Link>

      {!isAuthenticated && (
        <div className="max-w-4xl mx-auto mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-amber-800 text-sm font-medium">
              Sign in to start interactive voice discussions and save your transcripts.
            </span>
          </div>
          <button
            onClick={() => openAuthModal('sign-in')}
            className="shrink-0 px-4 py-2 bg-[#212a3b] hover:bg-[#3d485e] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        </div>
      )}

      <VapiControls
        book={book}
        initialMessages={initialMessages}
        initialDuration={initialDuration}
      />
    </div>
  );
}
