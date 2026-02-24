'use client';

import { useCallback, useState } from 'react';
import FilteredPhotoGrid from '@/components/photos/FilteredPhotoGrid';
import { PhotoWithMeta } from '@/types';

const restoreIcon = (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
  </svg>
);

const deleteIcon = (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

export default function TrashPage() {
  const [key, setKey] = useState(0);

  const refresh = useCallback(() => setKey((k) => k + 1), []);

  const restoreAction = {
    label: 'Restore',
    icon: restoreIcon,
    onClick: async (photo: PhotoWithMeta) => {
      await fetch(`/api/photos/${photo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
    },
  };

  const permanentDeleteAction = {
    label: 'Delete permanently',
    icon: deleteIcon,
    className: 'text-red-400 hover:text-red-300',
    onClick: async (photo: PhotoWithMeta) => {
      if (!confirm('Permanently delete this photo? This cannot be undone.')) return;
      await fetch(`/api/photos/${photo.id}?permanent=true`, { method: 'DELETE' });
    },
  };

  const bulkRestore = {
    label: 'Restore',
    icon: restoreIcon,
    onClick: async (selectedIds: string[]) => {
      await Promise.all(selectedIds.map((id) =>
        fetch(`/api/photos/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restore: true }),
        })
      ));
    },
  };

  const bulkDeletePermanent = {
    label: 'Delete permanently',
    icon: deleteIcon,
    className: 'text-red-400 hover:text-red-300',
    onClick: async (selectedIds: string[]) => {
      if (!confirm(`Permanently delete ${selectedIds.length} photo${selectedIds.length > 1 ? 's' : ''}? This cannot be undone.`)) return;
      await Promise.all(selectedIds.map((id) =>
        fetch(`/api/photos/${id}?permanent=true`, { method: 'DELETE' })
      ));
    },
  };

  const emptyTrash = async () => {
    if (!confirm('Permanently delete all trashed photos? This cannot be undone.')) return;
    await fetch('/api/trash', { method: 'DELETE' });
    refresh();
  };

  return (
    <FilteredPhotoGrid
      key={key}
      title="Trash"
      apiUrl="/api/trash"
      emptyTitle="Trash is empty"
      emptyDescription="Deleted photos are kept here before permanent removal"
      lightboxActions={[restoreAction, permanentDeleteAction]}
      bulkActions={[bulkRestore, bulkDeletePermanent]}
      showStandardBulk={false}
      hideLightboxDelete
      hideLightboxAlbum
      headerAction={{
        label: 'Empty trash',
        icon: deleteIcon,
        className: 'bg-red-900/30 hover:bg-red-900/50 text-red-400 hover:text-red-300',
        onClick: emptyTrash,
      }}
    />
  );
}
