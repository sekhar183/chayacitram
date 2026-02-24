# High Level Design — Chayacitram

## 1. System Overview

Chayacitram is a self-hosted, multi-user photo management web application. Each user has a fully isolated library: their own photos, albums, face-based person groups, and location-grouped places. A separate Python microservice handles face detection and clustering.

```
┌─────────────────────────────────────────────────────────────────┐
│                            Browser                              │
│  /photos  /favorites  /recently-added  /albums  /places  /map  │
│  /persons  /archive  /trash  /auth/login                        │
└──────────────────┬──────────────────────────────────────────────┘
                   │  HTTPS (Next.js API Routes)
┌──────────────────▼──────────────────────────────────────────────┐
│                  Next.js App  (port 3000)                        │
│                                                                  │
│  ┌─────────────┐  ┌─────────────────┐  ┌─────────────────────┐  │
│  │  Auth Layer │  │   API Routes    │  │     React UI        │  │
│  │  NextAuth   │  │  /api/*         │  │  App Router         │  │
│  │  JWT cookie │  │  + Prisma ORM   │  │  Tailwind CSS       │  │
│  └─────────────┘  └───────┬─────────┘  └─────────────────────┘  │
└──────────────────────────┬┴──────────────────────────────────────┘
                           │                  │
              ┌────────────▼───┐   ┌──────────▼──────────┐
              │  SQLite DB     │   │  Local Filesystem    │
              │  prisma/dev.db │   │  uploads/            │
              │                │   │  ├─ originals/       │
              │  User          │   │  └─ thumbnails/      │
              │  Photo         │   │     └─ faces/        │
              │  Face          │   └─────────────────────┘
              │  Person        │
              │  Album         │                │
              │  AlbumPhoto    │   ┌────────────▼──────────┐
              └────────────────┘   │  Face Service  :8000  │
                                   │  Python FastAPI        │
                                   │  face_recognition      │
                                   │  scipy clustering      │
                                   └───────────────────────┘
```

---

## 2. Key Components

### 2.1 Frontend (Next.js App Router)

| Section | Route | Description |
|---------|-------|-------------|
| Photos | `/photos` | Timeline grouped by month. Drag-and-drop upload. Multi-select with bulk actions. |
| Favorites | `/favorites` | Photos marked as favorite. |
| Recently Added | `/recently-added` | Photos ordered by upload date. |
| Albums | `/albums` | Create and manage albums. Add photos from lightbox or bulk selection. |
| People & Pets | `/persons` | Auto-clustered face groups. Rename and merge. |
| Places | `/places` | Photos grouped by GPS location (~11 km clusters), reverse-geocoded via Nominatim. |
| Map | `/map` | Satellite map with pins for all GPS-tagged photos. |
| Archive | `/archive` | Archived photos hidden from main timeline. |
| Trash | `/trash` | Soft-deleted photos. Restore or permanently delete. |
| Auth | `/auth/login`, `/auth/signup` | Email + password auth forms. |

### 2.2 Reusable Components

| Component | Purpose |
|-----------|---------|
| `FilteredPhotoGrid` | Generic paginated photo grid for filtered views (Favorites, Archive, Trash, Recently Added, Places/[key]). Accepts custom lightbox actions, bulk actions, header action, and visibility flags. |
| `PhotoTimeline` | Main photos page — grouped by month, upload zone, multi-select bar (archive, add to album, download, trash). |
| `PhotoLightbox` | Full-screen viewer with keyboard nav, EXIF panel, favorite toggle, configurable extra actions. |
| `PhotoCard` | Thumbnail with hover overlay, checkbox for multi-select, favorite indicator. |
| `AddToAlbumModal` | Select or create an album for one or more photos. |
| `Sidebar` | Navigation sections: Primary / Library / Map / Utilities + storage widget + user menu. |

### 2.3 API Layer (Next.js Route Handlers)

All routes except `/api/auth/*` require a valid JWT session cookie. Every data query is scoped to the authenticated `userId`.

