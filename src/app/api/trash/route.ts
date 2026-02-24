import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteFile, getOriginalPath, getThumbnailPath } from '@/lib/storage';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));
  const skip = (page - 1) * limit;

  const base = { userId, deletedAt: { not: null } };

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where: base,
      orderBy: { deletedAt: 'desc' },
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

// Empty trash — permanently delete all trashed photos for this user
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const trashed = await prisma.photo.findMany({
    where: { userId, deletedAt: { not: null } },
    select: { id: true, filename: true, thumbnailName: true },
  });

  for (const photo of trashed) {
    deleteFile(getOriginalPath(photo.filename));
    if (photo.thumbnailName) deleteFile(getThumbnailPath(photo.thumbnailName));
  }

  await prisma.photo.deleteMany({ where: { userId, deletedAt: { not: null } } });

  return NextResponse.json({ success: true, count: trashed.length });
}
