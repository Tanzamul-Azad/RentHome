'use client';

import Image, { getImageProps } from 'next/image';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@findspace/ui/cn';

interface ListingPhotoProps {
  src: string;
  alt: string;
  sizes: string;
  unavailable: string;
  priority?: boolean;
  quality?: number;
  className?: string;
  /** Show the whole photo instead of filling the frame. */
  contain?: boolean;
}

/** Fill a positioned photo frame and keep its dimensions if the image cannot load. */
export function ListingPhoto({
  src,
  alt,
  unavailable,
  className,
  contain = false,
  ...imageProps
}: ListingPhotoProps) {
  const [failure, setFailure] = useState<{ src: string; fallback: string | null }>();
  const retry = failure?.src === src ? failure : undefined;
  if (retry?.fallback === null) {
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-tint-mist px-4 text-center text-sm text-muted">
        <ImageOff aria-hidden="true" className="size-5" strokeWidth={1.5} />
        {alt && unavailable}
      </span>
    );
  }
  return (
    <Image
      {...imageProps}
      key={retry?.fallback ?? src}
      src={retry?.fallback ?? src}
      unoptimized={!!retry}
      alt={alt}
      fill
      className={cn(contain ? 'object-contain' : 'object-cover', className)}
      onError={(event) => {
        // Reuse the small card rendition when a larger image isn't cached or fails to load.
        const small = getImageProps({ src, alt, width: 192, height: 144, quality: 60 }).props.src;
        const tried =
          retry || event.currentTarget.currentSrc === new URL(small, location.href).href;
        setFailure({ src, fallback: tried ? null : small });
      }}
    />
  );
}
