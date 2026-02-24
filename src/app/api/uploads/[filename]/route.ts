import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { getUploadDir } from '@/lib/storage';

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
};

function findFile(filename: string): { filePath: string; mimeType: string } | null {
  const uploadDir = getUploadDir();
  const searchDirs = [
    path.join(uploadDir, 'thumbnails'),
    path.join(uploadDir, 'originals'),
    path.join(uploadDir, 'thumbnails', 'faces'),
  ];

  for (const dir of searchDirs) {
    const filePath = path.join(dir, filename);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_MAP[ext] ?? 'application/octet-stream';
      return { filePath, mimeType };
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;

  if (!filename || filename.includes('..') || filename.includes('/')) {
    return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
  }

  const found = findFile(filename);
  if (!found) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const { filePath, mimeType } = found;
  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Length': String(buffer.length),
    },
  });
}
