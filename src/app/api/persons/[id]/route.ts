import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  const person = await prisma.person.findFirst({
    where: { id, userId: session.user.id },
    include: { faces: { include: { photo: true } } },
  });

  if (!person) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const photosMap = new Map<string, typeof person.faces[0]['photo']>();
  for (const face of person.faces) {
    if (!photosMap.has(face.photo.id)) photosMap.set(face.photo.id, face.photo);
  }

  return NextResponse.json({ ...person, photos: Array.from(photosMap.values()) });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await req.json() as { name: string };

  const result = await prisma.person.updateMany({
    where: { id, userId: session.user.id },
    data: { name: body.name?.trim() || null },
  });

  if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json(await prisma.person.findUnique({ where: { id } }));
}
