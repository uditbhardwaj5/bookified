'use client';

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { BookCardProps } from "@/types";
import { deleteBook } from "@/lib/actions/book.actions";

const BookCard = ({ id, title, author, coverURL, slug, onDelete, showDelete = false }: BookCardProps) => {
    const [isDeleting, setIsDeleting] = useState(false);
    const router = useRouter();

    const handleDelete = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (isDeleting) return;

        setIsDeleting(true);
        try {
            const res = await deleteBook(id);
            if (res.success) {
                toast.success("Book deleted successfully");
                if (onDelete) {
                    onDelete(id);
                } else {
                    router.refresh();
                }
            } else {
                toast.error(res.error || "Failed to delete book");
                setIsDeleting(false);
            }
        } catch (err) {
            console.error("Delete book error:", err);
            toast.error("Failed to delete book");
            setIsDeleting(false);
        }
    };

    return (
        <Link href={`/books/${slug}`} className="group relative block">
            <article className="book-card relative">
                <figure className="book-card-figure relative">
                    <div className="book-card-cover-wrapper relative">
                        <Image src={coverURL} alt={title} width={133} height={200} className="book-card-cover" />

                        {showDelete && (
                            <button
                                onClick={handleDelete}
                                disabled={isDeleting}
                                title="Delete book"
                                aria-label={`Delete ${title}`}
                                className="absolute top-2 right-2 z-20 p-2 rounded-full bg-red-600/90 hover:bg-red-700 text-white shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 focus:opacity-100 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {isDeleting ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Trash2 className="size-4" />
                                )}
                            </button>
                        )}
                    </div>

                    <figcaption className="book-card-meta">
                        <h3 className="book-card-title">{title}</h3>
                        <p className="book-card-author">{author}</p>
                    </figcaption>
                </figure>
            </article>
        </Link>
    );
};

export default BookCard;
