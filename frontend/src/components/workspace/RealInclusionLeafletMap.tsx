"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type LType from "leaflet";
import { jitterCoords, resolveCityCoords } from "@/lib/city-coords";
import {
  BasemapStyle,
  CommunityResponse,
  ConnectionGapItem,
  MyMembershipResponse,
  ResourceResponse,
} from "@/lib/types";

interface RealInclusionLeafletMapProps {
  isLight: boolean;
  basemapStyle?: BasemapStyle;
  gaps: ConnectionGapItem[];
  communities: CommunityResponse[];
  externalListings?: ResourceResponse[];
  memberships: MyMembershipResponse[];
  layerFilter: "all" | "gaps" | "joined" | "external";
  focusCoords?: [number, number] | null;
  dropPinMode?: boolean;
  droppedPin?: [number, number] | null;
  onDropPin?: (coords: [number, number]) => void;
  recenterNonce?: number;
  joinLabel?: string;
  leaveLabel?: string;
  onToggleJoin: (communityId: number, joined: boolean) => void;
}

const ESRI_BASE = "https://server.arcgisonline.com/ArcGIS/rest/services";

function getTileLayerSpecs(
  basemapStyle: BasemapStyle | undefined,
  isLight: boolean
): Array<{ urls: string[]; attribution: string }> {
  const effective: BasemapStyle = basemapStyle || (isLight ? "light" : "dark");

  if (effective === "esri") {
    return [
      {
        urls: [`${ESRI_BASE}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`],
        attribution: "Tiles &copy; Esri ArcGIS World Street Map",
      },
    ];
  }
  if (effective === "light") {
    return [
      {
        urls: [
          `${ESRI_BASE}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
          `${ESRI_BASE}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
        ],
        attribution: "Tiles &copy; Esri Light Gray Base + Reference",
      },
    ];
  }
  if (effective === "dark") {
    return [
      {
        urls: [
          `${ESRI_BASE}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
          `${ESRI_BASE}/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
        ],
        attribution: "Tiles &copy; Esri Dark Gray Base + Reference",
      },
    ];
  }
  if (effective === "satellite") {
    return [
      {
        urls: [`${ESRI_BASE}/World_Imagery/MapServer/tile/{z}/{y}/{x}`],
        attribution: "Tiles &copy; Esri World Imagery",
      },
    ];
  }
  return [
    {
      urls: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "&copy; OpenStreetMap contributors",
    },
  ];
}

