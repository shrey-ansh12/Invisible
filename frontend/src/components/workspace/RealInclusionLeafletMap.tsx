"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type LType from "leaflet";
import {
  CommunityResponse,
  ConnectionGapItem,
  MyMembershipResponse,
} from "@/lib/types";

interface RealInclusionLeafletMapProps {
  isLight: boolean;
  gaps: ConnectionGapItem[];
  communities: CommunityResponse[];
  memberships: MyMembershipResponse[];
  layerFilter: "all" | "gaps" | "joined";
  onToggleJoin: (communityId: number, joined: boolean) => void;
}

const KNOWN_CITIES: Record<string, [number, number]> = {
  munich: [48.1351, 11.582],
  münchen: [48.1351, 11.582],
  berlin: [52.52, 13.405],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  toronto: [43.6532, -79.3832],
  london: [51.5072, -0.1276],
  delhi: [28.6139, 77.209],
  mumbai: [19.076, 72.8777],
  tokyo: [35.6762, 139.6503],
  paris: [48.8566, 2.3522],
  singapore: [1.3521, 103.8198],
  "new york": [40.7128, -74.006],
  frankfurt: [50.1109, 8.6821],
  zurich: [47.3769, 8.5417],
};

const geocodeCache = new Map<string, [number, number]>();

async function resolveCityCoords(
  cityName: string
): Promise<[number, number] | null> {
  const key = cityName.trim().toLowerCase();
  if (!key) return null;
  if (KNOWN_CITIES[key]) return KNOWN_CITIES[key];
  if (geocodeCache.has(key)) return geocodeCache.get(key) || null;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        cityName
      )}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (data[0]) {
      const coords: [number, number] = [
        parseFloat(data[0].lat),
        parseFloat(data[0].lon),
      ];
      geocodeCache.set(key, coords);
      return coords;
    }
  } catch {
    return null;
  }
  return null;
}

function jitterCoords(
  base: [number, number],
  seed: number,
  spread = 0.028
): [number, number] {
  const angle = (seed * 137.5 * Math.PI) / 180;
  const dist = spread * (0.45 + ((seed % 4) * 0.2));
  return [base[0] + Math.sin(angle) * dist, base[1] + Math.cos(angle) * dist];
}

