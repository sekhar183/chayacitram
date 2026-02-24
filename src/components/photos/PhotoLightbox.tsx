'use client';

import { useEffect, useState, ReactNode } from 'react';
import Image from 'next/image';
import { PhotoWithMeta } from '@/types';

export interface LightboxExtraAction {
  label: string;
  icon: ReactNode;
  className?: string;
  onClick: (photo: PhotoWithMeta) => Promise<void>;
}

interface PhotoLightboxProps {
  photo: PhotoWithMeta | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDelete?: (photoId: string) => void;
  onAddToAlbum?: (photo: PhotoWithMeta) => void;
  onFavoriteToggle?: (photo: PhotoWithMeta, newValue: boolean) => void;
  extraActions?: LightboxExtraAction[];
}

export default function PhotoLightbox({
  photo,
  onClose,
  onPrev,
  onNext,
  onDelete,
  onAddToAlbum,
  onFavoriteToggle,
  extraActions,
}: PhotoLightboxProps) {
  const [deleting, setDeleting] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [busyExtra, setBusyExtra] = useState<string | null>(null);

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
    if (!confirm('Move this photo to trash?')) return;
    setDeleting(true);
    await fetch(`/api/photos/${photo.id}`, { method: 'DELETE' });
    onDelete?.(photo.id);
    onClose();
  };

  const handleFavorite = async () => {
    setTogglingFav(true);
    const newVal = !photo.favorite;
    await fetch(`/api/photos/${photo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorite: newVal }),
    });
    onFavoriteToggle?.(photo, newVal);
    setTogglingFav(false);
  };

  const takenAt = photo.takenAt ? new Date(photo.takenAt) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Close */}
      <button onClick={onClose} className="absolute top-4 right-4 z-10 text-white/70 hover:text-white p-2">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Favorite toggle (top-left) */}
      <button
        onClick={handleFavorite}
        disabled={togglingFav}
        className="absolute top-4 left-4 z-10 p-2 text-white/70 hover:text-white transition-colors"
        title={photo.favorite ? 'Remove from favorites' : 'Add to favorites'}
      >
        <svg
          className={`w-6 h-6 transition-colors ${photo.favorite ? 'fill-yellow-400 text-yellow-400' : 'fill-none'}`}
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      </button>

      {/* Prev */}
      {onPrev && (
        <button onClick={onPrev} className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white/70 hover:text-white p-2 bg-black/40 rounded-full">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Next */}
      {onNext && (
        <button onClick={onNext} className="absolute right-72 top-1/2 -translate-y-1/2 z-10 text-white/70 hover:text-white p-2 bg-black/40 rounded-full">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Image */}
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

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 border-l border-gray-800 flex flex-col p-5 overflow-y-auto">
        <h3 className="text-sm font-semibold text-white mb-4 truncate">{photo.originalName}</h3>

        <div className="space-y-3 text-sm text-gray-400 flex-1">
          {takenAt && (
            <InfoRow label="Date">
              {takenAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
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
          <InfoRow label="Size">{(photo.sizeBytes / 1024 / 1024).toFixed(1)} MB</InfoRow>
        </div>

        <div className="space-y-1 mt-4 pt-4 border-t border-gray-700">
          {/* Extra actions (e.g. Restore, Unarchive) */}
          {extraActions?.map((action) => (
            <button
              key={action.label}
              disabled={busyExtra === action.label}
              onClick={async () => {
                setBusyExtra(action.label);
                await action.onClick(photo);
                setBusyExtra(null);
              }}
              className={`w-full text-left text-sm py-2 flex items-center gap-2 ${action.className ?? 'text-gray-300 hover:text-white'}`}
            >
              {action.icon}
              {busyExtra === action.label ? 'Working...' : action.label}
            </button>
          ))}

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

          {onDelete && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="w-full text-left text-sm text-red-400 hover:text-red-300 py-2 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {deleting ? 'Moving to trash...' : 'Move to trash'}
            </button>
          )}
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
