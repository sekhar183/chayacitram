# High Level Design — Photo Library

## 1. System Overview

Photo Library is a self-hosted, multi-user photo management web application. Each user has a fully isolated library: their own photos, albums, and face-based person groups. A separate Python microservice handles face detection and clustering.

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│  /photos  /albums  /map  /persons  /auth/login          │
└──────────────────┬──────────────────────────────────────┘
                   │  HTTPS (Next.js API Routes)
┌──────────────────▼──────────────────────────────────────┐
│               Next.js App  (port 3000)                  │
│                                                         │
│  ┌─────────────┐  ┌────────────────┐  ┌─────────────┐  │
│  │  Auth Layer │  │   API Routes   │  │  React UI   │  │
│  │  NextAuth   │  │  /api/*        │  │  App Router │  │
│  │  JWT cookie │  │  + Prisma ORM  │  │  Tailwind   │  │
│  └─────────────┘  └───────┬────────┘  └─────────────┘  │
└──────────────────────────┬┴────────────────────────────┘
                           │                │
              ┌────────────▼───┐   ┌────────▼──────────┐
              │  SQLite DB     │   │  Local Filesystem  │
              │  prisma/dev.db │   │  uploads/          │
              │                │   │  ├─ originals/     │
              │  User          │   │  └─ thumbnails/    │
              │  Photo         │   │     └─ faces/      │
              │  Face          │   └───────────────────┘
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
| Photos | `/photos` | Timeline view grouped by month. Upload via drag-and-drop. |
| Albums | `/albums` | Create and manage albums. Add photos from lightbox. |
| Map | `/map` | Satellite map with pins for GPS-tagged photos. |
| Persons | `/persons` | Auto-clustered face groups. Rename and merge. |
| Auth | `/auth/login`, `/auth/signup` | Email + password auth forms. |

### 2.2 API Layer (Next.js Route Handlers)

All routes except `/api/auth/*` require a valid JWT session cookie. Every data query is scoped to the authenticated `userId`.

### 2.3 Face Recognition Service (Python FastAPI)

A standalone microservice on port 8000. Called asynchronously by the Next.js server after a photo upload. Not required for the app to function — photos upload normally if the service is unavailable.

### 2.4 Database (SQLite + Prisma)

Single-file SQLite database at `prisma/dev.db`. Prisma ORM provides type-safe queries and migrations.

### 2.5 File Storage (Local Filesystem)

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
     → Unauthenticated → redirect to /auth/login
     → Authenticated → userId extracted from JWT → scoped DB queries
```

---

## 4. Photo Upload Flow

```
Browser uploads files → POST /api/photos
  → Save original to disk
  → Extract EXIF (date, GPS, camera)       [exifr]
  → Generate 400px thumbnail               [Sharp]
  → Save Photo record to DB (with userId)
  → Return response to browser             ← user sees photo immediately
  → [async, background]
      → POST http://localhost:8000/detect  [face_recognition]
      → Save Face records to DB
      → POST http://localhost:8000/cluster [scipy]
      → Create/update Person records
      → Crop face thumbnails               [Sharp]
```

---

## 5. Tech Stack Summary

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | Next.js 14, React, Tailwind CSS | Full-stack framework, SSR, file-based routing |
| Auth | NextAuth.js v4, bcryptjs | Industry standard, JWT sessions, credentials provider |
| Database | SQLite + Prisma | Zero-config, single-file, type-safe ORM |
| Image processing | Sharp | Fast native thumbnail generation and face cropping |
| EXIF | exifr | Lightweight EXIF parser (date, GPS) |
| Map | react-leaflet, ESRI tiles | Open-source, no API key required |
| Face detection | face_recognition (dlib) | Accurate 128-d face encodings |
| Face clustering | scipy hierarchical | Deterministic, no training required |
| Face API | Python FastAPI + uvicorn | Fast async HTTP server |

---

## 6. Non-Functional Properties

- **Data isolation**: All DB queries filter by `userId`. Users cannot access each other's data.
- **Stateless auth**: JWT sessions — no session table in DB, horizontally scalable.
- **Async face processing**: Upload UX is instant; face recognition runs in background.
- **Local-first**: No cloud dependencies. Runs entirely on-device or on a private server.
- **Graceful degradation**: If the face service is offline, all other features work normally.
