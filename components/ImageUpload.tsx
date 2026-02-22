"use client";

import { useRef, useState, useCallback } from "react";
import { validateImages } from "@/lib/imageUtils";

interface ImageUploadProps {
  images: { file: File; dataUrl: string }[];
  onImagesChange: (images: { file: File; dataUrl: string }[]) => void;
  onError: (message: string) => void;
  maxImages?: number;
}

export default function ImageUpload({
  images,
  onImagesChange,
  onError,
  maxImages = 5,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const remaining = maxImages - images.length;

      if (remaining <= 0) {
        onError(`You can only upload up to ${maxImages} images at a time.`);
        return;
      }

      const toAdd = fileArray.slice(0, remaining);
      const { valid, error } = validateImages(toAdd);

      if (error) {
        onError(error);
        return;
      }

      const newImages: { file: File; dataUrl: string }[] = [];
      for (const file of valid) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        newImages.push({ file, dataUrl });
      }

      onImagesChange([...images, ...newImages]);
    },
    [images, maxImages, onImagesChange, onError]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const removeImage = (index: number) => {
    onImagesChange(images.filter((_, i) => i !== index));
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Upload button */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`
          p-2 rounded-lg border transition-colors min-h-[44px] min-w-[44px]
          flex items-center justify-center
          ${
            isDragOver
              ? "border-guardian-accent bg-guardian-accent/10"
              : "border-guardian-border bg-guardian-card hover:border-guardian-muted"
          }
        `}
        title="Add a screenshot or photo"
        aria-label="Add a screenshot or photo"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-guardian-muted"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
        {images.length > 0 && (
          <span className="ml-1 text-xs text-guardian-muted">
            {images.length}/{maxImages}
          </span>
        )}
      </button>

      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="flex gap-2 mt-2 flex-wrap">
          {images.map((img, index) => (
            <div key={index} className="relative group">
              <img
                src={img.dataUrl}
                alt={`Upload ${index + 1}`}
                className="w-16 h-16 object-cover rounded-lg border border-guardian-border"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-guardian-red text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label={`Remove image ${index + 1}`}
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
