import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const persons = await prisma.person.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { faces: true } } },
  });

  return NextResponse.json({
    persons: persons.map((p, i) => ({
      id: p.id,
      name: p.name ?? `Person ${i + 1}`,
      coverFaceName: p.coverFaceName,
      faceCount: p._count.faces,
      createdAt: p.createdAt,
    })),
  });
}
