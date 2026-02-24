import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const persons = await prisma.person.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      _count: { select: { faces: true } },
    },
  });

  const result = persons.map((p, i) => ({
    id: p.id,
    name: p.name ?? `Person ${i + 1}`,
    coverFaceName: p.coverFaceName,
    faceCount: p._count.faces,
    createdAt: p.createdAt,
  }));

  return NextResponse.json({ persons: result });
}
