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
  const [albumModalPhoto, setAlbumModalPhoto] = useState<PhotoWithMeta | null>(null);
  const [showUpload, setShowUpload] = useState(false);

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

  const groups = groupByMonth(photos);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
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
                      onClick={openLightbox}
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
          setAlbumModalPhoto(photo);
        }}
      />

      {/* Add to album modal */}
      {albumModalPhoto && (
        <AddToAlbumModal
          photoId={albumModalPhoto.id}
          onClose={() => setAlbumModalPhoto(null)}
        />
      )}
    </div>
  );
}
