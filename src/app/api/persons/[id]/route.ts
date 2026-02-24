import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      faces: {
        include: { photo: true },
      },
    },
  });

  if (!person) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Get unique photos for this person
  const photosMap = new Map<string, typeof person.faces[0]['photo']>();
  for (const face of person.faces) {
    if (!photosMap.has(face.photo.id)) {
      photosMap.set(face.photo.id, face.photo);
    }
  }

  return NextResponse.json({
    ...person,
    photos: Array.from(photosMap.values()),
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json() as { name: string };

  const person = await prisma.person.update({
    where: { id },
    data: { name: body.name?.trim() || null },
  });

  return NextResponse.json(person);
}
