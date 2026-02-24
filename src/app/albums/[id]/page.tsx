'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PhotoWithMeta } from '@/types';
import PhotoCard from '@/components/photos/PhotoCard';
import PhotoLightbox from '@/components/photos/PhotoLightbox';
import Spinner from '@/components/ui/Spinner';
import EmptyState from '@/components/ui/EmptyState';

interface AlbumDetail {
  id: string;
  name: string;
  description: string | null;
  photos: PhotoWithMeta[];
  photoCount: number;
}

export default function AlbumDetailPage() {
  const params = useParams();
  const router = useRouter();
  const albumId = params.id as string;

  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoWithMeta | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    fetch(`/api/albums/${albumId}`)
      .then((r) => r.json())
      .then((d: AlbumDetail) => {
        setAlbum(d);
        setEditName(d.name);
      })
      .finally(() => setLoading(false));
  }, [albumId]);

  const openLightbox = (photo: PhotoWithMeta) => {
    const idx = album?.photos.findIndex((p) => p.id === photo.id) ?? 0;
    setLightboxIndex(idx);
    setLightboxPhoto(photo);
  };

  const saveEdit = async () => {
    if (!editName.trim() || !album) return;
    await fetch(`/api/albums/${albumId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName }),
    });
    setAlbum({ ...album, name: editName });
    setEditing(false);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this album? Photos will not be deleted.')) return;
    await fetch(`/api/albums/${albumId}`, { method: 'DELETE' });
    router.push('/albums');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Spinner size="lg" /></div>;
  }

  if (!album) {
    return <div className="flex items-center justify-center h-full text-gray-400">Album not found</div>;
  }

  const photos = album.photos;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-800">
        <Link href="/albums" className="text-gray-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>

        {editing ? (
          <div className="flex gap-2 flex-1">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(false); }}
              autoFocus
              className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-1.5 border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm max-w-xs"
            />
            <button onClick={saveEdit} className="text-sm text-indigo-400 hover:text-indigo-300">Save</button>
            <button onClick={() => setEditing(false)} className="text-sm text-gray-500 hover:text-gray-300">Cancel</button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <h1 className="text-xl font-bold text-white">{album.name}</h1>
            <span className="text-sm text-gray-500">({album.photoCount} photos)</span>
            <button onClick={() => setEditing(true)} className="text-gray-500 hover:text-gray-300">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
        )}

        <button onClick={handleDelete} className="text-gray-500 hover:text-red-400 ml-auto">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {photos.length === 0 ? (
          <EmptyState
            title="Album is empty"
            description="Add photos from the Photos section"
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-1">
            {photos.map((photo) => (
              <PhotoCard key={photo.id} photo={photo} onClick={openLightbox} />
            ))}
          </div>
        )}
      </div>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        onPrev={lightboxIndex > 0 ? () => { const i = lightboxIndex - 1; setLightboxIndex(i); setLightboxPhoto(photos[i]); } : undefined}
        onNext={lightboxIndex < photos.length - 1 ? () => { const i = lightboxIndex + 1; setLightboxIndex(i); setLightboxPhoto(photos[i]); } : undefined}
      />
    </div>
  );
}
