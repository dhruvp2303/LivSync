import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ShieldCheck } from 'lucide-react';
import type { CandidateCard } from '@/types';
import { resolveApproximateCoords } from '@/utils/geocode';

interface Props {
  candidates: CandidateCard[];
  selectedId: string | null;
  onSelectPin: (id: string) => void;
}

export function RealMapView({ candidates, selectedId, onSelectPin }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const first = candidates[0];
    const center = first
      ? resolveApproximateCoords(
          first.profile.id,
          first.profile.city,
          first.profile.roomInfo?.locality,
          first.profile.roomInfo?.approxLat,
          first.profile.roomInfo?.approxLng
        )
      : { lat: 23.0225, lng: 72.5714 };

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers and neighborhood privacy circles whenever filtered candidates or selection changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (candidates.length === 0) return;

    const bounds: [number, number][] = [];

    candidates.slice(0, 20).forEach((c) => {
      const coords = resolveApproximateCoords(
        c.profile.id,
        c.profile.city,
        c.profile.roomInfo?.locality,
        c.profile.roomInfo?.approxLat,
        c.profile.roomInfo?.approxLng
      );
      bounds.push([coords.lat, coords.lng]);
      const price = c.profile.roomInfo?.rentPerPerson ?? c.profile.budget;
      const isSelected = selectedId === c.profile.id;

      // Approximate privacy circle (~450m radius) so exact street addresses remain private
      if (isSelected) {
        L.circle([coords.lat, coords.lng], {
          radius: 450,
          color: '#1D7AFC',
          fillColor: '#1D7AFC',
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(group);
      }

      const icon = L.divIcon({
        className: 'livsync-map-pin-wrapper',
        html: `<div style="
          display:inline-flex;
          align-items:center;
          justify-content:center;
          min-width:68px;
          height:28px;
          background:${isSelected ? '#1D7AFC' : '#FFFFFF'};
          color:${isSelected ? '#FFFFFF' : '#0F172A'};
          border:2px solid ${isSelected ? '#FFFFFF' : '#CBD5E1'};
          border-radius:9999px;
          padding:0 10px;
          font-weight:800;
          font-size:11px;
          line-height:1;
          white-space:nowrap;
          box-shadow:0 4px 12px rgba(15,23,42,0.18);
          cursor:pointer;
        ">₹${price.toLocaleString()}</div>`,
        iconSize: [78, 28],
        iconAnchor: [39, 14],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon });
      marker.on('click', () => {
        onSelectPin(c.profile.id);
        map.panTo([coords.lat, coords.lng], { animate: true });
      });
      marker.addTo(group);
    });

    if (!selectedId && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
    }
  }, [candidates, selectedId, onSelectPin]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="absolute top-3 right-3 z-[400] px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-xs text-[10px] font-semibold text-slate-600 flex items-center gap-1 pointer-events-none">
        <ShieldCheck className="w-3 h-3 text-blue-600 shrink-0" />
        <span className="hidden sm:inline">Approximate area shown for privacy</span>
        <span className="sm:hidden">Approx. area</span>
      </div>
    </div>
  );
}
