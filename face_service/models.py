from pydantic import BaseModel
from typing import List, Optional


class BoundingBox(BaseModel):
    top: int
    right: int
    bottom: int
    left: int


class DetectedFace(BaseModel):
    box: BoundingBox
    encoding: List[float]


class DetectResponse(BaseModel):
    faces: List[DetectedFace]


class FaceInput(BaseModel):
    face_id: str
    encoding: List[float]


class ClusterRequest(BaseModel):
    faces: List[FaceInput]
    tolerance: Optional[float] = 0.6


class ClusterResult(BaseModel):
    face_id: str
    cluster_id: int


class ClusterResponse(BaseModel):
    clusters: List[ClusterResult]
