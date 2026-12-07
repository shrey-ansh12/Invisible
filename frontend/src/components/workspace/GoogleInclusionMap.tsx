"use client";

import { useEffect, useRef, useState } from "react";
import { jitterCoords, resolveCityCoords } from "@/lib/city-coords";
import {
  CommunityResponse,
  ConnectionGapItem,
  MyMembershipResponse,
} from "@/lib/types";

interface GoogleInclusionMapProps {
  apiKey: string;
  isLight: boolean;
  gaps: ConnectionGapItem[];
  communities: CommunityResponse[];
  memberships: MyMembershipResponse[];
  layerFilter: "all" | "gaps" | "joined";
  onToggleJoin: (communityId: number, joined: boolean) => void;
  onAuthFailure: () => void;
}

interface GoogleMapsGlobal {
  maps: {
    Map: new (
      el: HTMLElement,
      opts: Record<string, unknown>
    ) => {
      setOptions: (opts: Record<string, unknown>) => void;
      fitBounds: (bounds: unknown, padding?: number) => void;
    };
    LatLngBounds: new () => {
      extend: (pos: { lat: number; lng: number }) => void;
    };
    Circle: new (opts: Record<string, unknown>) => {
      setMap: (map: unknown | null) => void;
      addListener: (event: string, cb: () => void) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      setMap: (map: unknown | null) => void;
      addListener: (event: string, cb: () => void) => void;
    };
    InfoWindow: new (opts?: Record<string, unknown>) => {
      setContent: (content: string | HTMLElement) => void;
      open: (opts: { map: unknown; anchor?: unknown }) => void;
      setPosition: (pos: { lat: number; lng: number }) => void;
      close: () => void;
    };
    SymbolPath: { CIRCLE: unknown };
  };
}

const DARK_MAP_STYLES = [
  { elementType: "geometry", stylers: [{ color: "#121212" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#000000" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8e8e8e" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d4d4d4" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#272727" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#080c10" }],
  },
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }],
  },
];

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }
  const win = window as unknown as { google?: GoogleMapsGlobal };
  if (win.google?.maps) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleScriptPromise = null;
      reject(new Error("Failed to load Google Maps JavaScript API"));
    };
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