export default function RealInclusionLeafletMap({
  isLight,
  basemapStyle = "esri",
  gaps,
  communities,
  externalListings = [],
  memberships,
  layerFilter,
  focusCoords = null,
  dropPinMode = false,
  droppedPin = null,
  onDropPin,
  recenterNonce = 0,
  joinLabel = "Join community",
  leaveLabel = "Leave community",
  onToggleJoin,
}: RealInclusionLeafletMapProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LType.Map | null>(null);
  const tileGroupRef = useRef<LType.LayerGroup | null>(null);
  const overlayLayerRef = useRef<LType.LayerGroup | null>(null);
  const dropLayerRef = useRef<LType.LayerGroup | null>(null);
  const lastBoundsRef = useRef<LType.LatLngBoundsExpression | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<[number, number] | null>(
    null
  );

  const onToggleJoinRef = useRef(onToggleJoin);
  useEffect(() => {
    onToggleJoinRef.current = onToggleJoin;
  }, [onToggleJoin]);

  const onDropPinRef = useRef(onDropPin);
  useEffect(() => {
    onDropPinRef.current = onDropPin;
  }, [onDropPin]);

  const dropPinModeRef = useRef(dropPinMode);
  useEffect(() => {
    dropPinModeRef.current = dropPinMode;
  }, [dropPinMode]);

  useEffect(() => {
    let active = true;
    const el = mapElRef.current;
    if (!el) return;

    (async () => {
      const L = (await import("leaflet")).default;
      if (!active || !mapElRef.current) return;

      const map = L.map(mapElRef.current, {
        center: [48.144, 11.576],
        zoom: 4,
        minZoom: 2,
        worldCopyJump: true,
        zoomControl: true,
      });

      const tileGroup = L.layerGroup().addTo(map);
      const overlays = L.layerGroup().addTo(map);
      const dropGroup = L.layerGroup().addTo(map);

      map.on("mousemove", (ev: LType.LeafletMouseEvent) => {
        setCursorCoords([
          Number(ev.latlng.lat.toFixed(4)),
          Number(ev.latlng.lng.toFixed(4)),
        ]);
      });

      map.on("click", (ev: LType.LeafletMouseEvent) => {
        if (dropPinModeRef.current && onDropPinRef.current) {
          onDropPinRef.current([
            Number(ev.latlng.lat.toFixed(4)),
            Number(ev.latlng.lng.toFixed(4)),
          ]);
        }
      });

      mapInstanceRef.current = map;
      tileGroupRef.current = tileGroup;
      overlayLayerRef.current = overlays;
      dropLayerRef.current = dropGroup;
      setMapReady(true);
    })();

    return () => {
      active = false;
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
      tileGroupRef.current = null;
      overlayLayerRef.current = null;
      dropLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !tileGroupRef.current || !mapInstanceRef.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const tileGroup = tileGroupRef.current;
      if (!tileGroup) return;

      tileGroup.clearLayers();
      const specs = getTileLayerSpecs(basemapStyle, isLight);
      for (const spec of specs) {
        for (const u of spec.urls) {
          L.tileLayer(u, {
            attribution: spec.attribution,
            maxZoom: 18,
          }).addTo(tileGroup);
        }
      }
    })();
  }, [basemapStyle, isLight, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !focusCoords) return;
    mapInstanceRef.current.flyTo(focusCoords, 12, { duration: 0.75 });
  }, [focusCoords, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || recenterNonce === 0) return;
    if (lastBoundsRef.current) {
      mapInstanceRef.current.fitBounds(lastBoundsRef.current, {
        padding: [44, 44],
        maxZoom: 12,
      });
    } else {
      mapInstanceRef.current.flyTo([48.144, 11.576], 4, { duration: 0.6 });
    }
  }, [recenterNonce, mapReady]);

  useEffect(() => {
    if (!mapReady || !dropLayerRef.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const dropGroup = dropLayerRef.current;
      if (!dropGroup) return;
      dropGroup.clearLayers();
      if (!droppedPin) return;

      const pin = L.circleMarker(droppedPin, {
        radius: 10,
        color: "#ffffff",
        weight: 2.5,
        fillColor: isLight ? "#c45538" : "#e07a5f",
        fillOpacity: 0.95,
      });
      pin.bindPopup(
        `<div style="padding:4px;font-size:12px;"><strong>Custom Check-in Signal</strong><div>${droppedPin[0].toFixed(
          4
        )}, ${droppedPin[1].toFixed(4)}</div></div>`
      );
      pin.addTo(dropGroup);
    })();
  }, [droppedPin, mapReady]);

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
          const pos = jitterCoords(base, idx + 1, 0.032);
          bounds.push(pos);

          const color = gap.unmet_gap
            ? gap.demand_level === "very_high"
              ? "#e11d48"
              : isLight
              ? "#a67c20"
              : "#e9c46a"
            : isLight
            ? "#c45538"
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
              <div style="font-size:11px;font-weight:600;color:${color};text-transform:uppercase;">K-anonymous · ${gap.city}</div>
              <div style="font-size:14px;font-weight:600;margin-top:4px;">${gap.category}</div>
              <div style="font-size:12px;opacity:0.85;margin-top:4px;">Band: <strong>${gap.demand_band}</strong></div>
              <div style="font-size:12px;opacity:0.85;">Active: <strong>${gap.active_communities_available}</strong></div>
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
          const pos = jitterCoords(base, idx + 12, 0.024);
          bounds.push(pos);

          const pinColor = isJoined
            ? isLight
              ? "#2e6f56"
              : "#81b29a"
            : isLight
            ? "#c45538"
            : "#e07a5f";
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
              ${comm.city}
            </div>
            <div style="font-size:14px;font-weight:600;margin-top:4px;">${comm.name}</div>
            <div style="font-size:12px;opacity:0.8;margin-top:4px;">${comm.category || ""}</div>
          `;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = isJoined ? leaveLabel : joinLabel;
          btn.style.marginTop = "10px";
          btn.style.padding = "6px 10px";
          btn.style.borderRadius = "8px";
          btn.style.border = "none";
          btn.style.cursor = "pointer";
          btn.style.fontSize = "12px";
          btn.style.fontWeight = "600";
          btn.style.background = isJoined
            ? "#33302a"
            : isLight
            ? "#c45538"
            : "#e07a5f";
          btn.style.color = isJoined
            ? "#ffffff"
            : isLight
            ? "#ffffff"
            : "#000000";
          btn.onclick = () => {
            onToggleJoinRef.current(comm.id, isJoined);
            marker.closePopup();
          };
          popupEl.appendChild(btn);

          marker.bindPopup(popupEl);
          marker.addTo(group);
        }
      }

      if (layerFilter === "all" || layerFilter === "external") {
        for (let idx = 0; idx < externalListings.length; idx++) {
          const ext = externalListings[idx];
          const hasExactCoords =
            typeof ext.latitude === "number" &&
            typeof ext.longitude === "number";

          let pos: [number, number] | null = null;
          if (hasExactCoords) {
            pos = [ext.latitude as number, ext.longitude as number];
          } else if (ext.city) {
            const base = await resolveCityCoords(ext.city);
            if (base && !cancelled) {
              pos = jitterCoords(base, idx + 37, 0.018);
            }
          }
          if (!pos || cancelled) continue;

          bounds.push(pos);
          const extColor = isLight ? "#2563eb" : "#60a5fa";
          const marker = L.circleMarker(pos, {
            radius: 7.5,
            color: "#ffffff",
            weight: 2,
            fillColor: extColor,
            fillOpacity: 0.92,
          });

          const popupEl = document.createElement("div");
          popupEl.style.minWidth = "220px";
          popupEl.style.padding = "4px";

          const tagEl = document.createElement("div");
          tagEl.style.fontSize = "11px";
          tagEl.style.fontWeight = "600";
          tagEl.style.color = extColor;
          tagEl.textContent = `External Public Organization · ${
            ext.city || "Regional"
          }`;
          popupEl.appendChild(tagEl);

          const titleEl = document.createElement("div");
          titleEl.style.fontSize = "14px";
          titleEl.style.fontWeight = "600";
          titleEl.style.marginTop = "4px";
          titleEl.textContent = ext.name;
          popupEl.appendChild(titleEl);

          const metaEl = document.createElement("div");
          metaEl.style.fontSize = "11px";
          metaEl.style.opacity = "0.85";
          metaEl.style.marginTop = "3px";
          const statusLabel =
            ext.verification_status === "verified"
              ? "Verified"
              : ext.verification_status === "partial"
              ? "Partial"
              : "Needs verification";
          const verifiedStr = ext.verified_at
            ? ` · Verified ${ext.verified_at.slice(0, 10)}`
            : "";
          metaEl.textContent = `${statusLabel}${verifiedStr}`;
          popupEl.appendChild(metaEl);

          const locNote = document.createElement("div");
          locNote.style.fontSize = "11px";
          locNote.style.marginTop = "4px";
          locNote.style.color = hasExactCoords ? "#059669" : "#b45309";
          locNote.textContent = hasExactCoords
            ? ext.address || "Exact verified coordinates"
            : `Approximate city-level position${
                ext.address ? ` · ${ext.address}` : ""
              }`;
          popupEl.appendChild(locNote);

          const targetUrl = ext.website || ext.source_url;
          if (targetUrl) {
            const link = document.createElement("a");
            link.href = targetUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent =
              ext.organization_kind === "community_directory"
                ? "Visit Source →"
                : "Visit Official Website →";
            link.style.display = "inline-block";
            link.style.marginTop = "8px";
            link.style.padding = "5px 10px";
            link.style.borderRadius = "8px";
            link.style.fontSize = "12px";
            link.style.fontWeight = "600";
            link.style.textDecoration = "none";
            link.style.background = extColor;
            link.style.color = "#ffffff";
            popupEl.appendChild(link);
          }

          marker.bindPopup(popupEl);
          marker.addTo(group);
        }
      }

      if (bounds.length > 0 && !focusCoords) {
        lastBoundsRef.current = bounds;
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12 });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isLight,
    mapReady,
    gaps,
    communities,
    externalListings,
    memberships,
    layerFilter,
    focusCoords,
    joinLabel,
    leaveLabel,
  ]);

  return (
    <div
      className={`relative h-[500px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] ${
        dropPinMode ? "cursor-crosshair" : ""
      }`}
    >
      <div ref={mapElRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">
        {cursorCoords
          ? `${cursorCoords[0].toFixed(4)}° N, ${cursorCoords[1].toFixed(4)}° E`
          : "Drag to pan · Scroll to zoom"}
      </div>
    </div>
  );
}
