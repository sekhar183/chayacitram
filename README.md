# Chayacitram

A self-hosted, multi-user photo management web app with automatic face recognition and location grouping.

## Features

- **Photos** — Upload and browse all photos in a timeline grouped by month. Drag-and-drop upload with batch support.
- **Multi-select** — Select multiple photos to archive, add to album, download, or trash in bulk.
- **Favorites** — Star photos to access them quickly in the Favorites section.
- **Recently Added** — View photos sorted by upload date.
- **Albums** — Create and manage albums. Add photos from the lightbox or via bulk selection.
- **People & Pets** — Automatically clusters photos by face into named person groups.
- **Places** — Photos grouped by GPS location (~11 km clusters), reverse-geocoded to city/town names via OpenStreetMap.
- **Map** — View GPS-tagged photos as pins on an interactive satellite map.
- **Archive** — Hide photos from the main timeline without deleting them.
- **Trash** — Soft-delete photos (move to trash), then restore or permanently delete.
- **Multi-user** — Each account has a fully isolated library.

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + Tailwind CSS
- [NextAuth.js v4](https://next-auth.js.org/) + bcryptjs — email + password auth
- [Prisma](https://www.prisma.io/) + SQLite
- [Sharp](https://sharp.pixelplumbing.com/) for thumbnail generation
- [exifr](https://github.com/MikeKovarik/exifr) for EXIF metadata extraction
- [react-leaflet](https://react-leaflet.js.org/) + ESRI tiles for the map view
- [Nominatim](https://nominatim.openstreetmap.org/) (OpenStreetMap) for reverse geocoding
- Python [FastAPI](https://fastapi.tiangolo.com/) + [face_recognition](https://github.com/ageitgey/face_recognition) + [scipy](https://scipy.org/) for face detection and clustering

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.9+ (optional — only for face recognition)
- `cmake` (required to build `dlib` for face recognition)
  ```bash
  brew install cmake   # macOS
  ```

### 1. Install Node dependencies

```bash
npm install
```

### 2. Configure environment

Create `.env.local`:

```env
NEXTAUTH_SECRET="your-random-32-char-secret"
NEXTAUTH_URL="http://localhost:3000"
DATABASE_URL="file:./dev.db"
UPLOAD_DIR="./uploads"
FACE_SERVICE_URL="http://localhost:8000"
```

### 3. Set up the database

```bash
npm run db:migrate
```

### 4. Set up the Python face service (optional)

```bash
cd face_service
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

> The face service is optional. The app works fully without it — the Persons section will stay empty.

### 5. Run the app

**Terminal 1 — Next.js:**
```bash
npm run dev
```

**Terminal 2 — Face service (optional):**
```bash
cd face_service
source venv/bin/activate
uvicorn main:app --port 8000 --reload
```

Open [http://localhost:3000](http://localhost:3000) and create an account.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXTAUTH_SECRET` | — | 32-byte random secret for JWT signing (**required**) |
| `NEXTAUTH_URL` | `http://localhost:3000` | App base URL (**required**) |
| `DATABASE_URL` | `file:./dev.db` | SQLite database path (relative to `prisma/`) |
| `UPLOAD_DIR` | `./uploads` | Directory for uploaded photos and thumbnails |
| `FACE_SERVICE_URL` | `http://localhost:8000` | URL of the Python face recognition service |

## Project Structure

```
chayacitram/
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── dev.db               # SQLite database (git-ignored)
├── uploads/                 # Photo storage (git-ignored)
│   ├── originals/           # Full-resolution uploads
│   └── thumbnails/          # Generated 400px WebP thumbnails
│       └── faces/           # Cropped face images for Persons
├── docs/
│   ├── HLD.md               # High Level Design
│   └── LLD.md               # Low Level Design
├── src/
│   ├── app/
│   │   ├── api/             # API route handlers
│   │   │   ├── photos/      # CRUD + PATCH (favorite/archive/restore) + soft-delete
│   │   │   ├── favorites/   # Favorited photos
│   │   │   ├── recently-added/
│   │   │   ├── archive/     # Archived photos
│   │   │   ├── trash/       # Trashed photos + empty trash
│   │   │   ├── albums/      # Albums CRUD + photo management
│   │   │   ├── persons/     # Person groups + rename + merge
│   │   │   ├── places/      # Location-grouped photos + reverse geocoding
│   │   │   ├── map/         # GPS coordinates for map pins
│   │   │   ├── storage/     # Storage usage stats
│   │   │   ├── uploads/     # Static file serving
│   │   │   └── auth/        # NextAuth + signup
│   │   ├── photos/          # Main timeline
│   │   ├── favorites/
│   │   ├── recently-added/
│   │   ├── albums/
│   │   ├── persons/
│   │   ├── places/          # Place cards grid + /[key] detail page
│   │   ├── map/
│   │   ├── archive/
│   │   ├── trash/
│   │   └── auth/            # Login + signup pages
│   ├── components/
│   │   ├── photos/          # PhotoTimeline, FilteredPhotoGrid, PhotoCard, PhotoLightbox
│   │   ├── albums/          # AlbumCard, AddToAlbumModal
│   │   ├── layout/          # Sidebar, AuthProvider
│   │   └── ui/              # Spinner, EmptyState
│   └── lib/                 # Prisma client, auth, storage, EXIF, thumbnail, face, geocode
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
3. `POST /cluster` runs scipy hierarchical clustering across all face encodings for the user
4. Similar faces are grouped into `Person` records, visible in the People & Pets section
5. You can rename persons and merge incorrectly split identities

## How Places Works

1. All GPS-tagged photos are fetched and clustered by a 0.1° grid (~11 km resolution)
2. Each cluster center is reverse-geocoded via Nominatim (OpenStreetMap, no API key needed)
3. Results are cached in-memory and rate-limited to 1 request/second per Nominatim's policy
4. Clicking a place shows all photos taken within ~5 km of that location