export default function RealInclusionLeafletMap({
  isLight,
  gaps,
  communities,
  memberships,
  layerFilter,
  onToggleJoin,
}: RealInclusionLeafletMapProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LType.Map | null>(null);
  const tileLayerRef = useRef<LType.TileLayer | null>(null);
  const overlayLayerRef = useRef<LType.LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const onToggleJoinRef = useRef(onToggleJoin);
  useEffect(() => {
    onToggleJoinRef.current = onToggleJoin;
  }, [onToggleJoin]);

  // Initialize Leaflet map once
  useEffect(() => {
    let active = true;
    const el = mapElRef.current;
    if (!el) return;

    (async () => {
      const L = (await import("leaflet")).default;
      if (!active || !mapElRef.current) return;

      const map = L.map(mapElRef.current, {
        center: [38.0, 22.0],
        zoom: 2,
        minZoom: 2,
        worldCopyJump: true,
        zoomControl: true,
      });

      const tileUrl = isLight
        ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

      const tiles = L.tileLayer(tileUrl, {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 18,
      }).addTo(map);

      const overlays = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      tileLayerRef.current = tiles;
      overlayLayerRef.current = overlays;
      setMapReady(true);
    })();

    return () => {
      active = false;
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      overlayLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap map tiles cleanly on light/dark toggle
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstanceRef.current;
      if (!map) return;

      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }
      const tileUrl = isLight
        ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
      tileLayerRef.current = L.tileLayer(tileUrl, {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 18,
      }).addTo(map);
    })();
  }, [isLight, mapReady]);

  // Render K-Anonymous Gap Circles + Communities Joined Markers
  useEffect(() => {
    if (!mapReady || !overlayLayerRef.current || !mapInstanceRef.current) return;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      const group = overlayLayerRef.current;
      const map = mapInstanceRef.current;
      if (!group || !map || cancelled) return;

      group.clearLayers();
      const joinedIds = new Set(memberships.map((m) => m.community_id));
      const bounds: [number, number][] = [];

      // 1. K-Anonymous City Inclusion Gap Pulses
      if (layerFilter === "all" || layerFilter === "gaps") {
        for (let idx = 0; idx < gaps.length; idx++) {
          const gap = gaps[idx];
          const base = await resolveCityCoords(gap.city);
          if (!base || cancelled) continue;
          const pos = jitterCoords(base, idx + 1, 0.035);
          bounds.push(pos);

          const color = gap.unmet_gap
            ? gap.demand_level === "very_high"
              ? "#f43f5e"
              : "#f59e0b"
            : "#14b8a6";
          const radius =
            gap.demand_level === "very_high"
              ? 18
              : gap.demand_level === "high"
              ? 14
              : 10;

          const circle = L.circleMarker(pos, {
            radius,
            color,
            weight: 2,
            fillColor: color,
            fillOpacity: 0.28,
          });

          circle.bindPopup(
            `<div style="min-width:190px;padding:4px;">
              <div style="font-size:11px;font-weight:600;color:${color};text-transform:uppercase;">K anonymous gap · ${gap.city}</div>
              <div style="font-size:14px;font-weight:600;margin-top:4px;">${gap.category}</div>
              <div style="font-size:12px;opacity:0.85;margin-top:4px;">Demand: <strong>${gap.demand_band}</strong></div>
              <div style="font-size:12px;opacity:0.85;">Active groups: <strong>${gap.active_communities_available}</strong></div>
            </div>`
          );
          circle.addTo(group);
        }
      }

      // 2. Communities Joined & Active Communities Pins
      if (layerFilter === "all" || layerFilter === "joined") {
        for (let idx = 0; idx < communities.length; idx++) {
          const comm = communities[idx];
          const isJoined = joinedIds.has(comm.id);
          if (layerFilter === "joined" && !isJoined) continue;
          if (!comm.city) continue;

          const base = await resolveCityCoords(comm.city);
          if (!base || cancelled) continue;
          const pos = jitterCoords(base, idx + 12, 0.025);
          bounds.push(pos);

          const pinColor = isJoined ? "#22c55e" : "#14b8a6";
          const marker = L.circleMarker(pos, {
            radius: isJoined ? 9 : 7,
            color: "#ffffff",
            weight: isJoined ? 2.5 : 1.5,
            fillColor: pinColor,
            fillOpacity: 0.95,
          });

          const popupEl = document.createElement("div");
          popupEl.style.minWidth = "210px";
          popupEl.style.padding = "4px";
          popupEl.innerHTML = `
            <div style="font-size:11px;font-weight:600;color:${pinColor};">
              ${isJoined ? "Joined community" : "Active community"} · ${comm.city}
            </div>
            <div style="font-size:14px;font-weight:600;margin-top:4px;">${comm.name}</div>
            <div style="font-size:12px;opacity:0.8;margin-top:4px;">${comm.category || "Community circle"}</div>
          `;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = isJoined ? "Leave community" : "Join community";
          btn.style.marginTop = "10px";
          btn.style.padding = "6px 10px";
          btn.style.borderRadius = "8px";
          btn.style.border = "none";
          btn.style.cursor = "pointer";
          btn.style.fontSize = "12px";
          btn.style.fontWeight = "600";
          btn.style.background = isJoined ? "#313131" : "#14b8a6";
          btn.style.color = isJoined ? "#ffffff" : "#000000";
          btn.onclick = () => {
            onToggleJoinRef.current(comm.id, isJoined);
            marker.closePopup();
          };
          popupEl.appendChild(btn);

          marker.bindPopup(popupEl);
          marker.addTo(group);
        }
      }

      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 6 });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mapReady, gaps, communities, memberships, layerFilter]);

  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)]">
      <div ref={mapElRef} className="h-full w-full" />
    </div>
  );
}
