import * as exifr from 'exifr';

export interface ExifData {
  takenAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  cameraMake: string | null;
  cameraModel: string | null;
}

export async function extractExif(buffer: Buffer): Promise<ExifData> {
  try {
    const data = await exifr.parse(buffer, {
      tiff: true,
      exif: true,
      gps: true,
      translateKeys: true,
      translateValues: true,
    });

    if (!data) {
      return { takenAt: null, latitude: null, longitude: null, cameraMake: null, cameraModel: null };
    }

    let takenAt: Date | null = null;
    if (data.DateTimeOriginal instanceof Date) {
      takenAt = data.DateTimeOriginal;
    } else if (data.CreateDate instanceof Date) {
      takenAt = data.CreateDate;
    } else if (data.DateTime instanceof Date) {
      takenAt = data.DateTime;
    }

    const latitude = typeof data.latitude === 'number' ? data.latitude : null;
    const longitude = typeof data.longitude === 'number' ? data.longitude : null;
    const cameraMake = typeof data.Make === 'string' ? data.Make.trim() : null;
    const cameraModel = typeof data.Model === 'string' ? data.Model.trim() : null;

    return { takenAt, latitude, longitude, cameraMake, cameraModel };
  } catch {
    return { takenAt: null, latitude: null, longitude: null, cameraMake: null, cameraModel: null };
  }
}
