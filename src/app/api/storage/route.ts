import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const result = await prisma.photo.aggregate({
    where: { userId: session.user.id },
    _sum: { sizeBytes: true },
    _count: true,
  });

  return NextResponse.json({
    totalBytes: result._sum.sizeBytes ?? 0,
    photoCount: result._count,
  });
}
