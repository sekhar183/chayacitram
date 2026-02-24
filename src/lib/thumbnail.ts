import sharp from 'sharp';
import { getThumbnailPath, getFacePath, ensureDirectories } from './storage';

export async function generateThumbnail(
  buffer: Buffer,
  thumbnailName: string
): Promise<void> {
  ensureDirectories();
  await sharp(buffer)
    .rotate() // auto-rotate based on EXIF orientation
    .resize(400, 400, { fit: 'cover', position: 'attention' })
    .webp({ quality: 80 })
    .toFile(getThumbnailPath(thumbnailName));
}

export async function generateFaceCrop(
  originalPath: string,
  faceName: string,
  box: { top: number; left: number; bottom: number; right: number }
): Promise<void> {
  ensureDirectories();
  const { top, left, bottom, right } = box;
  const width = right - left;
  const height = bottom - top;

  // Add 40% padding around the face
  const padX = Math.round(width * 0.4);
  const padY = Math.round(height * 0.4);

  await sharp(originalPath)
    .rotate()
    .extract({
      left: Math.max(0, left - padX),
      top: Math.max(0, top - padY),
      width: width + padX * 2,
      height: height + padY * 2,
    })
    .resize(200, 200, { fit: 'cover' })
    .webp({ quality: 85 })
    .toFile(getFacePath(faceName));
}
