'use client';

import { useState, useCallback, useEffect, ReactNode } from 'react';
import Link from 'next/link';
import { PhotoWithMeta } from '@/types';
import PhotoCard from './PhotoCard';
import PhotoLightbox from './PhotoLightbox';
import AddToAlbumModal from '@/components/albums/AddToAlbumModal';
import EmptyState from '@/components/ui/EmptyState';
import Spinner from '@/components/ui/Spinner';

export interface BulkAction {
  label: string;
  icon: ReactNode;
  className?: string;
  onClick: (selectedIds: string[], photos: PhotoWithMeta[]) => Promise<void>;
}

export interface LightboxAction {
  label: string;
  icon: ReactNode;
  className?: string;
  onClick: (photo: PhotoWithMeta) => Promise<void>;
}

interface FilteredPhotoGridProps {
  title: string;
  apiUrl: string;
  emptyTitle: string;
  emptyDescription: string;
  // Replaces delete in lightbox (e.g. "Restore" for trash page)
  lightboxActions?: LightboxAction[];
  // Bulk actions shown in selection bar
  bulkActions?: BulkAction[];
  // Optional one-off header button (e.g. "Empty trash")
  headerAction?: { label: string; icon?: ReactNode; className?: string; onClick: () => Promise<void> };
  // Whether to show standard add-to-album and download in selection bar
  showStandardBulk?: boolean;
  // Hide the default "Move to trash" and "Add to album" lightbox actions
  hideLightboxDelete?: boolean;
  hideLightboxAlbum?: boolean;
  // Optional back link shown next to title
  backHref?: string;
}

export default function FilteredPhotoGrid({
  title,
  apiUrl,
  emptyTitle,
  emptyDescription,
  lightboxActions,
  bulkActions = [],
  headerAction,
  showStandardBulk = true,
  hideLightboxDelete = false,
  hideLightboxAlbum = false,
  backHref,
}: FilteredPhotoGridProps) {
  const [photos, setPhotos] = useState<PhotoWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoWithMeta | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [albumModalIds, setAlbumModalIds] = useState<string[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const fetchPhotos = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${apiUrl}${sep}page=${pageNum}&limit=50`);
      const data = await res.json() as {
        photos: PhotoWithMeta[];
        pagination: { total: number; pages: number };
      };
      setPhotos((prev) => reset ? data.photos : [...prev, ...data.photos]);
      setHasMore(pageNum < data.pagination.pages);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchPhotos(1, true);
  }, [fetchPhotos]);

  const removePhotos = (ids: string[]) => {
    setPhotos((prev) => prev.filter((p) => !ids.includes(p.id)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const openLightbox = (photo: PhotoWithMeta) => {
    setLightboxIndex(photos.findIndex((p) => p.id === photo.id));
    setLightboxPhoto(photo);
  };

  const goToPrev = () => {
    const newIdx = lightboxIndex - 1;
    if (newIdx >= 0) { setLightboxIndex(newIdx); setLightboxPhoto(photos[newIdx]); }
  };

  const goToNext = () => {
    const newIdx = lightboxIndex + 1;
    if (newIdx < photos.length) { setLightboxIndex(newIdx); setLightboxPhoto(photos[newIdx]); }
  };

  const toggleSelect = (photoId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(photos.map((p) => p.id)));
  const clearSelection = () => setSelectedIds(new Set());

  const handleBulkDownload = async () => {
    const toDownload = photos.filter((p) => selectedIds.has(p.id));
    setDownloading(true);
    for (const photo of toDownload) {
      const a = document.createElement('a');
      a.href = `/api/uploads/${photo.filename}`;
      a.download = photo.originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      await new Promise((r) => setTimeout(r, 300));
    }
    setDownloading(false);
  };

  const selectionMode = selectedIds.size > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 min-h-[65px]">
        {selectionMode ? (
          <>
            <div className="flex items-center gap-3">
              <button onClick={clearSelection} className="text-gray-400 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <span className="text-white font-medium">{selectedIds.size} selected</span>
              <button onClick={selectAll} className="text-sm text-indigo-400 hover:text-indigo-300">
                Select all ({photos.length})
              </button>
            </div>

            <div className="flex items-center gap-1">
              {/* Custom bulk actions */}
              {bulkActions.map((action) => (
                <button
                  key={action.label}
                  disabled={busyAction === action.label}
                  onClick={async () => {
                    setBusyAction(action.label);
                    await action.onClick(Array.from(selectedIds), photos);
                    setBusyAction(null);
                  }}
                  className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 ${action.className ?? 'text-gray-300 hover:text-white'}`}
                >
                  {busyAction === action.label ? <Spinner size="sm" /> : action.icon}
                  {action.label}
                </button>
              ))}

              {showStandardBulk && (
                <>
                  <button
                    onClick={() => setAlbumModalIds(Array.from(selectedIds))}
                    className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    Add to album
                  </button>

                  <button
                    onClick={handleBulkDownload}
                    disabled={downloading}
                    className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
                  >
                    {downloading ? <Spinner size="sm" /> : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    )}
                    Download
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              {backHref && (
                <Link href={backHref} className="text-gray-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </Link>
              )}
              <h1 className="text-xl font-bold text-white">{title}</h1>
            </div>
            {headerAction && (
              <button
                onClick={async () => {
                  setBusyAction('header');
                  await headerAction.onClick();
                  setBusyAction(null);
                }}
                disabled={busyAction === 'header'}
                className={`flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 ${headerAction.className ?? 'bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white'}`}
              >
                {busyAction === 'header' ? <Spinner size="sm" /> : headerAction.icon}
                {headerAction.label}
              </button>
            )}
          </>
        )}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading && photos.length === 0 ? (
          <div className="flex items-center justify-center py-24"><Spinner size="lg" /></div>
        ) : photos.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-1">
              {photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  onClick={selectionMode ? () => toggleSelect(photo.id) : openLightbox}
                  selected={selectedIds.has(photo.id)}
                  onSelect={toggleSelect}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center py-4">
                <button
                  onClick={() => { const next = page + 1; setPage(next); fetchPhotos(next); }}
                  disabled={loading}
                  className="text-sm text-gray-400 hover:text-white px-4 py-2"
                >
                  {loading ? <Spinner size="sm" /> : 'Load more'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        onPrev={lightboxIndex > 0 ? goToPrev : undefined}
        onNext={lightboxIndex < photos.length - 1 ? goToNext : undefined}
        onDelete={hideLightboxDelete ? undefined : (photoId) => removePhotos([photoId])}
        onAddToAlbum={hideLightboxAlbum ? undefined : (photo) => { setLightboxPhoto(null); setAlbumModalIds([photo.id]); }}
        extraActions={lightboxActions?.map((a) => ({
          ...a,
          onClick: async (photo: PhotoWithMeta) => {
            await a.onClick(photo);
            setLightboxPhoto(null);
            removePhotos([photo.id]);
          },
        }))}
      />

      {albumModalIds && (
        <AddToAlbumModal photoIds={albumModalIds} onClose={() => setAlbumModalIds(null)} />
      )}
    </div>
  );
}
