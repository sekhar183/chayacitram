import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const photos = await prisma.photo.findMany({
    where: {
      latitude: { not: null },
      longitude: { not: null },
    },
    select: {
      id: true,
      thumbnailName: true,
      latitude: true,
      longitude: true,
      takenAt: true,
    },
    orderBy: { takenAt: 'desc' },
  });

  return NextResponse.json({ photos });
}
