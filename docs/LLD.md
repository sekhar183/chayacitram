# Low Level Design — Chayacitram

## 1. Database Schema (ERD)

```
User
  id           String   @id @default(cuid())
  email        String   @unique
  name         String?
  passwordHash String               ← bcrypt, cost 12
  createdAt    DateTime
  updatedAt    DateTime
  ├── photos   Photo[]
  ├── albums   Album[]
  └── persons  Person[]

Photo
  id             String   @id        ← UUID hex, no dashes
  filename       String   @unique    ← "<id>.<ext>"
  originalName   String              ← original upload filename
  mimeType       String              ← "image/jpeg" etc.
  sizeBytes      Int
  takenAt        DateTime?           ← EXIF DateTimeOriginal
  latitude       Float?              ← EXIF GPS
  longitude      Float?              ← EXIF GPS
  cameraMake     String?
  cameraModel    String?
  thumbnailName  String?             ← "<id>.webp"
  facesProcessed Boolean @default(false)
  favorite       Boolean @default(false)   ← starred by user
  archived       Boolean @default(false)   ← hidden from main timeline
  deletedAt      DateTime?                 ← null = not deleted; set = in trash
  userId         String              ← FK → User.id (CASCADE)
  createdAt      DateTime
  updatedAt      DateTime
  ├── faces       Face[]
  └── albumPhotos AlbumPhoto[]
  @@index([takenAt])
  @@index([latitude, longitude])
  @@index([userId])

Face
  id        String   @id
  boxTop    Float                    ← pixel coordinates from face_recognition
  boxRight  Float
  boxBottom Float
  boxLeft   Float
  encoding  String                   ← JSON: "[f1, f2, ..., f128]" (128-d dlib vector)
  photoId   String                   ← FK → Photo.id (CASCADE)
  personId  String?                  ← FK → Person.id (nullable until clustered)
  createdAt DateTime
  @@index([photoId])
  @@index([personId])

Person
  id            String   @id
  name          String?              ← user-assigned, null = "Person N"
  coverFaceName String?              ← filename in uploads/thumbnails/faces/
  userId        String               ← FK → User.id (CASCADE)
  createdAt     DateTime
  updatedAt     DateTime
  └── faces     Face[]
  @@index([userId])

Album
  id          String   @id
  name        String
  description String?
  userId      String               ← FK → User.id (CASCADE)
  createdAt   DateTime
  updatedAt   DateTime
  └── albumPhotos AlbumPhoto[]
  @@index([userId])

AlbumPhoto                         ← many-to-many join table
  albumId String                   ← FK → Album.id (CASCADE)
  photoId String                   ← FK → Photo.id (CASCADE)
  addedAt DateTime @default(now())
  @@id([albumId, photoId])
  @@index([albumId])
```

---

## 2. API Contracts

### Authentication

| Method | Path | Auth | Body | Response |
|--------|------|------|------|----------|
| POST | `/api/auth/signup` | — | `{ email, password, name? }` | `201 { id, email, name }` or `409 { error }` |
| POST | `/api/auth/signin` | — | NextAuth credentials form | sets JWT cookie |
| GET/POST | `/api/auth/[...nextauth]` | — | NextAuth internals | — |

### Photos

| Method | Path | Auth | Query / Body | Response |
|--------|------|------|------|----------|
| GET | `/api/photos` | ✓ | `?page=1&limit=50` | `{ photos[], pagination }` — excludes archived and trashed |
| POST | `/api/photos` | ✓ | `multipart/form-data files[]` | `201 { results[] }` |
| GET | `/api/photos/:id` | ✓ | — | `Photo + faces + albumPhotos` |
| PATCH | `/api/photos/:id` | ✓ | `{ favorite?, archived?, restore? }` | `Photo` |
| DELETE | `/api/photos/:id` | ✓ | `?permanent=true` | soft-delete (sets `deletedAt`) or permanent delete |

**PATCH body semantics:**
- `{ favorite: true/false }` — toggle favorite
- `{ archived: true/false }` — archive or unarchive
- `{ restore: true }` — clear `deletedAt` and set `archived = false` (restore from trash)

**DELETE semantics:**
- Without `?permanent=true`: sets `deletedAt = now()` (move to trash)
- With `?permanent=true`: deletes file from disk and removes DB record
- If photo already has `deletedAt` set (already in trash): always permanent

### Filtered Photo Views

