"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type LType from "leaflet";
import { jitterCoords, resolveCityCoords } from "@/lib/city-coords";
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

function getTileConfig(isLight: boolean): { url: string; attribution: string } {
  const provider = (
    process.env.NEXT_PUBLIC_MAP_PROVIDER || "carto"
  ).toLowerCase();
  const apiKey = (process.env.NEXT_PUBLIC_LEAFLET_API_KEY || "").trim();
  const customUrl = (process.env.NEXT_PUBLIC_LEAFLET_TILE_URL || "").trim();

  if (customUrl && apiKey) {
    return {
      url: customUrl.replace("{apiKey}", encodeURIComponent(apiKey)),
      attribution: "&copy; OpenStreetMap contributors",
    };
  }

  if (apiKey) {
    if (provider === "maptiler") {
      const style = isLight ? "streets-v2-light" : "streets-v2-dark";
      return {
        url: `https://api.maptiler.com/maps/${style}/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(
          apiKey
        )}`,
        attribution: "&copy; MapTiler &copy; OpenStreetMap contributors",
      };
    }
    if (provider === "geoapify") {
      const style = isLight ? "positron" : "dark-matter";
      return {
        url: `https://maps.geoapify.com/v1/tile/${style}/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(
          apiKey
        )}`,
        attribution: "&copy; Geoapify &copy; OpenStreetMap contributors",
      };
    }
    if (provider === "stadia") {
      const style = isLight ? "alidade_smooth" : "alidade_smooth_dark";
      return {
        url: `https://tiles.stadiamaps.com/tiles/${style}/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(
          apiKey
        )}`,
        attribution: "&copy; Stadia Maps &copy; OpenStreetMap contributors",
      };
    }
    if (provider === "mapbox") {
      const style = isLight ? "light-v11" : "dark-v11";
      return {
        url: `https://api.mapbox.com/styles/v1/mapbox/${style}/tiles/{z}/{x}/{y}?access_token=${encodeURIComponent(
          apiKey
        )}`,
        attribution: "&copy; Mapbox &copy; OpenStreetMap contributors",
      };
    }
  }

  return {
    url: isLight
      ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  };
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

      const tileConfig = getTileConfig(isLight);

      const tiles = L.tileLayer(tileConfig.url, {
        attribution: tileConfig.attribution,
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

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstanceRef.current;
      if (!map) return;

      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }
      const tileConfig = getTileConfig(isLight);
      tileLayerRef.current = L.tileLayer(tileConfig.url, {
        attribution: tileConfig.attribution,
        maxZoom: 18,
      }).addTo(map);
    })();
  }, [isLight, mapReady]);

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

      if (layerFilter === "all" || layerFilter === "gaps") {
        for (let idx = 0; idx < gaps.length; idx++) {
          const gap = gaps[idx];
          const base = await resolveCityCoords(gap.city);
          if (!base || cancelled) continue;
          const pos = jitterCoords(base, idx + 1, 0.035);
          bounds.push(pos);

          const color = gap.unmet_gap
            ? gap.demand_level === "very_high"
              ? "#e11d48"
              : "#e9c46a"
            : "#e07a5f";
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

          const pinColor = isJoined ? "#81b29a" : "#e07a5f";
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
