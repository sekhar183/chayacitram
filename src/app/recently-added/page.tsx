import FilteredPhotoGrid from '@/components/photos/FilteredPhotoGrid';

export default function RecentlyAddedPage() {
  return (
    <FilteredPhotoGrid
      title="Recently added"
      apiUrl="/api/recently-added"
      emptyTitle="No photos yet"
      emptyDescription="Photos you upload will appear here"
    />
  );
}
