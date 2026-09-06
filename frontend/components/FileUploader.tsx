'use client';

import React, { useCallback, useRef, useState, useEffect } from 'react';
import { useController, FieldValues } from 'react-hook-form';
import { X, FileText, HardDrive, Loader2 } from 'lucide-react';
import { FileUploadFieldProps } from '@/types';
import { cn, formatFileSize, getPDFMetadata } from '@/lib/utils';
import { FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';

const FileUploader = <T extends FieldValues>({
    control,
    name,
    label,
    acceptTypes,
    disabled,
    icon: Icon,
    placeholder,
    hint,
}: FileUploadFieldProps<T>) => {
    const {
        field: { onChange, value },
    } = useController({ name, control });

    const inputRef = useRef<HTMLInputElement>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [numPages, setNumPages] = useState<number | null>(null);
    const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);

    const file = (value && typeof value === 'object' && 'name' in value && 'size' in value) ? (value as unknown as File) : null;
    const isPdf = file ? (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) : false;
    const isImage = file ? (file.type ? file.type.startsWith('image/') : false) : false;

    useEffect(() => {
        let isMounted = true;
        let objectUrlToClean: string | null = null;

        if (!file) {
            setPreviewUrl(null);
            setNumPages(null);
            setIsLoadingMetadata(false);
            return;
        }

        if (isPdf) {
            setIsLoadingMetadata(true);
            setPreviewUrl(null);
            setNumPages(null);

            getPDFMetadata(file)
                .then(({ numPages, previewUrl }) => {
                    if (isMounted) {
                        setNumPages(numPages);
                        setPreviewUrl(previewUrl);
                        setIsLoadingMetadata(false);
                    }
                })
                .catch((err) => {
                    console.error('Failed to load PDF preview:', err);
                    if (isMounted) {
                        setIsLoadingMetadata(false);
                    }
                });
        } else if (isImage) {
            const url = URL.createObjectURL(file);
            objectUrlToClean = url;
            setPreviewUrl(url);
            setNumPages(null);
            setIsLoadingMetadata(false);
        } else {
            setPreviewUrl(null);
            setNumPages(null);
            setIsLoadingMetadata(false);
        }

        return () => {
            isMounted = false;
            if (objectUrlToClean) {
                URL.revokeObjectURL(objectUrlToClean);
            }
        };
    }, [file, isPdf, isImage]);

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const selectedFile = e.target.files?.[0];
            if (selectedFile) {
                onChange(selectedFile);
            }
        },
        [onChange]
    );

    const onRemove = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation();
            onChange(null);
            setPreviewUrl(null);
            setNumPages(null);
            if (inputRef.current) {
                inputRef.current.value = '';
            }
        },
        [onChange]
    );

    const isUploaded = !!file;

    return (
        <FormItem className="w-full">
            <FormLabel className="form-label">{label}</FormLabel>
            <FormControl>
                <div
                    className={cn(
                        'upload-dropzone border-2 border-dashed border-[#8B7355]/20 relative overflow-hidden transition-all',
                        isUploaded ? 'upload-dropzone-uploaded min-h-[170px] h-auto p-4' : 'h-[165px]'
                    )}
                    onClick={() => !disabled && inputRef.current?.click()}
                >
                    <input
                        type="file"
                        accept={acceptTypes.join(',')}
                        className="hidden"
                        ref={inputRef}
                        onChange={handleFileChange}
                        disabled={disabled}
                    />

                    {isUploaded ? (
                        <div className="flex items-center justify-between w-full gap-4 relative">
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                                {/* Preview Thumbnail Section */}
                                <div className="relative shrink-0 w-20 h-28 bg-white rounded-md border border-[#8B7355]/30 shadow-md flex items-center justify-center overflow-hidden">
                                    {isLoadingMetadata ? (
                                        <div className="flex flex-col items-center justify-center p-2 text-center text-xs text-[#8B7355]">
                                            <Loader2 className="w-5 h-5 animate-spin mb-1 text-[#663820]" />
                                            <span>Loading...</span>
                                        </div>
                                    ) : previewUrl ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img
                                            src={previewUrl}
                                            alt="Document preview"
                                            className="w-full h-full object-contain bg-white rounded-md p-0.5"
                                        />
                                    ) : (
                                        <Icon className="w-8 h-8 text-[#8B7355]" />
                                    )}
                                </div>

                                {/* File Details & Badges */}
                                <div className="flex flex-col gap-2 flex-1 min-w-0">
                                    <p className="upload-dropzone-text font-semibold text-base sm:text-lg text-[#663820] truncate text-left">
                                        {file.name}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {/* Page count badge (for PDF) */}
                                        {numPages !== null && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#fff6e5] border border-[#8B7355]/30 text-[#663820] text-xs sm:text-sm font-semibold shadow-xs">
                                                <FileText className="w-4 h-4 text-[#8B7355]" />
                                                {numPages} {numPages === 1 ? 'Page' : 'Pages'}
                                            </span>
                                        )}

                                        {/* File size badge */}
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#fff6e5] border border-[#8B7355]/30 text-[#663820] text-xs sm:text-sm font-semibold shadow-xs">
                                            <HardDrive className="w-4 h-4 text-[#8B7355]" />
                                            {formatFileSize(file.size)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Remove file button */}
                            <button
                                type="button"
                                onClick={onRemove}
                                className="upload-dropzone-remove p-2 rounded-full hover:bg-black/5 transition-colors shrink-0"
                                title="Remove file"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    ) : (
                        <>
                            <Icon className="upload-dropzone-icon" />
                            <p className="upload-dropzone-text">{placeholder}</p>
                            <p className="upload-dropzone-hint">{hint}</p>
                        </>
                    )}
                </div>
            </FormControl>
            <FormMessage />
        </FormItem>
    );
};

export default FileUploader;

