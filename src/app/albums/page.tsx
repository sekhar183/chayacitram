'use client';

import { useEffect, useState } from 'react';
import { AlbumWithCount } from '@/types';
import AlbumCard from '@/components/albums/AlbumCard';
import EmptyState from '@/components/ui/EmptyState';
import Spinner from '@/components/ui/Spinner';

export default function AlbumsPage() {
  const [albums, setAlbums] = useState<AlbumWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetch('/api/albums')
      .then((r) => r.json())
      .then((d: { albums: AlbumWithCount[] }) => setAlbums(d.albums))
      .finally(() => setLoading(false));
  }, []);

  const createAlbum = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const res = await fetch('/api/albums', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    });
    const album = await res.json() as AlbumWithCount;
    setAlbums((prev) => [{ ...album, photoCount: 0, coverPhoto: null }, ...prev]);
    setNewName('');
    setShowForm(false);
    setCreating(false);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Albums</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg font-medium"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Album
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-gray-800 bg-gray-900">
          <div className="flex gap-3 max-w-sm">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createAlbum()}
              autoFocus
              placeholder="Album name..."
              className="flex-1 bg-gray-800 text-sm text-white rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={createAlbum}
              disabled={creating || !newName.trim()}
              className="text-sm px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {creating ? <Spinner size="sm" /> : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-sm text-gray-400 hover:text-white px-2">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex justify-center py-24"><Spinner size="lg" /></div>
        ) : albums.length === 0 ? (
          <EmptyState
            title="No albums yet"
            description="Create an album to organize your photos"
            action={
              <button
                onClick={() => setShowForm(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg font-medium"
              >
                New Album
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {albums.map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onDelete={(id) => setAlbums((prev) => prev.filter((a) => a.id !== id))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
