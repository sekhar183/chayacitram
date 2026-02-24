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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await req.json() as { favorite?: boolean; archived?: boolean; restore?: boolean };

  const data: Record<string, unknown> = {};
  if (body.favorite !== undefined) data.favorite = body.favorite;
  if (body.archived !== undefined) data.archived = body.archived;
  if (body.restore) { data.deletedAt = null; data.archived = false; }

  const result = await prisma.photo.updateMany({
    where: { id, userId: session.user.id },
    data,
  });

  if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const permanent = new URL(req.url).searchParams.get('permanent') === 'true';

  const photo = await prisma.photo.findFirst({ where: { id, userId: session.user.id } });
  if (!photo) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (permanent || photo.deletedAt !== null) {
    // Permanent delete — remove files and DB record
    deleteFile(getOriginalPath(photo.filename));
    if (photo.thumbnailName) deleteFile(getThumbnailPath(photo.thumbnailName));
    await prisma.photo.delete({ where: { id } });
  } else {
    // Soft delete — move to trash
    await prisma.photo.updateMany({
      where: { id, userId: session.user.id },
      data: { deletedAt: new Date() },
    });
  }

  return NextResponse.json({ success: true });
}
