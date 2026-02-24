import { prisma } from './prisma';
import { clusterFaces } from './face-client';
import { generateFaceCrop } from './thumbnail';
import { getOriginalPath } from './storage';

export async function runFaceClustering(userId: string): Promise<void> {
  // Load all faces belonging to this user's photos
  const faces = await prisma.face.findMany({
    where: { photo: { userId } },
    select: { id: true, encoding: true },
  });

  if (faces.length === 0) return;

  const faceInputs = faces.map((f) => ({
    face_id: f.id,
    encoding: JSON.parse(f.encoding) as number[],
  }));

  let clusterResults;
  try {
    clusterResults = await clusterFaces(faceInputs);
  } catch (err) {
    console.error('[clustering] Face service call failed:', err);
    return;
  }

  // Group face IDs by cluster
  const clusterMap = new Map<number, string[]>();
  for (const { face_id, cluster_id } of clusterResults) {
    const existing = clusterMap.get(cluster_id) ?? [];
    existing.push(face_id);
    clusterMap.set(cluster_id, existing);
  }

  // For each cluster, find or create a Person and assign faces
  for (const [, faceIds] of clusterMap) {
    // Check if any face in this cluster is already assigned to a person owned by this user
    const existingFace = await prisma.face.findFirst({
      where: { id: { in: faceIds }, personId: { not: null }, person: { userId } },
      select: { personId: true },
    });

    let personId: string;

    if (existingFace?.personId) {
      personId = existingFace.personId;
    } else {
      const person = await prisma.person.create({ data: { userId } });
      personId = person.id;
    }

    // Assign all faces in cluster to this person
    await prisma.face.updateMany({
      where: { id: { in: faceIds } },
      data: { personId },
    });

    // Generate cover face crop if person has no cover yet
    const person = await prisma.person.findUnique({ where: { id: personId } });
    if (!person?.coverFaceName) {
      const representativeFace = await prisma.face.findFirst({
        where: { id: { in: faceIds } },
        include: { photo: true },
      });

      if (representativeFace) {
        const faceName = `face_${representativeFace.id}.webp`;
        try {
          await generateFaceCrop(
            getOriginalPath(representativeFace.photo.filename),
            faceName,
            {
              top: representativeFace.boxTop,
              right: representativeFace.boxRight,
              bottom: representativeFace.boxBottom,
              left: representativeFace.boxLeft,
            }
          );
          await prisma.person.update({
            where: { id: personId },
            data: { coverFaceName: faceName },
          });
        } catch (err) {
          console.error('[clustering] Face crop failed:', err);
        }
      }
    }
  }
}
