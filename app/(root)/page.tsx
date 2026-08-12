import React from 'react';
import HeroSection from "@/components/HeroSection";
import BookLibraryTabs from "@/components/BookLibraryTabs";
import { getAllBooks } from "@/lib/actions/book.actions";
import { auth } from "@clerk/nextjs/server";

const Page = async ({ searchParams }: { searchParams: Promise<{ query?: string }> }) => {
    const { userId } = await auth();
    const { query } = await searchParams;

    const bookResults = userId ? await getAllBooks(query) : { success: true, data: [] };
    const books = bookResults.success ? bookResults.data ?? [] : [];

    return (
        <main className="wrapper container">
            <HeroSection />

            {userId && (
                <BookLibraryTabs books={books} currentUserId={userId} />
            )}
        </main>
    );
};

export default Page;
