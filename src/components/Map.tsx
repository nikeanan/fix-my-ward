'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useRouter } from 'next/navigation';

// Fix Leaflet marker icon issue in Next.js/Webpack environment
const getMarkerIcon = (color: string) => {
  return L.divIcon({
    html: `<div style="background-color: ${color}; width: 14px; height: 14px; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
    className: 'custom-pin-icon',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

interface Report {
  id?: number;
  title: string;
  description: string;
  category: string;
  status: string;
  latitude: number;
  longitude: number;
  photo?: string;
  applicant_name: string;
}

interface MapProps {
  reports: Report[];
  onLocationSelect?: (lat: number, lng: number) => void;
  selectedLocation?: { lat: number; lng: number } | null;
  interactive?: boolean;
}

function MapBehavior({ onLocationSelect }: { onLocationSelect?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function Map({ reports, onLocationSelect, selectedLocation, interactive = true }: MapProps) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-full w-full bg-gray-900 animate-pulse rounded-xl" />;

  // Default coordinate (e.g. Bangalore center, or general starting location)
  const defaultPosition: [number, number] = [12.9716, 77.5946];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return '#10b981'; // Green
      case 'in-progress': return '#f59e0b'; // Amber
      default: return '#ef4444'; // Red
    }
  };

  return (
    <MapContainer
      center={selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : defaultPosition}
      zoom={12}
      style={{ height: '100%', width: '100%', minHeight: '300px' }}
      className="z-10"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {interactive && onLocationSelect && (
        <MapBehavior onLocationSelect={onLocationSelect} />
      )}

      {selectedLocation && (
        <Marker
          position={[selectedLocation.lat, selectedLocation.lng]}
          icon={getMarkerIcon('#8b5cf6')}
        >
          <Popup>
            <div className="font-semibold text-xs">Reporting Location Pin</div>
          </Popup>
        </Marker>
      )}

      {reports.map((report) => (
        <Marker
          key={report.id || `${report.latitude}-${report.longitude}`}
          position={[report.latitude, report.longitude]}
          icon={getMarkerIcon(getStatusColor(report.status))}
        >
          <Popup>
            <div className="p-1 max-w-[200px] text-gray-800">
              <div className="font-bold text-sm text-black mb-1">{report.title}</div>
              <div className="text-xs text-gray-600 mb-1.5 line-clamp-2">{report.description}</div>
              <div className="flex items-center gap-1.5 mb-2.5">
                <span className="text-[9px] uppercase font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                  {report.category}
                </span>
                <span 
                  className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: `${getStatusColor(report.status)}15`, color: getStatusColor(report.status) }}
                >
                  {report.status}
                </span>
              </div>
              <button
                onClick={() => router.push(`/rti?issueId=${report.id}`)}
                className="w-full py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer text-center block"
              >
                Escalate to RTI
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
