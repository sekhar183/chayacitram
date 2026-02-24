import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const photos = await prisma.photo.findMany({
    where: { userId: session.user.id, latitude: { not: null }, longitude: { not: null } },
    select: { id: true, thumbnailName: true, latitude: true, longitude: true, takenAt: true },
    orderBy: { takenAt: 'desc' },
  });

  return NextResponse.json({ photos });
}
