"use client";

import { useState } from "react";
import GoogleInclusionMap from "./GoogleInclusionMap";
import RealInclusionLeafletMap from "./RealInclusionLeafletMap";
import {
  BasemapStyle,
  CommunityResponse,
  ConnectionGapItem,
  MyMembershipResponse,
  ResourceResponse,
} from "@/lib/types";

interface InclusionMapCanvasProps {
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

export default function InclusionMapCanvas(props: InclusionMapCanvasProps) {
  const [googleFailed, setGoogleFailed] = useState(false);

  const provider = (
    process.env.NEXT_PUBLIC_MAP_PROVIDER || "carto"
  ).toLowerCase();
  const googleKey = (
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    (provider === "google" ? process.env.NEXT_PUBLIC_LEAFLET_API_KEY : "") ||
    ""
  ).trim();

  const useGoogle =
    !googleFailed &&
    Boolean(googleKey) &&
    (provider === "google" || Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY));

  if (useGoogle) {
    return (
      <GoogleInclusionMap
        isLight={props.isLight}
        gaps={props.gaps}
        communities={props.communities}
        externalListings={props.externalListings}
        memberships={props.memberships}
        layerFilter={props.layerFilter}
        onToggleJoin={props.onToggleJoin}
        apiKey={googleKey}
        onAuthFailure={() => setGoogleFailed(true)}
      />
    );
  }

  return <RealInclusionLeafletMap {...props} />;
}
