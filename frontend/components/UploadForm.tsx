'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, ImageIcon } from 'lucide-react';
import { UploadSchema } from '@/lib/zod';
import { BookUploadFormValues } from '@/types';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ACCEPTED_PDF_TYPES, ACCEPTED_IMAGE_TYPES } from '@/lib/constants';
import FileUploader from './FileUploader';
import VoiceSelector from './VoiceSelector';
import LoadingOverlay from './LoadingOverlay';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { parsePDFFile } from '@/lib/utils';
import { uploadApi, bookApi } from '@/lib/api';

const UploadForm = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { isAuthenticated, openAuthModal } = useAuth();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const form = useForm<BookUploadFormValues>({
    resolver: zodResolver(UploadSchema),
    defaultValues: {
      title: '',
      author: '',
      persona: 'rachel',
      pdfFile: undefined,
      coverImage: undefined,
    },
  });

  const onSubmit = async (data: BookUploadFormValues) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to upload books');
      openAuthModal('sign-in');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Check if book title already exists
      const existsCheck = await bookApi.checkBookExists(data.title);

      if (existsCheck.exists && existsCheck.book) {
        toast.info('A book with this title already exists in the library.');
        form.reset();
        router.push(`/books/${existsCheck.book.slug}`);
        return;
      }

      const pdfFile = data.pdfFile;

      // 2. Parse PDF in browser using PDF.js
      const parsedPDF = await parsePDFFile(pdfFile);

      if (!parsedPDF.content || parsedPDF.content.length === 0) {
        toast.error('Failed to parse text from PDF. Please try a different document.');
        return;
      }

      // 3. Upload PDF file to backend
      const pdfUploadRes = await uploadApi.uploadFile(pdfFile);
      if (!pdfUploadRes.success || !pdfUploadRes.data) {
        throw new Error('Failed to upload PDF file to storage.');
      }
      const pdfFileUrl = pdfUploadRes.data.url;
      const pdfKey = pdfUploadRes.data.key;

      // 4. Upload Cover Image (custom or extracted first page preview)
      let coverUrl = '';
      let coverKey = '';

      if (data.coverImage) {
        const coverUploadRes = await uploadApi.uploadFile(data.coverImage);
        if (coverUploadRes.success && coverUploadRes.data) {
          coverUrl = coverUploadRes.data.url;
          coverKey = coverUploadRes.data.key;
        }
      } else if (parsedPDF.cover) {
        // Convert canvas base64 dataURL to Blob and upload
        const res = await fetch(parsedPDF.cover);
        const blob = await res.blob();
        const generatedCoverFile = new File([blob], `${data.title.replace(/\s+/g, '-').toLowerCase()}_cover.png`, {
          type: 'image/png',
        });
        const coverUploadRes = await uploadApi.uploadFile(generatedCoverFile);
        if (coverUploadRes.success && coverUploadRes.data) {
          coverUrl = coverUploadRes.data.url;
          coverKey = coverUploadRes.data.key;
        }
      }

      // 5. Create Book in Backend (enforces user's subscription limits)
      const bookRes = await bookApi.createBook({
        title: data.title.trim(),
        author: data.author.trim(),
        persona: data.persona || 'rachel',
        fileURL: pdfFileUrl,
        fileBlobKey: pdfKey,
        coverURL: coverUrl,
        coverBlobKey: coverKey,
        fileSize: pdfFile.size,
      });

      if (!bookRes.success || !bookRes.data) {
        toast.error(bookRes.error || 'Failed to create book');
        return;
      }

      if (bookRes.alreadyExists) {
        toast.info('Book with same title already exists.');
        form.reset();
        router.push(`/books/${bookRes.data.slug}`);
        return;
      }

      const bookId = bookRes.data._id;

      // 6. Save Parsed Segments to Backend
      const segmentsRes = await bookApi.saveBookSegments(bookId, parsedPDF.content);

      if (!segmentsRes.success) {
        toast.error('Failed to save book text segments');
        throw new Error('Failed to save book text segments');
      }

      toast.success('Book synthesized successfully! Ready for voice conversation.');
      form.reset();
      router.push(`/books/${bookRes.data.slug}`);
    } catch (error: any) {
      console.error('Upload form error:', error);
      if (error.isBillingError) {
        toast.error(error.message);
        router.push('/subscriptions');
      } else {
        toast.error(error.message || 'Failed to upload book. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isMounted) return null;

  return (
    <>
      {isSubmitting && <LoadingOverlay />}

      <div className="new-book-wrapper">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* 1. PDF File Upload */}
            <FileUploader
              control={form.control}
              name="pdfFile"
              label="Book PDF File"
              acceptTypes={ACCEPTED_PDF_TYPES}
              icon={Upload}
              placeholder="Click to upload PDF"
              hint="PDF file (max 50MB)"
              disabled={isSubmitting}
            />

            {/* 2. Cover Image Upload */}
            <FileUploader
              control={form.control}
              name="coverImage"
              label="Cover Image (Optional)"
              acceptTypes={ACCEPTED_IMAGE_TYPES}
              icon={ImageIcon}
              placeholder="Click to upload cover image"
              hint="If left empty, the first page of the PDF will be extracted automatically."
              disabled={isSubmitting}
            />

            {/* 3. Title Input */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">Title</FormLabel>
                  <FormControl>
                    <Input
                      className="form-input"
                      placeholder="e.g. Rich Dad Poor Dad"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 4. Author Input */}
            <FormField
              control={form.control}
              name="author"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">Author Name</FormLabel>
                  <FormControl>
                    <Input
                      className="form-input"
                      placeholder="e.g. Robert Kiyosaki"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 5. Voice Selector */}
            <FormField
              control={form.control}
              name="persona"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="form-label">Choose Assistant Voice</FormLabel>
                  <FormControl>
                    <VoiceSelector
                      value={field.value}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 6. Submit Button */}
            <Button type="submit" className="form-btn" disabled={isSubmitting}>
              Begin Synthesis
            </Button>
          </form>
        </Form>
      </div>
    </>
  );
};

export default UploadForm;
