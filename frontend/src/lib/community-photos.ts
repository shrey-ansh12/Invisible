export interface PhotoMetadata {
  src: string;
  alt: string;
}

export const FALLBACK_COMMUNITY_PHOTO: PhotoMetadata = {
  src: "/images/hero-community.jpg",
  alt: "Diverse community members talking together around a table",
};

const COMMUNITY_POOL: PhotoMetadata[] = [
  {
    src: "/images/mission-circle.jpg",
    alt: "Students studying and collaborating together around a library table",
  },
  {
    src: "/images/mission-gathering.jpg",
    alt: "Neighbors conversing warmly in a supportive community space",
  },
  {
    src: "/images/sports-badminton.jpg",
    alt: "Community members playing outdoor sports together on grass",
  },
  {
    src: "/images/hero-community.jpg",
    alt: "Diverse group of friends talking warmly together around a table",
  },
  {
    src: "/images/senior-digital.jpg",
    alt: "Older adult smiling while using a laptop and smartphone outdoors",
  },
  {
    src: "/images/outdoor-walk.jpg",
    alt: "Neighbors walking and staying active along a tree-lined park pathway",
  },
  {
    src: "/images/charity-drive.jpg",
    alt: "Volunteers packing boxes of essential supplies for community welfare",
  },
  {
    src: "/images/charity-cleanup.jpg",
    alt: "Volunteers caring for nature along a forested park trail",
  },
  {
    src: "/images/impact-community.jpg",
    alt: "Volunteers carrying crates of fresh produce for community distribution",
  },
];

const EVENT_POOL: PhotoMetadata[] = [
  {
    src: "/images/charity-drive.jpg",
    alt: "Volunteers packing boxes of essential supplies for a neighborhood drive",
  },
  {
    src: "/images/senior-digital.jpg",
    alt: "Older adult practicing digital communication tools with support",
  },
  {
    src: "/images/charity-cleanup.jpg",
    alt: "Community volunteers collecting litter along a forested park trail",
  },
  {
    src: "/images/impact-community.jpg",
    alt: "Volunteers carrying crates of fresh produce together for food distribution",
  },
];

const OFFICIAL_ORG_PHOTOS: Record<string, PhotoMetadata> = {
  "seva-group-foundation": {
    src: "https://sevagroupfdn.org/og-home.jpg",
    alt: "Seva Group Foundation community welfare initiative",
  },
  "richmond-fellowship-society-vishwas": {
    src: "https://rfsdelhi.in/wp-content/uploads/2026/09/rfs-building.jpeg",
    alt: "Richmond Fellowship Society (Delhi) - VISHWAS center",
  },
  "sunshine-society": {
    src: "https://www.sunshinesociety.in/uploads/7/1/0/8/7108352/editor/gift-literacy-logo.jpeg?1515394968",
    alt: "Sunshine Society literacy and welfare initiative",
  },
  "youth-for-seva-noida": {
    src: "https://youthforseva.org/wp-content/uploads/Palak-Bansal.png",
    alt: "Youth for Seva - Noida Chapter volunteering",
  },
  "earthlings-trust": {
    src: "https://earthlingstrust.org/wp-content/uploads/2026/05/Sponsor-Prescription-Food-for-Sick-and-Injured-Dogs.jpg",
    alt: "Earthlings Trust animal welfare and rescue",
  },
  "noida-i-care": {
    src: "https://www.noidaicare.com/assets/images/og-banner.jpg",
    alt: "Noida I Care civic volunteering initiative",
  },
  "noida-badminton-running-meetup": {
    src: "https://secure.meetupstatic.com/next/images/shared/meetup-flyer.png",
    alt: "Noida: Badminton and Running (Meetup)",
  },
};

/**
 * Selects an official organization photograph when available, or a topic-appropriate
 * local photograph for a community or external listing card.
 */
