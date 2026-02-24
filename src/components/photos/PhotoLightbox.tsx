'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { PhotoWithMeta } from '@/types';

interface PhotoLightboxProps {
  photo: PhotoWithMeta | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDelete?: (photoId: string) => void;
  onAddToAlbum?: (photo: PhotoWithMeta) => void;
}

export default function PhotoLightbox({
  photo,
  onClose,
  onPrev,
  onNext,
  onDelete,
  onAddToAlbum,
}: PhotoLightboxProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev?.();
      if (e.key === 'ArrowRight') onNext?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, onPrev, onNext]);

  if (!photo) return null;

  const handleDelete = async () => {
    if (!confirm('Delete this photo?')) return;
    setDeleting(true);
    await fetch(`/api/photos/${photo.id}`, { method: 'DELETE' });
    onDelete?.(photo.id);
    onClose();
  };

  const takenAt = photo.takenAt ? new Date(photo.takenAt) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 text-white/70 hover:text-white p-2"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Prev button */}
      {onPrev && (
        <button
          onClick={onPrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white/70 hover:text-white p-2 bg-black/40 rounded-full"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Next button */}
      {onNext && (
        <button
          onClick={onNext}
          className="absolute right-72 top-1/2 -translate-y-1/2 z-10 text-white/70 hover:text-white p-2 bg-black/40 rounded-full"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Main image */}
      <div className="flex-1 flex items-center justify-center p-8 pr-0">
        <div className="relative w-full h-full">
          <Image
            key={photo.id}
            src={`/api/uploads/${photo.filename}`}
            alt={photo.originalName}
            fill
            className="object-contain"
            unoptimized
            priority
          />
        </div>
      </div>

      {/* Sidebar panel */}
      <div className="w-64 bg-gray-900 border-l border-gray-800 flex flex-col p-5 overflow-y-auto">
        <h3 className="text-sm font-semibold text-white mb-4 truncate">{photo.originalName}</h3>

        <div className="space-y-3 text-sm text-gray-400 flex-1">
          {takenAt && (
            <InfoRow label="Date">
              {takenAt.toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric',
              })}
            </InfoRow>
          )}
          {(photo.cameraMake || photo.cameraModel) && (
            <InfoRow label="Camera">
              {[photo.cameraMake, photo.cameraModel].filter(Boolean).join(' ')}
            </InfoRow>
          )}
          {photo.latitude && photo.longitude && (
            <InfoRow label="Location">
              {photo.latitude.toFixed(4)}, {photo.longitude.toFixed(4)}
            </InfoRow>
          )}
          <InfoRow label="Size">
            {(photo.sizeBytes / 1024 / 1024).toFixed(1)} MB
          </InfoRow>
        </div>

        <div className="space-y-2 mt-4 pt-4 border-t border-gray-700">
          {onAddToAlbum && (
            <button
              onClick={() => onAddToAlbum(photo)}
              className="w-full text-left text-sm text-gray-300 hover:text-white py-2 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add to album
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-full text-left text-sm text-red-400 hover:text-red-300 py-2 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {deleting ? 'Deleting...' : 'Delete photo'}
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-gray-600 uppercase tracking-wider mb-0.5">{label}</div>
      <div className="text-gray-300">{children}</div>
    </div>
  );
}
