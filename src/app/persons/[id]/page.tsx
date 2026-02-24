'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { PhotoWithMeta, PersonWithCount } from '@/types';
import PhotoCard from '@/components/photos/PhotoCard';
import PhotoLightbox from '@/components/photos/PhotoLightbox';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';

interface PersonDetail extends PersonWithCount {
  photos: PhotoWithMeta[];
}

export default function PersonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const personId = params.id as string;

  const [person, setPerson] = useState<PersonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoWithMeta | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [showMerge, setShowMerge] = useState(false);
  const [allPersons, setAllPersons] = useState<PersonWithCount[]>([]);
  const [merging, setMerging] = useState(false);

  useEffect(() => {
    fetch(`/api/persons/${personId}`)
      .then((r) => r.json())
      .then((d: PersonDetail) => {
        setPerson(d);
        setEditName(d.name ?? '');
      })
      .finally(() => setLoading(false));
  }, [personId]);

  const saveName = async () => {
    if (!person) return;
    await fetch(`/api/persons/${personId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName }),
    });
    setPerson({ ...person, name: editName || null });
    setEditing(false);
  };

  const openMerge = async () => {
    const res = await fetch('/api/persons');
    const d = await res.json() as { persons: PersonWithCount[] };
    setAllPersons(d.persons.filter((p) => p.id !== personId));
    setShowMerge(true);
  };

  const mergePerson = async (sourceId: string) => {
    setMerging(true);
    await fetch(`/api/persons/${personId}/merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourcePersonId: sourceId }),
    });
    router.push('/persons');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Spinner size="lg" /></div>;
  }

  if (!person) {
    return <div className="flex items-center justify-center h-full text-gray-400">Person not found</div>;
  }

  const photos = person.photos;
  const displayName = person.name ?? 'Unknown Person';

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <Link href="/persons" className="text-gray-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>

        {/* Avatar */}
        {person.coverFaceName && (
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gray-800 flex-shrink-0">
            <Image
              src={`/api/uploads/${person.coverFaceName}`}
              alt={displayName}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        )}

        {editing ? (
          <div className="flex gap-2 flex-1">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(false); }}
              autoFocus
              placeholder="Enter name..."
              className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-1.5 border border-gray-600 focus:outline-none focus:border-indigo-500 text-sm max-w-xs"
            />
            <button onClick={saveName} className="text-sm text-indigo-400 hover:text-indigo-300">Save</button>
            <button onClick={() => setEditing(false)} className="text-sm text-gray-500 hover:text-gray-300">Cancel</button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <h1 className="text-xl font-bold text-white">{displayName}</h1>
            <span className="text-sm text-gray-500">({photos.length} photos)</span>
            <button onClick={() => setEditing(true)} className="text-gray-500 hover:text-gray-300">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
        )}

        <button
          onClick={openMerge}
          className="text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded-lg border border-gray-700 hover:border-gray-500"
        >
          Merge with...
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {photos.length === 0 ? (
          <div className="text-gray-500 text-center py-16">No photos found</div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-1">
            {photos.map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                onClick={(p) => {
                  const idx = photos.findIndex((x) => x.id === p.id);
                  setLightboxIndex(idx);
                  setLightboxPhoto(p);
                }}
              />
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

      <Modal isOpen={showMerge} onClose={() => setShowMerge(false)} title="Merge with another person">
        {allPersons.length === 0 ? (
          <p className="text-sm text-gray-400">No other persons to merge with.</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {allPersons.map((p, i) => (
              <button
                key={p.id}
                onClick={() => mergePerson(p.id)}
                disabled={merging}
                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 text-left"
              >
                {p.coverFaceName ? (
                  <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-700 flex-shrink-0">
                    <Image
                      src={`/api/uploads/${p.coverFaceName}`}
                      alt={p.name ?? `Person ${i + 1}`}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-700 flex-shrink-0" />
                )}
                <div>
                  <div className="text-sm text-white">{p.name ?? `Person ${i + 1}`}</div>
                  <div className="text-xs text-gray-500">{p.faceCount} photos</div>
                </div>
                {merging && <Spinner size="sm" />}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
