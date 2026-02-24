import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const albums = await prisma.album.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      albumPhotos: {
        take: 1,
        orderBy: { addedAt: 'asc' },
        include: { photo: true },
      },
      _count: { select: { albumPhotos: true } },
    },
  });

  const result = albums.map((album) => ({
    id: album.id,
    name: album.name,
    description: album.description,
    photoCount: album._count.albumPhotos,
    coverPhoto: album.albumPhotos[0]?.photo ?? null,
    createdAt: album.createdAt,
    updatedAt: album.updatedAt,
  }));

  return NextResponse.json({ albums: result });
}

export async function POST(req: NextRequest) {
  const body = await req.json() as { name: string; description?: string };

  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const album = await prisma.album.create({
    data: { name: body.name.trim(), description: body.description?.trim() },
  });

  return NextResponse.json(album, { status: 201 });
}
