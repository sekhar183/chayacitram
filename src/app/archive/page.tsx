'use client';

import FilteredPhotoGrid from '@/components/photos/FilteredPhotoGrid';
import { PhotoWithMeta } from '@/types';

const unarchiveIcon = (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
);

export default function ArchivePage() {
  const unarchiveAction = {
    label: 'Unarchive',
    icon: unarchiveIcon,
    onClick: async (photo: PhotoWithMeta) => {
      await fetch(`/api/photos/${photo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: false }),
      });
    },
  };

  const bulkUnarchive = {
    label: 'Unarchive',
    icon: unarchiveIcon,
    onClick: async (selectedIds: string[]) => {
      await Promise.all(selectedIds.map((id) =>
        fetch(`/api/photos/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ archived: false }),
        })
      ));
    },
  };

  return (
    <FilteredPhotoGrid
      title="Archive"
      apiUrl="/api/archive"
      emptyTitle="Archive is empty"
      emptyDescription="Archived photos are hidden from your main library"
      lightboxActions={[unarchiveAction]}
      bulkActions={[bulkUnarchive]}
    />
  );
}
