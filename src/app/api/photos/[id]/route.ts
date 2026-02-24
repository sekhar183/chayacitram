import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { deleteFile, getOriginalPath, getThumbnailPath } from '@/lib/storage';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const photo = await prisma.photo.findUnique({
    where: { id },
    include: {
      faces: { include: { person: true } },
      albumPhotos: { include: { album: true } },
    },
  });

  if (!photo) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(photo);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const photo = await prisma.photo.findUnique({ where: { id } });
  if (!photo) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Delete files from disk
  deleteFile(getOriginalPath(photo.filename));
  if (photo.thumbnailName) {
    deleteFile(getThumbnailPath(photo.thumbnailName));
  }

  // Cascade deletes faces and albumPhotos via Prisma
  await prisma.photo.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
