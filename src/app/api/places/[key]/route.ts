import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// key format: "${Math.round(lat*10)}_${Math.round(lng*10)}"
function parseKey(key: string): { lat: number; lng: number } | null {
  const parts = key.split('_');
  if (parts.length !== 2) return null;
  const lat = parseInt(parts[0], 10) / 10;
  const lng = parseInt(parts[1], 10) / 10;
  if (isNaN(lat) || isNaN(lng)) return null;
  return { lat, lng };
}

export async function GET(req: NextRequest, { params }: { params: { key: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const coords = parseKey(params.key);
  if (!coords) return NextResponse.json({ error: 'Invalid key' }, { status: 400 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));
  const skip = (page - 1) * limit;

  // ±0.05° tolerance (half a grid cell)
  const DELTA = 0.05;
  const base = {
    userId,
    archived: false,
    deletedAt: null,
    latitude: { gte: coords.lat - DELTA, lte: coords.lat + DELTA },
    longitude: { gte: coords.lng - DELTA, lte: coords.lng + DELTA },
  };

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where: base,
      orderBy: [{ takenAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.photo.count({ where: base }),
  ]);

  return NextResponse.json({
    photos,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