export function getCommunityPhoto(
  community: {
    id: number;
    name?: string | null;
    category?: string | null;
    external_slug?: string | null;
  },
  index?: number
): PhotoMetadata {
  if (community.external_slug && OFFICIAL_ORG_PHOTOS[community.external_slug]) {
    return OFFICIAL_ORG_PHOTOS[community.external_slug];
  }
  const haystack = `${community.category ?? ""} ${community.name ?? ""}`.toLowerCase();

  if (
    haystack.includes("cricket") ||
    haystack.includes("badminton") ||
    haystack.includes("sport") ||
    haystack.includes("football")
  ) {
    return COMMUNITY_POOL[2];
  }
  if (
    haystack.includes("cycling") ||
    haystack.includes("running") ||
    haystack.includes("athletics") ||
    haystack.includes("walk") ||
    haystack.includes("park") ||
    haystack.includes("outdoor") ||
    haystack.includes("accessible")
  ) {
    return COMMUNITY_POOL[5];
  }
  if (
    haystack.includes("environment") ||
    haystack.includes("animal") ||
    haystack.includes("cleanup") ||
    haystack.includes("earth") ||
    haystack.includes("civic")
  ) {
    return COMMUNITY_POOL[7];
  }
  if (
    haystack.includes("digital") ||
    haystack.includes("senior") ||
    haystack.includes("elder")
  ) {
    return COMMUNITY_POOL[4];
  }
  if (
    haystack.includes("study") ||
    haystack.includes("book") ||
    haystack.includes("library") ||
    haystack.includes("reading") ||
    haystack.includes("education") ||
    haystack.includes("skill") ||
    haystack.includes("coding") ||
    haystack.includes("tech") ||
    haystack.includes("exam")
  ) {
    return COMMUNITY_POOL[0];
  }
  if (
    haystack.includes("mental health") ||
    haystack.includes("peer support") ||
    haystack.includes("language") ||
    haystack.includes("tandem") ||
    haystack.includes("tea") ||
    haystack.includes("coffee") ||
    haystack.includes("cultural")
  ) {
    return COMMUNITY_POOL[1];
  }
  if (
    haystack.includes("welfare") ||
    haystack.includes("seva") ||
    haystack.includes("charity") ||
    haystack.includes("foundation")
  ) {
    return COMMUNITY_POOL[6];
  }
  if (haystack.includes("volunteer") || haystack.includes("food")) {
    return COMMUNITY_POOL[8];
  }
  if (
    haystack.includes("cowork") ||
    haystack.includes("remote") ||
    haystack.includes("work") ||
    haystack.includes("youth")
  ) {
    return COMMUNITY_POOL[3];
  }

  const slot = typeof index === "number" ? index : Math.abs(community.id);
  return COMMUNITY_POOL[slot % COMMUNITY_POOL.length];
}

/**
 * Selects a topic-appropriate local photograph for a charity or volunteering event card.
 */
export function getCharityEventPhoto(
  event: { id: number; title?: string | null; event_type?: string | null },
  index?: number
): PhotoMetadata {
  const haystack = `${event.event_type ?? ""} ${event.title ?? ""}`.toLowerCase();

  if (haystack.includes("cleanup") || haystack.includes("park") || haystack.includes("garden") || haystack.includes("environment")) {
    return EVENT_POOL[2];
  }
  if (haystack.includes("digital") || haystack.includes("senior") || haystack.includes("literacy")) {
    return EVENT_POOL[1];
  }
  if (haystack.includes("warmth") || haystack.includes("clothing") || haystack.includes("essentials")) {
    return EVENT_POOL[0];
  }
  if (haystack.includes("food") || haystack.includes("meal") || haystack.includes("pantry") || haystack.includes("aid")) {
    return EVENT_POOL[3];
  }

  const slot = typeof index === "number" ? index : Math.abs(event.id);
  return EVENT_POOL[slot % EVENT_POOL.length];
}
