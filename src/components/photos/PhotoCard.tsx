'use client';

import Image from 'next/image';
import { PhotoWithMeta } from '@/types';

interface PhotoCardProps {
  photo: PhotoWithMeta;
  onClick: (photo: PhotoWithMeta) => void;
  selected?: boolean;
  onSelect?: (photoId: string, selected: boolean) => void;
}

export default function PhotoCard({ photo, onClick, selected, onSelect }: PhotoCardProps) {
  const src = photo.thumbnailName
    ? `/api/uploads/${photo.thumbnailName}`
    : `/api/uploads/${photo.filename}`;

  return (
    <div
      className={`group relative aspect-square overflow-hidden rounded cursor-pointer bg-gray-800 ${
        selected ? 'ring-2 ring-indigo-500' : ''
      }`}
      onClick={() => onClick(photo)}
    >
      <Image
        src={src}
        alt={photo.originalName}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
        className="object-cover transition-transform duration-200 group-hover:scale-105"
        unoptimized
      />
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />

      {/* Select checkbox */}
      {onSelect && (
        <button
          className={`absolute top-2 left-2 w-5 h-5 rounded-full border-2 transition-all ${
            selected
              ? 'bg-indigo-600 border-indigo-600'
              : 'bg-black/40 border-white/60 opacity-0 group-hover:opacity-100'
          } flex items-center justify-center`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(photo.id, !selected);
          }}
        >
          {selected && (
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
