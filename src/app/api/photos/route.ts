import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { saveOriginal } from '@/lib/storage';
import { extractExif } from '@/lib/exif';
import { generateThumbnail } from '@/lib/thumbnail';
import { detectFaces, isFaceServiceAvailable } from '@/lib/face-client';
import { runFaceClustering } from '@/lib/clustering';

function createId() {
  return crypto.randomUUID().replace(/-/g, '');
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));
  const skip = (page - 1) * limit;

  const base = { userId, archived: false, deletedAt: null };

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

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.id;

  const formData = await req.formData();
  const files = formData.getAll('files') as File[];

  if (!files || files.length === 0) {
    return NextResponse.json({ error: 'No files provided' }, { status: 400 });
  }

  const results = [];

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      results.push({ error: `${file.name}: not an image` });
      continue;
    }

    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const id = createId();
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const filename = `${id}.${ext}`;
      const thumbnailName = `${id}.webp`;

      const [exif] = await Promise.all([
        extractExif(buffer),
        saveOriginal(buffer, filename),
      ]);

      await generateThumbnail(buffer, thumbnailName);

      const photo = await prisma.photo.create({
        data: {
          id,
          filename,
          originalName: file.name,
          mimeType: file.type,
          sizeBytes: buffer.length,
          takenAt: exif.takenAt,
          latitude: exif.latitude,
          longitude: exif.longitude,
          cameraMake: exif.cameraMake,
          cameraModel: exif.cameraModel,
          thumbnailName,
          userId,
        },
      });

      results.push(photo);
      void processFacesAsync(id, buffer, userId);
    } catch (err) {
      console.error(`Upload error for ${file.name}:`, err);
      results.push({ error: `${file.name}: upload failed` });
    }
  }

  return NextResponse.json({ results }, { status: 201 });
}

async function processFacesAsync(photoId: string, buffer: Buffer, userId: string) {
  try {
    const available = await isFaceServiceAvailable();
    if (!available) return;

    const detectedFaces = await detectFaces(buffer);

    if (detectedFaces.length > 0) {
      await prisma.face.createMany({
        data: detectedFaces.map((f) => ({
          id: createId(),
          photoId,
          boxTop: f.box.top,
          boxRight: f.box.right,
          boxBottom: f.box.bottom,
          boxLeft: f.box.left,
          encoding: JSON.stringify(f.encoding),
        })),
      });
    }

    await prisma.photo.update({ where: { id: photoId }, data: { facesProcessed: true } });
    await runFaceClustering(userId);
  } catch (err) {
    console.error(`[faces] Processing failed for photo ${photoId}:`, err);
  }
}
