'use client';

import { useState, useCallback, useEffect } from 'react';
import { PhotoWithMeta, TimelineGroup } from '@/types';
import PhotoCard from './PhotoCard';
import PhotoLightbox from './PhotoLightbox';
import UploadZone from './UploadZone';
import AddToAlbumModal from '@/components/albums/AddToAlbumModal';
import EmptyState from '@/components/ui/EmptyState';
import Spinner from '@/components/ui/Spinner';

function groupByMonth(photos: PhotoWithMeta[]): TimelineGroup[] {
  const map = new Map<string, PhotoWithMeta[]>();

  for (const photo of photos) {
    const date = photo.takenAt ? new Date(photo.takenAt) : new Date(photo.createdAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const existing = map.get(key) ?? [];
    existing.push(photo);
    map.set(key, existing);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([yearMonth, photos]) => {
      const [year, month] = yearMonth.split('-');
      const label = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      return { label, yearMonth, photos };
    });
}

export default function PhotoTimeline() {
  const [photos, setPhotos] = useState<PhotoWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoWithMeta | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);
  const [albumModalIds, setAlbumModalIds] = useState<string[] | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const fetchPhotos = useCallback(async (pageNum: number, reset = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/photos?page=${pageNum}&limit=50`);
      const data = await res.json() as {
        photos: PhotoWithMeta[];
        pagination: { total: number; pages: number };
      };
      setPhotos((prev) => reset ? data.photos : [...prev, ...data.photos]);
      setHasMore(pageNum < data.pagination.pages);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPhotos(1, true);
  }, [fetchPhotos]);

  const openLightbox = (photo: PhotoWithMeta) => {
    const idx = photos.findIndex((p) => p.id === photo.id);
    setLightboxIndex(idx);
    setLightboxPhoto(photo);
  };

  const goToPrev = () => {
    const newIdx = lightboxIndex - 1;
    if (newIdx >= 0) {
      setLightboxIndex(newIdx);
      setLightboxPhoto(photos[newIdx]);
    }
  };

  const goToNext = () => {
    const newIdx = lightboxIndex + 1;
    if (newIdx < photos.length) {
      setLightboxIndex(newIdx);
      setLightboxPhoto(photos[newIdx]);
    }
  };

  const handleDelete = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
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

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (!confirm(`Move ${count} photo${count > 1 ? 's' : ''} to trash?`)) return;
    setDeleting(true);
    await Promise.all(Array.from(selectedIds).map((id) => fetch(`/api/photos/${id}`, { method: 'DELETE' })));
    setPhotos((prev) => prev.filter((p) => !selectedIds.has(p.id)));
    clearSelection();
    setDeleting(false);
  };

  const handleBulkArchive = async () => {
    setArchiving(true);
    await Promise.all(Array.from(selectedIds).map((id) =>
      fetch(`/api/photos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: true }),
      })
    ));
    setPhotos((prev) => prev.filter((p) => !selectedIds.has(p.id)));
    clearSelection();
    setArchiving(false);
  };

  const handleBulkDownload = async () => {
    const photosToDownload = photos.filter((p) => selectedIds.has(p.id));
    setDownloading(true);
    for (const photo of photosToDownload) {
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
  const groups = groupByMonth(photos);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 min-h-[65px]">
        {selectionMode ? (
          <>
            <div className="flex items-center gap-3">
              <button
                onClick={clearSelection}
                className="text-gray-400 hover:text-white transition-colors"
                title="Clear selection"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <span className="text-white font-medium">{selectedIds.size} selected</span>
              <button
                onClick={selectAll}
                className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Select all ({photos.length})
              </button>
            </div>

            <div className="flex items-center gap-1">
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
                {downloading ? (
                  <Spinner size="sm" />
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                )}
                Download
              </button>

              <button
                onClick={handleBulkArchive}
                disabled={archiving}
                className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
              >
                {archiving ? (
                  <Spinner size="sm" />
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                  </svg>
                )}
                Archive
              </button>

              <button
                onClick={handleBulkDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
              >
                {deleting ? (
                  <Spinner size="sm" />
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                )}
                Trash
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-white">Photos</h1>
            <button
              onClick={() => setShowUpload((v) => !v)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload
            </button>
          </>
        )}
      </div>

      {/* Upload zone */}
      {showUpload && (
        <UploadZone
          onUploadComplete={() => {
            setShowUpload(false);
            fetchPhotos(1, true);
          }}
        />
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading && photos.length === 0 ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" />
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            title="No photos yet"
            description="Upload some photos to get started"
            action={
              <button
                onClick={() => setShowUpload(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg font-medium"
              >
                Upload Photos
              </button>
            }
          />
        ) : (
          <div className="space-y-8">
            {groups.map((group) => (
              <section key={group.yearMonth}>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 sticky top-0 bg-gray-950 py-1 z-10">
                  {group.label}
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-1">
                  {group.photos.map((photo) => (
                    <PhotoCard
                      key={photo.id}
                      photo={photo}
                      onClick={selectionMode ? () => toggleSelect(photo.id) : openLightbox}
                      selected={selectedIds.has(photo.id)}
                      onSelect={toggleSelect}
                    />
                  ))}
                </div>
              </section>
            ))}

            {hasMore && (
              <div className="flex justify-center py-4">
                <button
                  onClick={() => {
                    const next = page + 1;
                    setPage(next);
                    fetchPhotos(next);
                  }}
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
        onDelete={handleDelete}
        onAddToAlbum={(photo) => {
          setLightboxPhoto(null);
          setAlbumModalIds([photo.id]);
        }}
        onFavoriteToggle={(photo, newVal) => {
          setPhotos((prev) => prev.map((p) => p.id === photo.id ? { ...p, favorite: newVal } : p));
          setLightboxPhoto((prev) => prev ? { ...prev, favorite: newVal } : null);
        }}
      />

      {/* Add to album modal */}
      {albumModalIds && (
        <AddToAlbumModal
          photoIds={albumModalIds}
          onClose={() => setAlbumModalIds(null)}
        />
      )}
    </div>
  );
}
