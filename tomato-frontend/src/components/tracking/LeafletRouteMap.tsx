'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Coordinates } from '@/types';

export interface MapMarkerConfig {
  id: string;
  position: Coordinates;
  label: string;
  color: 'tomato' | 'emerald' | 'blue' | 'gray';
  popupText?: string;
}

interface LeafletRouteMapProps {
  center: Coordinates;
  zoom?: number;
  markers: MapMarkerConfig[];
  polyline?: Coordinates[];
  heightClass?: string;
}

const PIN_STYLES: Record<MapMarkerConfig['color'], { bg: string; ring: string }> = {
  tomato: { bg: '#E53935', ring: '#FEECEB' },
  emerald: { bg: '#059669', ring: '#D1FAE5' },
  blue: { bg: '#2563EB', ring: '#DBEAFE' },
  gray: { bg: '#4B5563', ring: '#F3F4F6' },
};

function createPinIcon(marker: MapMarkerConfig) {
  const style = PIN_STYLES[marker.color];
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${style.bg};color:#fff;font-weight:800;font-size:11px;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.22);">${marker.label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export default function LeafletRouteMap({
  center,
  zoom = 13,
  markers,
  polyline,
  heightClass = 'h-80',
}: LeafletRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const hasFittedRef = useRef(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      hasFittedRef.current = false;
    };
  }, [center.lat, center.lng, zoom]);

  // Sync markers and route polyline
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (polyline && polyline.length > 1) {
      L.polyline(
        polyline.map((pt) => [pt.lat, pt.lng] as [number, number]),
        {
          color: '#E53935',
          weight: 4,
          opacity: 0.85,
          dashArray: '8, 8',
        }
      ).addTo(layerGroup);
    }

    const latLngs: [number, number][] = [];
    for (const marker of markers) {
      const m = L.marker([marker.position.lat, marker.position.lng], {
        icon: createPinIcon(marker),
      });
      if (marker.popupText) {
        m.bindPopup(marker.popupText);
      }
      m.addTo(layerGroup);
      latLngs.push([marker.position.lat, marker.position.lng]);
    }

    if (!hasFittedRef.current && latLngs.length >= 2) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [48, 48] });
      hasFittedRef.current = true;
    }
  }, [markers, polyline]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 ${heightClass}`}
    />
  );
}
