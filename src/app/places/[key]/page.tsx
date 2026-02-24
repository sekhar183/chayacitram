'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import FilteredPhotoGrid from '@/components/photos/FilteredPhotoGrid';
import type { PlaceGroup } from '@/app/api/places/route';

export default function PlacePage() {
  const { key } = useParams<{ key: string }>();
  const [place, setPlace] = useState<PlaceGroup | null>(null);

  useEffect(() => {
    fetch('/api/places')
      .then((r) => r.json())
      .then((d: { places: PlaceGroup[] }) => {
        const found = d.places.find((p) => p.key === key);
        if (found) setPlace(found);
      });
  }, [key]);

  return (
    <FilteredPhotoGrid
      title={place?.name ?? 'Place'}
      apiUrl={`/api/places/${key}`}
      emptyTitle="No photos here"
      emptyDescription="No photos found for this location"
      backHref="/places"
    />
  );
}
