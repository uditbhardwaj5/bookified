'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import { useRouter } from 'next/navigation';
import { BookCardProps } from '@/types';
import { bookApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const BookCard = ({
  id,
  title,
  author,
  coverURL,
  slug,
  onDelete,
  showDelete = false,
}: BookCardProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const { isAuthenticated, openAuthModal } = useAuth();

  const handleCardClick = (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      Swal.fire({
        icon: 'warning',
        title: 'User is not signed in',
        text: 'Please sign in to read and interact with this book.',
        confirmButtonText: 'Sign In',
        showCancelButton: true,
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#663820',
        cancelButtonColor: '#8B7355',
        background: '#faf7f2',
        color: '#212a3b',
        customClass: {
          popup: 'rounded-2xl border border-[#e5ded0] shadow-2xl',
          title: 'font-serif text-xl font-bold text-[#663820]',
          confirmButton: 'rounded-xl px-5 py-2.5 font-semibold text-sm shadow-md cursor-pointer',
          cancelButton: 'rounded-xl px-5 py-2.5 font-semibold text-sm cursor-pointer',
        },
      }).then((result) => {
        if (result.isConfirmed) {
          openAuthModal('sign-in');
        }
      });
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isDeleting) return;

    setIsDeleting(true);
    try {
      const res = await bookApi.deleteBook(id);
      if (res.success) {
        toast.success('Book deleted successfully');
        if (onDelete) {
          onDelete(id);
        } else {
          router.refresh();
        }
      } else {
        toast.error('Failed to delete book');
        setIsDeleting(false);
      }
    } catch (err: any) {
      console.error('Delete book error:', err);
      toast.error(err.message || 'Failed to delete book');
      setIsDeleting(false);
    }
  };

  return (
    <Link
      href={`/books/${slug}`}
      onClick={handleCardClick}
      className="group relative block"
    >
      <article className="book-card relative">
        <figure className="book-card-figure relative">
          <div className="book-card-cover-wrapper relative">
            <Image
              src={coverURL || '/images/book-placeholder.png'}
              alt={title}
              width={133}
              height={200}
              className="book-card-cover"
            />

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
