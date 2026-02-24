import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteFile, getOriginalPath, getThumbnailPath } from '@/lib/storage';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const photo = await prisma.photo.findUnique({
    where: { id, userId: session.user.id },
    include: {
      faces: { include: { person: true } },
      albumPhotos: { include: { album: true } },
    },
  });

  if (!photo) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(photo);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const photo = await prisma.photo.findUnique({ where: { id, userId: session.user.id } });
  if (!photo) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  deleteFile(getOriginalPath(photo.filename));
  if (photo.thumbnailName) deleteFile(getThumbnailPath(photo.thumbnailName));
  await prisma.photo.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
