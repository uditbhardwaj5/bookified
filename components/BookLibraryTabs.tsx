'use client';

import React, { useState, useEffect } from 'react';
import BookCard from '@/components/BookCard';
import Search from '@/components/Search';
import { IBook } from '@/types';
import Link from 'next/link';
import { PlusCircle, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BookLibraryTabsProps {
    books: IBook[];
    currentUserId?: string | null;
}

const BookLibraryTabs = ({ books, currentUserId }: BookLibraryTabsProps) => {
    const [activeTab, setActiveTab] = useState<'library' | 'my-books'>('library');

    useEffect(() => {
        const handleHashChange = () => {
            if (typeof window !== 'undefined') {
                if (window.location.hash === '#my-books') {
                    setActiveTab('my-books');
                } else if (window.location.hash === '#library') {
                    setActiveTab('library');
                }
            }
        };

        handleHashChange();
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // Filter books for "My Books" tab
    const myBooks = books.filter((book) => book.clerkId === currentUserId);
    const displayedBooks = activeTab === 'my-books' ? myBooks : books;

    return (
        <div id="library" className="space-y-8 mt-12">
            {/* Section Headings for Library & My Books */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-2">
                <div className="flex items-center gap-8">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('library');
                            if (typeof window !== 'undefined') {
                                window.history.replaceState(null, '', '#library');
                            }
                        }}
                        className={cn(
                            'text-2xl sm:text-3xl font-serif font-bold transition-all relative pb-1.5 cursor-pointer',
                            activeTab === 'library'
                                ? 'text-[#663820] after:content-[""] after:absolute after:bottom-0 after:left-0 after:w-full after:h-1 after:bg-[#663820] after:rounded-full'
                                : 'text-gray-400 hover:text-[#663820]/70'
                        )}
                    >
                        Library
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('my-books');
                            if (typeof window !== 'undefined') {
                                window.history.replaceState(null, '', '#my-books');
                            }
                        }}
                        className={cn(
                            'text-2xl sm:text-3xl font-serif font-bold transition-all relative pb-1.5 cursor-pointer flex items-center gap-2.5',
                            activeTab === 'my-books'
                                ? 'text-[#663820] after:content-[""] after:absolute after:bottom-0 after:left-0 after:w-full after:h-1 after:bg-[#663820] after:rounded-full'
                                : 'text-gray-400 hover:text-[#663820]/70'
                        )}
                    >
                        <span>My Books</span>
                        {myBooks.length > 0 && (
                            <span className="text-xs font-sans font-medium px-2 py-0.5 rounded-full bg-[#fff6e5] text-[#663820] border border-[#8B7355]/30">
                                {myBooks.length}
                            </span>
                        )}
                    </button>
                </div>

                <Search />
            </div>

            {/* Books Grid & Empty States */}
            {displayedBooks.length > 0 ? (
                <div className="library-books-grid">
                    {displayedBooks.map((book) => (
                        <BookCard
                            key={book._id}
                            id={book._id}
                            title={book.title}
                            author={book.author}
                            coverURL={book.coverURL}
                            slug={book.slug}
                            clerkId={book.clerkId}
                            showDelete={activeTab === 'my-books' && book.clerkId === currentUserId}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center p-12 text-center bg-[#fff6e5]/40 border border-dashed border-[#8B7355]/30 rounded-2xl">
                    <BookOpen className="w-12 h-12 text-[#663820]/40 mb-3" />
                    <h3 className="text-lg font-serif font-bold text-[#212a3b] mb-1">
                        {activeTab === 'my-books' ? 'No personal books uploaded yet' : 'No books found'}
                    </h3>
                    <p className="text-sm text-[#666] max-w-md mb-6">
                        {activeTab === 'my-books'
                            ? "You haven't uploaded any books to your personal library yet. Upload your first PDF to get started!"
                            : "No books match your current search filter."}
                    </p>
                    {activeTab === 'my-books' && (
                        <Link
                            href="/books/new"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#663820] text-white font-semibold text-sm hover:bg-[#522c19] transition-all shadow-md"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Upload Your First Book</span>
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
};

export default BookLibraryTabs;
