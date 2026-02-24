import face_recognition
import numpy as np
from io import BytesIO
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from models import DetectResponse, DetectedFace, BoundingBox, ClusterRequest, ClusterResponse, ClusterResult
from clustering import cluster_encodings

app = FastAPI(title="Face Recognition Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/detect", response_model=DetectResponse)
async def detect_faces(file: UploadFile = File(...)):
    """
    Detect all faces in an uploaded image.
    Returns bounding boxes and 128-d face encodings.
    """
    contents = await file.read()

    try:
        image = face_recognition.load_image_file(BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read image: {e}")

    # HOG model is fast; use "cnn" for better accuracy on GPU
    locations = face_recognition.face_locations(image, model="hog")
    encodings = face_recognition.face_encodings(image, locations)

    faces = []
    for (top, right, bottom, left), encoding in zip(locations, encodings):
        faces.append(
            DetectedFace(
                box=BoundingBox(top=top, right=right, bottom=bottom, left=left),
                encoding=encoding.tolist(),
            )
        )

    return DetectResponse(faces=faces)


@app.post("/cluster", response_model=ClusterResponse)
async def cluster_faces(request: ClusterRequest):
    """
    Cluster a set of face encodings into person groups.
    Returns cluster assignments for each face ID.
    """
    face_inputs = [
        {"face_id": f.face_id, "encoding": f.encoding}
        for f in request.faces
    ]

    results = cluster_encodings(face_inputs, tolerance=request.tolerance or 0.6)

    return ClusterResponse(
        clusters=[ClusterResult(**r) for r in results]
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
