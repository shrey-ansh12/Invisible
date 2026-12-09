export interface PhotoMetadata {
  src: string;
  alt: string;
}

const COMMUNITY_POOL: PhotoMetadata[] = [
  {
    src: "/images/mission-circle.jpg",
    alt: "Students studying and collaborating together around a library table",
  },
  {
    src: "/images/mission-gathering.jpg",
    alt: "Two neighbors conversing warmly over coffee by a sunlit window",
  },
  {
    src: "/images/sports-badminton.jpg",
    alt: "People playing casual outdoor badminton together on grass",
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
    alt: "Neighbors walking together along a tree-lined park pathway",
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

/**
 * Selects a non-repeating, topic-appropriate local photograph for a community card.
 */
export function getCommunityPhoto(
  community: { id: number; name?: string | null; category?: string | null },
  index?: number
): PhotoMetadata {
  const haystack = `${community.category ?? ""} ${community.name ?? ""}`.toLowerCase();

  if (haystack.includes("badminton") || haystack.includes("sport") || haystack.includes("run")) {
    return COMMUNITY_POOL[2];
  }
  if (haystack.includes("digital") || haystack.includes("senior") || haystack.includes("elder")) {
    return COMMUNITY_POOL[4];
  }
  if (haystack.includes("study") || haystack.includes("book") || haystack.includes("exam")) {
    return COMMUNITY_POOL[0];
  }
  if (haystack.includes("language") || haystack.includes("tandem") || haystack.includes("tea") || haystack.includes("coffee")) {
    return COMMUNITY_POOL[1];
  }
  if (haystack.includes("cowork") || haystack.includes("remote") || haystack.includes("work")) {
    return COMMUNITY_POOL[3];
  }
  if (haystack.includes("walk") || haystack.includes("park") || haystack.includes("outdoor") || haystack.includes("accessible")) {
    return COMMUNITY_POOL[5];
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
