import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;
  const { id: targetId } = await params;
  const body = await req.json() as { sourcePersonId: string };

  if (!body.sourcePersonId) return NextResponse.json({ error: 'sourcePersonId required' }, { status: 400 });
  if (body.sourcePersonId === targetId) return NextResponse.json({ error: 'Cannot merge with self' }, { status: 400 });

  const [target, source] = await Promise.all([
    prisma.person.findUnique({ where: { id: targetId, userId } }),
    prisma.person.findUnique({ where: { id: body.sourcePersonId, userId } }),
  ]);

  if (!target || !source) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.face.updateMany({ where: { personId: body.sourcePersonId }, data: { personId: targetId } });
  await prisma.person.delete({ where: { id: body.sourcePersonId } });

  return NextResponse.json(await prisma.person.findUnique({ where: { id: targetId } }));
}
