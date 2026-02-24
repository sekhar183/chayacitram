import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: albumId } = await params;
  const body = await req.json() as { photoIds: string[] };

  if (!Array.isArray(body.photoIds) || body.photoIds.length === 0) {
    return NextResponse.json({ error: 'photoIds required' }, { status: 400 });
  }

  for (const photoId of body.photoIds) {
    await prisma.albumPhoto.upsert({
      where: { albumId_photoId: { albumId, photoId } },
      create: { albumId, photoId },
      update: {},
    });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: albumId } = await params;
  const body = await req.json() as { photoIds: string[] };

  if (!Array.isArray(body.photoIds) || body.photoIds.length === 0) {
    return NextResponse.json({ error: 'photoIds required' }, { status: 400 });
  }

  await prisma.albumPhoto.deleteMany({
    where: { albumId, photoId: { in: body.photoIds } },
  });

  return NextResponse.json({ success: true });
}
