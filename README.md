# Photo Library

A self-hosted photo management web app with automatic face recognition.

## Features

- **Photos** — Upload and browse all photos in a timeline grouped by month
- **Albums** — Organize photos into named albums
- **Map** — View GPS-tagged photos as pins on an interactive map
- **Persons** — Automatically clusters photos by face into person groups

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + Tailwind CSS
- [Prisma](https://www.prisma.io/) + SQLite
- [Sharp](https://sharp.pixelplumbing.com/) for thumbnail generation
- [exifr](https://github.com/MikeKovarik/exifr) for EXIF metadata extraction
- [react-leaflet](https://react-leaflet.js.org/) + OpenStreetMap for the map view
- Python [FastAPI](https://fastapi.tiangolo.com/) + [face_recognition](https://github.com/ageitgey/face_recognition) + [scipy](https://scipy.org/) for face detection and clustering

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.9+
- `cmake` (required to build `dlib` for face recognition)
  ```bash
  brew install cmake   # macOS
  ```

### 1. Install Node dependencies

```bash
npm install
```

### 2. Set up the database

```bash
npm run db:migrate
```

### 3. Set up the Python face service

```bash
cd face_service
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

> The face service is optional. The app works fully without it — the Persons section will just stay empty.

### 4. Run the app

Open **two terminals**:

**Terminal 1 — Next.js:**
```bash
npm run dev
```

**Terminal 2 — Face service:**
```bash
cd face_service
source venv/bin/activate
uvicorn main:app --port 8000 --reload
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Configured in `.env.local` (created automatically, not committed):

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./dev.db` | SQLite database path (relative to `prisma/`) |
| `UPLOAD_DIR` | `./uploads` | Directory for uploaded photos and thumbnails |
| `FACE_SERVICE_URL` | `http://localhost:8000` | URL of the Python face recognition service |

## Project Structure

```
immich-app/
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── dev.db               # SQLite database (git-ignored)
├── uploads/                 # Photo storage (git-ignored)
│   ├── originals/           # Full-resolution uploads
│   └── thumbnails/          # Generated 400px WebP thumbnails
│       └── faces/           # Cropped face images for Persons
├── src/
│   ├── app/                 # Next.js App Router pages + API routes
│   ├── components/          # React components
│   └── lib/                 # Prisma client, storage, EXIF, thumbnail, face utilities
└── face_service/            # Python FastAPI face recognition service
    ├── main.py              # /health, /detect, /cluster endpoints
    ├── clustering.py        # scipy hierarchical face clustering
    └── requirements.txt
```

## Useful Commands

```bash
npm run dev          # Start Next.js dev server
npm run build        # Production build
npm run db:migrate   # Apply database migrations
npm run db:studio    # Open Prisma Studio (visual DB browser)
```

## How Face Recognition Works

1. When a photo is uploaded, the Next.js API calls `POST /detect` on the face service
2. Detected face bounding boxes and 128-d encodings (via dlib) are saved to the database
3. `POST /cluster` runs scipy hierarchical clustering across all face encodings
4. Similar faces are grouped into `Person` records, visible in the Persons section
5. You can rename persons and merge incorrectly split identities
