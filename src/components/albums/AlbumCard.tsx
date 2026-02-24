'use client';

import Link from 'next/link';
import Image from 'next/image';
import { AlbumWithCount } from '@/types';

interface AlbumCardProps {
  album: AlbumWithCount;
  onDelete: (id: string) => void;
}

export default function AlbumCard({ album, onDelete }: AlbumCardProps) {
  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm(`Delete album "${album.name}"? Photos won't be deleted.`)) return;
    await fetch(`/api/albums/${album.id}`, { method: 'DELETE' });
    onDelete(album.id);
  };

  return (
    <Link href={`/albums/${album.id}`} className="group block">
      <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-800">
        {album.coverPhoto?.thumbnailName ? (
          <Image
            src={`/api/uploads/${album.coverPhoto.thumbnailName}`}
            alt={album.name}
            fill
            className="object-cover transition-transform duration-200 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="text-sm font-medium text-white truncate">{album.name}</p>
          <p className="text-xs text-gray-400">{album.photoCount} photos</p>
        </div>

        {/* Delete button */}
        <button
          onClick={handleDelete}
          className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full text-white/70 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </Link>
  );
}
