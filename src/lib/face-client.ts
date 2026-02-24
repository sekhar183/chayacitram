const FACE_SERVICE_URL = process.env.FACE_SERVICE_URL ?? 'http://localhost:8000';

export interface DetectedFace {
  box: { top: number; right: number; bottom: number; left: number };
  encoding: number[];
}

export interface FaceInput {
  face_id: string;
  encoding: number[];
}

export interface ClusterResult {
  face_id: string;
  cluster_id: number;
}

export async function isFaceServiceAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${FACE_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function detectFaces(imageBuffer: Buffer): Promise<DetectedFace[]> {
  const formData = new FormData();
  const ab = imageBuffer.buffer.slice(imageBuffer.byteOffset, imageBuffer.byteOffset + imageBuffer.byteLength) as ArrayBuffer;
  formData.append('file', new Blob([ab], { type: 'image/jpeg' }), 'photo.jpg');

  const res = await fetch(`${FACE_SERVICE_URL}/detect`, {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    throw new Error(`Face service detect failed: ${res.status}`);
  }

  const data = await res.json() as { faces: DetectedFace[] };
  return data.faces;
}

export async function clusterFaces(
  faces: FaceInput[],
  tolerance = 0.6
): Promise<ClusterResult[]> {
  const res = await fetch(`${FACE_SERVICE_URL}/cluster`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ faces, tolerance }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    throw new Error(`Face service cluster failed: ${res.status}`);
  }

  const data = await res.json() as { clusters: ClusterResult[] };
  return data.clusters;
}
