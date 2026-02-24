import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { reverseGeocode } from '@/lib/geocode';

export interface PlaceGroup {
  key: string;
  name: string;
  lat: number;
  lng: number;
  photoCount: number;
  coverPhoto: {
    id: string;
    filename: string;
    thumbnailName: string | null;
  };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  // Fetch all geotagged, non-archived, non-trashed photos
  const photos = await prisma.photo.findMany({
    where: {
      userId,
      archived: false,
      deletedAt: null,
      latitude: { not: null },
      longitude: { not: null },
    },
    select: { id: true, filename: true, thumbnailName: true, latitude: true, longitude: true, takenAt: true, createdAt: true },
    orderBy: [{ takenAt: 'desc' }, { createdAt: 'desc' }],
  });

  // Cluster by rounded 0.1° grid (~11 km)
  const groups = new Map<string, { lat: number; lng: number; photos: typeof photos }>();
  for (const p of photos) {
    const lat = p.latitude!;
    const lng = p.longitude!;
    const key = `${Math.round(lat * 10)}_${Math.round(lng * 10)}`;
    if (!groups.has(key)) {
      groups.set(key, { lat: Math.round(lat * 10) / 10, lng: Math.round(lng * 10) / 10, photos: [] });
    }
    groups.get(key)!.photos.push(p);
  }

  // Reverse geocode each group (sequential to respect rate limit)
  const places: PlaceGroup[] = [];
  for (const [key, group] of groups) {
    const name = await reverseGeocode(group.lat, group.lng);
    const cover = group.photos[0];
    places.push({
      key,
      name,
      lat: group.lat,
      lng: group.lng,
      photoCount: group.photos.length,
      coverPhoto: {
        id: cover.id,
        filename: cover.filename,
        thumbnailName: cover.thumbnailName,
      },
    });
  }

  // Sort by photo count descending
  places.sort((a, b) => b.photoCount - a.photoCount);

  return NextResponse.json({ places });
}