### 2.4 Face Recognition Service (Python FastAPI)

A standalone microservice on port 8000. Called asynchronously after a photo upload. Not required — photos upload and all other features work if the service is unavailable.

### 2.5 Database (SQLite + Prisma)

Single-file SQLite at `prisma/dev.db`. Prisma provides type-safe queries and migrations.

### 2.6 File Storage (Local Filesystem)

| Path | Contents |
|------|----------|
| `uploads/originals/` | Full-resolution uploaded photos |
| `uploads/thumbnails/` | 400×400 WebP thumbnails (Sharp) |
| `uploads/thumbnails/faces/` | 200×200 WebP face crops for Persons section |

---

## 3. Authentication Flow

```
User → POST /auth/login (credentials)
     → NextAuth verifies email + bcrypt password
     → Issues JWT stored in httpOnly cookie
     → Next.js Middleware checks cookie on every request
     → Unauthenticated → redirect to /auth/login (pages) or 401 (API routes)
     → Authenticated → userId extracted from JWT → scoped DB queries
```

---

## 4. Photo Lifecycle

```
Upload:
  Browser → POST /api/photos (multipart)
    → Save original → Extract EXIF (date, GPS, camera) → Generate thumbnail
    → Insert Photo record (userId, favorite=false, archived=false, deletedAt=null)
    → [async] face detect → cluster → update Persons

Soft delete (Move to Trash):
  DELETE /api/photos/:id  →  Photo.deletedAt = now()

Permanent delete:
  DELETE /api/photos/:id?permanent=true  OR  DELETE when already in trash
    →  Delete file from disk + Photo record from DB

Restore from Trash:
  PATCH /api/photos/:id  { restore: true }
    →  Photo.deletedAt = null, Photo.archived = false

Archive / Unarchive:
  PATCH /api/photos/:id  { archived: true | false }

Favorite / Unfavorite:
  PATCH /api/photos/:id  { favorite: true | false }
```

---

## 5. Places Feature

```
GET /api/places
  → Fetch all geotagged, non-archived, non-trashed photos
  → Cluster by 0.1° grid (≈11 km) using Math.round(lat*10)_Math.round(lng*10) key
  → Reverse geocode each cluster center via Nominatim (in-memory cache, 1 req/sec)
  → Return sorted place groups with cover photo

GET /api/places/:key
  → Parse key → lat/lng
  → Return paginated photos within ±0.05° of that coordinate
```

---

## 6. Tech Stack Summary

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | Next.js 14, React, Tailwind CSS | Full-stack framework, SSR, file-based routing |
| Auth | NextAuth.js v4, bcryptjs | Industry standard, JWT sessions, credentials provider |
| Database | SQLite + Prisma | Zero-config, single-file, type-safe ORM |
| Image processing | Sharp | Fast native thumbnail generation and face cropping |
| EXIF | exifr | Lightweight EXIF parser (date, GPS) |
| Map | react-leaflet, ESRI tiles | Open-source, no API key required |
| Geocoding | Nominatim (OpenStreetMap) | Free reverse geocoding, no API key, rate-limited to 1 req/sec |
| Face detection | face_recognition (dlib) | Accurate 128-d face encodings |
| Face clustering | scipy hierarchical | Deterministic, no training required |
| Face API | Python FastAPI + uvicorn | Fast async HTTP server |

---

## 7. Non-Functional Properties

- **Data isolation**: All DB queries filter by `userId`. Users cannot access each other's data.
- **Stateless auth**: JWT sessions — no session table in DB, horizontally scalable.
- **Soft delete**: Photos moved to trash retain their files; permanent deletion is explicit.
- **Async face processing**: Upload UX is instant; face recognition runs in background.
- **Local-first**: No cloud dependencies (except optional Nominatim for reverse geocoding).
- **Graceful degradation**: Face service offline → uploads still work; Nominatim unavailable → places show "Unknown location".
