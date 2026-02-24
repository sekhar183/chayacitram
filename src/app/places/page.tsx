'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Spinner from '@/components/ui/Spinner';
import EmptyState from '@/components/ui/EmptyState';
import type { PlaceGroup } from '@/app/api/places/route';

export default function PlacesPage() {
  const [places, setPlaces] = useState<PlaceGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/places')
      .then((r) => r.json())
      .then((d: { places: PlaceGroup[] }) => setPlaces(d.places))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Places</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" />
          </div>
        ) : places.length === 0 ? (
          <EmptyState
            title="No places yet"
            description="Photos with GPS data will be grouped here by location"
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {places.map((place) => (
              <Link key={place.key} href={`/places/${place.key}`} className="group block">
                <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-800">
                  <Image
                    src={`/api/uploads/${place.coverPhoto.thumbnailName ?? place.coverPhoto.filename}`}
                    alt={place.name}
                    fill
                    className="object-cover transition-transform duration-200 group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                    <p className="text-sm font-medium text-white truncate">{place.name}</p>
                    <p className="text-xs text-gray-400">{place.photoCount} {place.photoCount === 1 ? 'photo' : 'photos'}</p>
                  </div>
                  {/* Pin icon overlay */}
                  <div className="absolute top-2 left-2 p-1 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
