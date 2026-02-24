'use client';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';

interface Album {
  id: string;
  name: string;
  photoCount: number;
}

interface AddToAlbumModalProps {
  photoId: string;
  onClose: () => void;
}

export default function AddToAlbumModal({ photoId, onClose }: AddToAlbumModalProps) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [newAlbumName, setNewAlbumName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch('/api/albums')
      .then((r) => r.json())
      .then((d: { albums: Album[] }) => setAlbums(d.albums))
      .finally(() => setLoading(false));
  }, []);

  const addToAlbum = async (albumId: string) => {
    setSaving(albumId);
    await fetch(`/api/albums/${albumId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoIds: [photoId] }),
    });
    setSaving(null);
    setDone((prev) => { const next = new Set(prev); next.add(albumId); return next; });
  };

  const createAndAdd = async () => {
    if (!newAlbumName.trim()) return;
    setCreating(true);
    const res = await fetch('/api/albums', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newAlbumName.trim() }),
    });
    const album = await res.json() as Album;
    await addToAlbum(album.id);
    setAlbums((prev) => [...prev, album]);
    setNewAlbumName('');
    setCreating(false);
  };

  return (
    <Modal isOpen onClose={onClose} title="Add to Album">
      {loading ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : (
        <div className="space-y-3">
          {albums.length > 0 ? (
            <ul className="space-y-1 max-h-48 overflow-y-auto">
              {albums.map((album) => (
                <li
                  key={album.id}
                  className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-800"
                >
                  <div>
                    <div className="text-sm text-white">{album.name}</div>
                    <div className="text-xs text-gray-500">{album.photoCount} photos</div>
                  </div>
                  <button
                    onClick={() => addToAlbum(album.id)}
                    disabled={saving === album.id || done.has(album.id)}
                    className="text-xs px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                  >
                    {saving === album.id ? <Spinner size="sm" /> : done.has(album.id) ? 'Added ✓' : 'Add'}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 text-center py-2">No albums yet</p>
          )}

          <div className="pt-3 border-t border-gray-700">
            <p className="text-xs text-gray-500 mb-2">Create new album</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createAndAdd()}
                placeholder="Album name..."
                className="flex-1 bg-gray-800 text-sm text-white rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={createAndAdd}
                disabled={creating || !newAlbumName.trim()}
                className="text-sm px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
              >
                {creating ? <Spinner size="sm" /> : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
