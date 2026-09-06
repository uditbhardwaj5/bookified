'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import HeroSection from '@/components/HeroSection';
import BookLibraryTabs from '@/components/BookLibraryTabs';
import { useAuth } from '@/context/AuthContext';
import { bookApi } from '@/lib/api';
import { IBook } from '@/types';
import { useSearchParams } from 'next/navigation';
import { sampleBooks } from '@/lib/constants';

function HomeContent() {
  const { userId } = useAuth();
  const searchParams = useSearchParams();
  const query = searchParams.get('query') || '';

  const [books, setBooks] = useState<IBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBooks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await bookApi.getAllBooks(query || undefined);
      if (res.success && res.data && res.data.length > 0) {
        setBooks(res.data);
      } else {
        // Fallback sample books
        setBooks(sampleBooks as unknown as IBook[]);
      }
    } catch {
      // Fallback sample books
      setBooks(sampleBooks as unknown as IBook[]);
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  return (
    <>
      <HeroSection />

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 rounded-full border-2 border-[#663820] border-t-transparent animate-spin" />
        </div>
      ) : (
        <BookLibraryTabs books={books} currentUserId={userId} />
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <main className="wrapper container pb-16">
      <Suspense
        fallback={
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full border-2 border-[#663820] border-t-transparent animate-spin" />
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </main>
  );
}
