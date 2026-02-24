import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: targetId } = await params;
  const body = await req.json() as { sourcePersonId: string };

  if (!body.sourcePersonId) {
    return NextResponse.json({ error: 'sourcePersonId required' }, { status: 400 });
  }

  if (body.sourcePersonId === targetId) {
    return NextResponse.json({ error: 'Cannot merge a person with themselves' }, { status: 400 });
  }

  // Move all faces from source to target
  await prisma.face.updateMany({
    where: { personId: body.sourcePersonId },
    data: { personId: targetId },
  });

  // Delete the source person
  await prisma.person.delete({ where: { id: body.sourcePersonId } });

  const updated = await prisma.person.findUnique({ where: { id: targetId } });
  return NextResponse.json(updated);
}
