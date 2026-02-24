import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '50', 10));
  const skip = (page - 1) * limit;

  const album = await prisma.album.findUnique({
    where: { id, userId: session.user.id },
    include: {
      albumPhotos: { orderBy: { addedAt: 'desc' }, skip, take: limit, include: { photo: true } },
      _count: { select: { albumPhotos: true } },
    },
  });

  if (!album) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({
    ...album,
    photos: album.albumPhotos.map((ap) => ap.photo),
    photoCount: album._count.albumPhotos,
    pagination: { page, limit, total: album._count.albumPhotos },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await req.json() as { name?: string; description?: string };

  const album = await prisma.album.update({
    where: { id, userId: session.user.id },
    data: {
      ...(body.name ? { name: body.name.trim() } : {}),
      ...(body.description !== undefined ? { description: body.description.trim() || null } : {}),
    },
  });

  return NextResponse.json(album);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  await prisma.album.delete({ where: { id, userId: session.user.id } });
  return NextResponse.json({ success: true });
}
