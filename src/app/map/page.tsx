import dynamic from 'next/dynamic';

const MapView = dynamic(() => import('@/components/map/MapView'), { ssr: false });

export default function MapPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Map</h1>
      </div>
      <div className="flex-1">
        <MapView />
      </div>
    </div>
  );
}
