import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

async function verifyAlbumOwnership(albumId: string, userId: string) {
  const album = await prisma.album.findUnique({ where: { id: albumId, userId } });
  return album !== null;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: albumId } = await params;

  if (!await verifyAlbumOwnership(albumId, session.user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const body = await req.json() as { photoIds: string[] };
  if (!Array.isArray(body.photoIds) || body.photoIds.length === 0) {
    return NextResponse.json({ error: 'photoIds required' }, { status: 400 });
  }

  for (const photoId of body.photoIds) {
    await prisma.albumPhoto.upsert({
      where: { albumId_photoId: { albumId, photoId } },
      create: { albumId, photoId },
      update: {},
    });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: albumId } = await params;

  if (!await verifyAlbumOwnership(albumId, session.user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const body = await req.json() as { photoIds: string[] };
  if (!Array.isArray(body.photoIds) || body.photoIds.length === 0) {
    return NextResponse.json({ error: 'photoIds required' }, { status: 400 });
  }

  await prisma.albumPhoto.deleteMany({ where: { albumId, photoId: { in: body.photoIds } } });
  return NextResponse.json({ success: true });
}
