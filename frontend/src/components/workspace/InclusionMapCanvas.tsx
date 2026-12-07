"use client";

import { useState } from "react";
import GoogleInclusionMap from "./GoogleInclusionMap";
import RealInclusionLeafletMap from "./RealInclusionLeafletMap";
import {
  CommunityResponse,
  ConnectionGapItem,
  MyMembershipResponse,
} from "@/lib/types";

interface InclusionMapCanvasProps {
  isLight: boolean;
  gaps: ConnectionGapItem[];
  communities: CommunityResponse[];
  memberships: MyMembershipResponse[];
  layerFilter: "all" | "gaps" | "joined";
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
        {...props}
        apiKey={googleKey}
        onAuthFailure={() => setGoogleFailed(true)}
      />
    );
  }

  return <RealInclusionLeafletMap {...props} />;
}
