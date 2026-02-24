import numpy as np
from typing import List, Dict


def cluster_encodings(faces: List[Dict], tolerance: float = 0.6) -> List[Dict]:
    """
    Cluster face encodings using scipy hierarchical clustering.

    Args:
        faces: List of {"face_id": str, "encoding": List[float]}
        tolerance: Distance threshold (lower = stricter matching)

    Returns:
        List of {"face_id": str, "cluster_id": int}
    """
    if not faces:
        return []

    if len(faces) == 1:
        return [{"face_id": faces[0]["face_id"], "cluster_id": 0}]

    encodings = np.array([f["encoding"] for f in faces])

    try:
        from scipy.cluster.hierarchy import fclusterdata
        labels = fclusterdata(
            encodings,
            t=tolerance,
            criterion="distance",
            metric="euclidean",
            method="average",
        )
        return [
            {"face_id": face["face_id"], "cluster_id": int(label) - 1}
            for face, label in zip(faces, labels)
        ]
    except Exception as e:
        print(f"[clustering] scipy clustering failed: {e}, falling back to single cluster")
        return [{"face_id": f["face_id"], "cluster_id": 0} for f in faces]
