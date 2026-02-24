'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import Image from 'next/image';
import { MapPhoto } from '@/types';
import Spinner from '@/components/ui/Spinner';
import EmptyState from '@/components/ui/EmptyState';

// Fix Leaflet default icon URLs
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function MapView() {
  const [photos, setPhotos] = useState<MapPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/map')
      .then((r) => r.json())
      .then((d: { photos: MapPhoto[] }) => setPhotos(d.photos))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner size="lg" />
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <EmptyState
        title="No geotagged photos"
        description="Upload photos with GPS data to see them on the map"
      />
    );
  }

  const center: [number, number] = [photos[0].latitude, photos[0].longitude];

  return (
    <MapContainer
      center={center}
      zoom={4}
      className="w-full h-full"
      style={{ background: '#1a1a2e' }}
    >
      {/* Satellite imagery base layer */}
      <TileLayer
        attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      />
      {/* Labels overlay: roads, place names, borders */}
      <TileLayer
        url="https://services.arcgisonline.com/arcgis/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        opacity={0.8}
        attribution=""
      />
      {photos.map((photo) => (
        <Marker key={photo.id} position={[photo.latitude, photo.longitude]}>
          <Popup>
            <div className="text-center">
              {photo.thumbnailName && (
                <div className="relative w-40 h-40 mb-2">
                  <Image
                    src={`/api/uploads/${photo.thumbnailName}`}
                    alt="Photo"
                    fill
                    className="object-cover rounded"
                    unoptimized
                  />
                </div>
              )}
              {photo.takenAt && (
                <p className="text-xs text-gray-600">
                  {new Date(photo.takenAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
