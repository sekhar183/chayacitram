import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? './uploads';

export function getUploadDir() {
  return path.resolve(UPLOAD_DIR);
}

export function getOriginalsDir() {
  return path.join(getUploadDir(), 'originals');
}

export function getThumbnailsDir() {
  return path.join(getUploadDir(), 'thumbnails');
}

export function getFacesDir() {
  return path.join(getUploadDir(), 'thumbnails', 'faces');
}

export function getOriginalPath(filename: string) {
  return path.join(getOriginalsDir(), filename);
}

export function getThumbnailPath(filename: string) {
  return path.join(getThumbnailsDir(), filename);
}

export function getFacePath(filename: string) {
  return path.join(getFacesDir(), filename);
}

export function ensureDirectories() {
  for (const dir of [getOriginalsDir(), getThumbnailsDir(), getFacesDir()]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export async function saveOriginal(buffer: Buffer, filename: string): Promise<void> {
  ensureDirectories();
  fs.writeFileSync(getOriginalPath(filename), buffer);
}

export function deleteFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Silently ignore deletion errors
  }
}

export function readFile(filePath: string): Buffer | null {
  try {
    return fs.readFileSync(filePath);
  } catch {
    return null;
  }
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}