export default function GoogleInclusionMap({
  apiKey,
  isLight,
  gaps,
  communities,
  memberships,
  layerFilter,
  onToggleJoin,
  onAuthFailure,
}: GoogleInclusionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<InstanceType<GoogleMapsGlobal["maps"]["Map"]> | null>(
    null
  );
  const infoWindowRef = useRef<InstanceType<
    GoogleMapsGlobal["maps"]["InfoWindow"]
  > | null>(null);
  const itemsRef = useRef<Array<{ setMap: (m: unknown | null) => void }>>([]);
  const [ready, setReady] = useState(false);

  const onToggleJoinRef = useRef(onToggleJoin);
  useEffect(() => {
    onToggleJoinRef.current = onToggleJoin;
  }, [onToggleJoin]);

  useEffect(() => {
    let active = true;
    const win = window as unknown as {
      google?: GoogleMapsGlobal;
      gm_authFailure?: () => void;
    };

    win.gm_authFailure = () => {
      if (active) onAuthFailure();
    };

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!active || !containerRef.current || !win.google?.maps) return;
        const gmaps = win.google.maps;
        mapRef.current = new gmaps.Map(containerRef.current, {
          center: { lat: 38.0, lng: 22.0 },
          zoom: 2,
          minZoom: 2,
          disableDefaultUI: false,
          streetViewControl: false,
          mapTypeControl: false,
          styles: isLight ? [] : DARK_MAP_STYLES,
        });
        infoWindowRef.current = new gmaps.InfoWindow();
        setReady(true);
      })
      .catch(() => {
        if (active) onAuthFailure();
      });

    return () => {
      active = false;
      itemsRef.current.forEach((item) => item.setMap(null));
      itemsRef.current = [];
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    mapRef.current.setOptions({
      styles: isLight ? [] : DARK_MAP_STYLES,
    });
  }, [isLight, ready]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const win = window as unknown as { google?: GoogleMapsGlobal };
    if (!win.google?.maps) return;
    const gmaps = win.google.maps;
    const map = mapRef.current;
    const infoWindow = infoWindowRef.current;
    let cancelled = false;

    (async () => {
      itemsRef.current.forEach((item) => item.setMap(null));
      itemsRef.current = [];

      const joinedIds = new Set(memberships.map((m) => m.community_id));
      const bounds = new gmaps.LatLngBounds();
      let hasPoints = false;

      if (layerFilter === "all" || layerFilter === "gaps") {
        for (let idx = 0; idx < gaps.length; idx++) {
          const gap = gaps[idx];
          const base = await resolveCityCoords(gap.city);
          if (!base || cancelled) continue;
          const [lat, lng] = jitterCoords(base, idx + 1, 0.035);
          bounds.extend({ lat, lng });
          hasPoints = true;

          const color = gap.unmet_gap
            ? gap.demand_level === "very_high"
              ? "#f43f5e"
              : "#f59e0b"
            : "#14b8a6";
          const radiusMeters =
            gap.demand_level === "very_high"
              ? 45000
              : gap.demand_level === "high"
              ? 32000
              : 22000;

          const circle = new gmaps.Circle({
            map,
            center: { lat, lng },
            radius: radiusMeters,
            strokeColor: color,
            strokeOpacity: 0.9,
            strokeWeight: 2,
            fillColor: color,
            fillOpacity: 0.25,
          });

          circle.addListener("click", () => {
            if (!infoWindow) return;
            infoWindow.setPosition({ lat, lng });
            infoWindow.setContent(
              `<div style="min-width:190px;padding:6px;color:#111;">
                <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;">K anonymous gap · ${gap.city}</div>
                <div style="font-size:14px;font-weight:600;margin-top:4px;">${gap.category}</div>
                <div style="font-size:12px;margin-top:4px;">Demand: <strong>${gap.demand_band}</strong></div>
                <div style="font-size:12px;">Active groups: <strong>${gap.active_communities_available}</strong></div>
              </div>`
            );
            infoWindow.open({ map });
          });

          itemsRef.current.push(circle);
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
          const [lat, lng] = jitterCoords(base, idx + 12, 0.025);
          bounds.extend({ lat, lng });
          hasPoints = true;

          const pinColor = isJoined ? "#22c55e" : "#14b8a6";
          const marker = new gmaps.Marker({
            map,
            position: { lat, lng },
            title: comm.name,
            icon: {
              path: gmaps.SymbolPath.CIRCLE,
              scale: isJoined ? 9 : 7,
              fillColor: pinColor,
              fillOpacity: 0.95,
              strokeColor: "#ffffff",
              strokeWeight: 2,
            },
          });

          marker.addListener("click", () => {
            if (!infoWindow) return;
            const el = document.createElement("div");
            el.style.minWidth = "210px";
            el.style.padding = "6px";
            el.style.color = "#111";
            el.innerHTML = `
              <div style="font-size:11px;font-weight:700;color:${pinColor};">
                ${isJoined ? "Joined community" : "Active community"} · ${comm.city}
              </div>
              <div style="font-size:14px;font-weight:600;margin-top:4px;">${comm.name}</div>
              <div style="font-size:12px;margin-top:4px;">${comm.category || "Community circle"}</div>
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
            btn.style.background = isJoined ? "#272727" : "#14b8a6";
            btn.style.color = isJoined ? "#ffffff" : "#000000";
            btn.onclick = () => {
              onToggleJoinRef.current(comm.id, isJoined);
              infoWindow.close();
            };
            el.appendChild(btn);

            infoWindow.setContent(el);
            infoWindow.open({ map, anchor: marker });
          });

          itemsRef.current.push(marker);
        }
      }

      if (hasPoints) {
        map.fitBounds(bounds, 48);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, gaps, communities, memberships, layerFilter]);

  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)]">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
