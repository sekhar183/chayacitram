export interface PhotoWithMeta {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  takenAt: string | null;
  latitude: number | null;
  longitude: number | null;
  cameraMake: string | null;
  cameraModel: string | null;
  thumbnailName: string | null;
  facesProcessed: boolean;
  favorite: boolean;
  archived: boolean;
  deletedAt: string | null;
  createdAt: string;
}

export interface AlbumWithCount {
  id: string;
  name: string;
  description: string | null;
  photoCount: number;
  coverPhoto: PhotoWithMeta | null;
  createdAt: string;
  updatedAt: string;
}

export interface PersonWithCount {
  id: string;
  name: string | null;
  coverFaceName: string | null;
  faceCount: number;
  createdAt: string;
}

export interface MapPhoto {
  id: string;
  thumbnailName: string | null;
  latitude: number;
  longitude: number;
  takenAt: string | null;
}

export interface TimelineGroup {
  label: string; // e.g. "January 2025"
  yearMonth: string; // e.g. "2025-01"
  photos: PhotoWithMeta[];
}