| Method | Path | Auth | Query | Response |
|--------|------|------|-------|----------|
| GET | `/api/favorites` | ✓ | `?page&limit` | `{ photos[], pagination }` — `favorite=true, archived=false, deletedAt=null` |
| GET | `/api/recently-added` | ✓ | `?page&limit` | `{ photos[], pagination }` — ordered by `createdAt desc` |
| GET | `/api/archive` | ✓ | `?page&limit` | `{ photos[], pagination }` — `archived=true, deletedAt=null` |
| GET | `/api/trash` | ✓ | `?page&limit` | `{ photos[], pagination }` — `deletedAt NOT NULL` |
| DELETE | `/api/trash` | ✓ | — | Empty trash: permanently delete all trashed photos + files |

### Albums

| Method | Path | Auth | Body | Response |
|--------|------|------|------|----------|
| GET | `/api/albums` | ✓ | — | `{ albums[] }` with `photoCount`, `coverPhoto` |
| POST | `/api/albums` | ✓ | `{ name, description? }` | `201 Album` |
| GET | `/api/albums/:id` | ✓ | `?page&limit` | `Album + photos[] + pagination` |
| PATCH | `/api/albums/:id` | ✓ | `{ name?, description? }` | `Album` |
| DELETE | `/api/albums/:id` | ✓ | — | `{ success: true }` |
| POST | `/api/albums/:id/photos` | ✓ | `{ photoIds[] }` | `{ success: true }` |
| DELETE | `/api/albums/:id/photos` | ✓ | `{ photoIds[] }` | `{ success: true }` |

### Persons

| Method | Path | Auth | Body | Response |
|--------|------|------|------|----------|
| GET | `/api/persons` | ✓ | — | `{ persons[] }` with `faceCount`, `coverFaceName` |
| GET | `/api/persons/:id` | ✓ | — | `Person + photos[]` |
| PATCH | `/api/persons/:id` | ✓ | `{ name }` | `Person` |
| POST | `/api/persons/:id/merge` | ✓ | `{ sourcePersonId }` | `Person` (target, updated) |

### Places

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/places` | ✓ | `{ places: PlaceGroup[] }` — GPS-clustered groups with reverse-geocoded names |
| GET | `/api/places/:key` | ✓ | `{ photos[], pagination }` — paginated photos within ±0.05° of cluster center |

**PlaceGroup shape:**
```typescript
{
  key: string;          // "${Math.round(lat*10)}_${Math.round(lng*10)}"
  name: string;         // reverse-geocoded city/town name
  lat: number;          // cluster center latitude
  lng: number;          // cluster center longitude
  photoCount: number;
  coverPhoto: { id, filename, thumbnailName }
}
```

### Map

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/map` | ✓ | `{ photos[] }` with `id, thumbnailName, latitude, longitude, takenAt` |

### Storage

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/storage` | ✓ | `{ totalBytes, photoCount }` — sum of sizeBytes for user's non-trashed photos |

### File Serving

| Method | Path | Auth | Response |
|--------|------|------|----------|
| GET | `/api/uploads/:filename` | — | Binary file stream, `Cache-Control: immutable` |

> File serving is unauthenticated because filenames are unguessable UUID hex strings. This enables `<img>` tags to load without token headers.

---

## 3. Authentication — Detailed Flow

### Sign-up sequence
```
Client                          Server                     DB
  │                               │                         │
  │─ POST /api/auth/signup ───────▶│                         │
  │  { email, password, name }    │── findUnique(email) ────▶│
  │                               │◀─ null (not exists) ────│
  │                               │── bcrypt.hash(pw, 12)   │
  │                               │── user.create() ────────▶│
  │◀─ 201 { id, email } ─────────│◀─ User ─────────────────│
  │                               │                         │
  │─ POST /api/auth/signin ───────▶│  (NextAuth)             │
  │  { email, password }          │── findUnique(email) ────▶│
  │                               │── bcrypt.compare()      │
  │◀─ 200 + Set-Cookie: jwt ─────│                         │
