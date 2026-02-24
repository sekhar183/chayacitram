import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const albums = await prisma.album.findMany({
    where: { userId },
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

  return NextResponse.json({
    albums: albums.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      photoCount: a._count.albumPhotos,
      coverPhoto: a.albumPhotos[0]?.photo ?? null,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json() as { name: string; description?: string };
  if (!body.name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  const album = await prisma.album.create({
    data: { name: body.name.trim(), description: body.description?.trim(), userId: session.user.id },
  });

  return NextResponse.json(album, { status: 201 });
}
