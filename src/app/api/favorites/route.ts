import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));
  const skip = (page - 1) * limit;

  const base = { userId, favorite: true, archived: false, deletedAt: null };

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where: base,
      orderBy: [{ takenAt: 'desc' }, { createdAt: 'desc' }],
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