```

### Request auth flow (Middleware)
```
Every request (except /auth/* and /api/auth/*)
  │
  ├── Next.js Middleware reads JWT cookie
  ├── Valid  → decode userId, pass to route handler
  └── Invalid/missing → redirect to /auth/login (pages) or 401 (API routes)

Route handlers additionally call:
  const session = await getServerSession(authOptions)
  userId = session.user.id
  → all DB queries scoped with WHERE userId = ?
```

---

## 4. Face Recognition Pipeline — Detailed

```
POST /api/photos (upload)
│
├── 1. Save original:  uploads/originals/<id>.<ext>
├── 2. Extract EXIF:   exifr.parse(buffer)  → takenAt, lat, lng, camera
├── 3. Thumbnail:      sharp(buffer).resize(400,400).webp() → uploads/thumbnails/<id>.webp
├── 4. DB insert:      Photo { id, filename, userId, favorite: false, archived: false, deletedAt: null, ... }
├── 5. Return 201      ← browser gets response here
│
└── [Background async: processFacesAsync(photoId, buffer, userId)]
    │
    ├── 6. Health check:  GET http://localhost:8000/health
    │   └── if unavailable → skip face processing
    │
    ├── 7. Face detect:   POST http://localhost:8000/detect
    │   │   body: multipart image file
    │   │   response: { faces: [{ box: {top,right,bottom,left}, encoding: [128 floats] }] }
    │   └── Insert Face records to DB (photoId, box coords, JSON encoding)
    │
    ├── 8. Mark photo:    Photo.facesProcessed = true
    │
    └── 9. Cluster:       runFaceClustering(userId)
        │
        ├── Load all Face records where photo.userId = userId
        ├── POST http://localhost:8000/cluster
        │   body: { faces: [{ face_id, encoding[] }], tolerance: 0.6 }
        │   response: { clusters: [{ face_id, cluster_id }] }
        │
        ├── Group face_ids by cluster_id
        ├── For each cluster:
        │   ├── findFirst existing Person with a face already in cluster (same userId)
        │   ├── OR create new Person { userId }
        │   ├── updateMany faces → personId
        │   └── If Person has no cover yet:
        │       └── sharp(originalPath).extract(faceBox ± 40% padding).resize(200,200)
        │           → uploads/thumbnails/faces/face_<id>.webp
        │           → Person.coverFaceName = "face_<id>.webp"
        └── Done
```

### Face clustering algorithm (scipy)
```python
# face_service/clustering.py
encodings = np.array([f["encoding"] for f in faces])   # shape: (N, 128)
labels = fclusterdata(
    encodings,
    t=0.6,               # Euclidean distance threshold
    criterion="distance",
    metric="euclidean",
    method="average",    # UPGMA linkage
)
# labels are 1-indexed integers → cluster_id = label - 1
```

---

## 5. Places — Reverse Geocoding

```
src/lib/geocode.ts

Module-level cache: Map<"lat,lng" → name>
Rate limiter: lastRequestAt timestamp, enforces 1.1s gap between Nominatim calls

reverseGeocode(lat, lng):
  1. Cache key = lat.toFixed(4) + "," + lng.toFixed(4)
  2. If cached → return immediately
  3. Sleep if < 1.1s since last request
  4. GET https://nominatim.openstreetmap.org/reverse?format=json&lat=&lon=&zoom=10
  5. Pick: city ?? town ?? village ?? county ?? state ?? country ?? "Unknown location"
  6. Format: "City, State" if both present, else just the place name
  7. Store in cache → return

Clustering in /api/places:
  key = `${Math.round(lat * 10)}_${Math.round(lng * 10)}`
  → 0.1° resolution ≈ 11 km at equator
  → Negative coordinates work correctly (Math.round handles negatives)
  → Cover photo = most recent photo in cluster (already sorted desc)
```

---

## 6. Component Hierarchy

```
app/layout.tsx                        ← AuthProvider (SessionProvider) + Sidebar
├── Sidebar                           ← sections: Primary / Library / Map / Utilities
│   ├── PRIMARY_NAV: Photos, Favorites, Recently Added
│   ├── LIBRARY_NAV: Albums, People & pets, Places
│   ├── MAP_NAV: Map
│   ├── UTILITY_NAV: Archive, Trash
│   ├── StorageWidget                 ← totalBytes + photoCount from /api/storage
│   └── UserMenu                      ← avatar, name, email, sign out
│
├── app/photos/page.tsx
│   └── PhotoTimeline                 ← fetches /api/photos, groups by month
│       ├── UploadZone                ← drag-drop, batch upload, progress
│       ├── SelectionBar              ← archive, add to album, download, trash (bulk)
│       ├── PhotoGrid (grouped)       ← CSS grid
│       │   └── PhotoCard             ← thumbnail + hover overlay + checkbox
│       ├── PhotoLightbox             ← full-screen viewer, keyboard nav, EXIF panel
│       │   ├── FavoriteToggle        ← star button, PATCH { favorite }
│       │   └── ExtraActions          ← configurable action buttons
│       └── AddToAlbumModal           ← pick/create album for one or many photos
│
├── FilteredPhotoGrid (shared)        ← used by: favorites, recently-added, archive, trash, places/[key]
│   ├── Header: title + optional backHref + optional headerAction button
│   ├── SelectionBar (when items selected): custom bulkActions + optional standard (album/download)
│   ├── PhotoCard grid (paginated)
│   └── PhotoLightbox (configurable lightboxActions, hideLightboxDelete, hideLightboxAlbum)
│
├── app/favorites/page.tsx            → FilteredPhotoGrid /api/favorites
├── app/recently-added/page.tsx       → FilteredPhotoGrid /api/recently-added
├── app/archive/page.tsx              → FilteredPhotoGrid /api/archive
├── app/trash/page.tsx                → FilteredPhotoGrid /api/trash
│
├── app/albums/page.tsx               ← albums grid + create form
│   └── AlbumCard                     ← cover photo + name + delete
├── app/albums/[id]/page.tsx
│   └── AlbumDetail                   ← header + photo grid of album photos
│
├── app/places/page.tsx               ← place cards grid (cover + name + count)
└── app/places/[key]/page.tsx         → FilteredPhotoGrid /api/places/[key] + backHref
│
├── app/map/page.tsx
│   └── MapView (dynamic, ssr:false)
│       └── react-leaflet MapContainer
│           ├── TileLayer (ESRI satellite)
│           ├── TileLayer (ESRI labels overlay)
│           └── Marker[] + Popup (thumbnail + date)
│
├── app/persons/page.tsx              ← persons grid
│   └── PersonCard                    ← face circle + name + count
└── app/persons/[id]/page.tsx
    └── PersonDetail                  ← face avatar + PhotoGrid + rename + merge modal
```

---

## 7. Key Library Functions

| Function | File | Purpose |
|----------|------|---------|
| `extractExif(buffer)` | `src/lib/exif.ts` | Parse DateTimeOriginal, GPS lat/lng, camera make/model |
| `generateThumbnail(buffer, name)` | `src/lib/thumbnail.ts` | Sharp resize 400×400 cover fit, WebP 80%, auto-rotate |
| `generateFaceCrop(path, name, box)` | `src/lib/thumbnail.ts` | Sharp extract face + 40% padding, resize 200×200, WebP |
| `saveOriginal(buffer, filename)` | `src/lib/storage.ts` | Write buffer to `uploads/originals/<filename>` |
| `isFaceServiceAvailable()` | `src/lib/face-client.ts` | GET /health with 2s timeout, returns boolean |
| `detectFaces(buffer)` | `src/lib/face-client.ts` | POST image to /detect, returns `DetectedFace[]` |
| `clusterFaces(faces)` | `src/lib/face-client.ts` | POST encodings to /cluster, returns `ClusterResult[]` |
| `runFaceClustering(userId)` | `src/lib/clustering.ts` | Load all user's faces → cluster → create/update Persons |
| `reverseGeocode(lat, lng)` | `src/lib/geocode.ts` | Nominatim reverse geocode with in-memory cache + 1 req/sec rate limit |
| `authOptions` | `src/lib/auth.ts` | NextAuth config: credentials provider, JWT callbacks, login page |

---

## 8. Environment Variables

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | `file:./dev.db` | ✓ | Prisma SQLite connection (relative to `prisma/`) |
| `UPLOAD_DIR` | `./uploads` | ✓ | Root directory for photo files |
| `FACE_SERVICE_URL` | `http://localhost:8000` | — | Python face service base URL |
| `NEXTAUTH_SECRET` | — | ✓ | 32-byte random secret for JWT signing |
| `NEXTAUTH_URL` | `http://localhost:3000` | ✓ | App base URL (used by NextAuth for callbacks) |

---

## 9. File Naming Conventions

| Type | Pattern | Example |
|------|---------|---------|
| Photo original | `<uuidhex>.<ext>` | `a3f8b2c1...jpg` |
| Photo thumbnail | `<uuidhex>.webp` | `a3f8b2c1...webp` |
| Face crop | `face_<faceId>.webp` | `face_b91c3d...webp` |

UUIDs are generated with `crypto.randomUUID().replace(/-/g, '')` — 32 hex chars, unguessable, safe as filesystem names.

---

## 10. Photo Soft-Delete State Machine

```
                    PATCH { archived: true }
         ┌─────────────────────────────────────────┐
         │                                          ▼
  [Normal]  ──── DELETE ────▶  [Trash]  ──── DELETE?permanent=true ────▶  [Gone]
    │                          (deletedAt set)                              (file+DB deleted)
    │         PATCH { restore }      │
    └──────────────────────────── ◀──┘

  [Archived]  ──── DELETE ────▶  [Trash]
  (archived=true)

  Empty trash:  DELETE /api/trash  →  all Trash photos → Gone
```
