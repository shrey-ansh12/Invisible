import type {
  CommunityOpportunityItem,
  CommunityResponse,
  ConnectionGapItem,
} from "./types";

export interface WorldCity {
  key: string;
  name: string;
  country: string;
  region: string;
  coords: [number, number];
  primaryLang: string;
}

const wc = (
  name: string,
  country: string,
  region: string,
  lat: number,
  lng: number,
  primaryLang: string
): WorldCity => ({
  key: `${name}-${country}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  name,
  country,
  region,
  coords: [lat, lng],
  primaryLang,
});

export const WORLD_CITIES: WorldCity[] = [
  wc("Munich", "Germany", "Europe", 48.1351, 11.582, "German"),
  wc("Paris", "France", "Europe", 48.8566, 2.3522, "French"),
  wc("London", "United Kingdom", "Europe", 51.5072, -0.1276, "English"),
  wc("Berlin", "Germany", "Europe", 52.52, 13.405, "German"),
  wc("Hamburg", "Germany", "Europe", 53.5511, 9.9937, "German"),
  wc("Frankfurt", "Germany", "Europe", 50.1109, 8.6821, "German"),
  wc("Vienna", "Austria", "Europe", 48.2082, 16.3738, "German"),
  wc("Zurich", "Switzerland", "Europe", 47.3769, 8.5417, "German"),
  wc("Madrid", "Spain", "Europe", 40.4168, -3.7038, "Spanish"),
  wc("Barcelona", "Spain", "Europe", 41.3874, 2.1686, "Spanish"),
  wc("Lisbon", "Portugal", "Europe", 38.7223, -9.1393, "Portuguese"),
  wc("Rome", "Italy", "Europe", 41.9028, 12.4964, "Italian"),
  wc("Milan", "Italy", "Europe", 45.4642, 9.19, "Italian"),
  wc("Amsterdam", "Netherlands", "Europe", 52.3676, 4.9041, "Dutch"),
  wc("Brussels", "Belgium", "Europe", 50.8503, 4.3517, "French"),
  wc("Copenhagen", "Denmark", "Europe", 55.6761, 12.5683, "Danish"),
  wc("Stockholm", "Sweden", "Europe", 59.3293, 18.0686, "Swedish"),
  wc("Oslo", "Norway", "Europe", 59.9139, 10.7522, "Norwegian"),
  wc("Helsinki", "Finland", "Europe", 60.1699, 24.9384, "Finnish"),
  wc("Warsaw", "Poland", "Europe", 52.2297, 21.0122, "Polish"),
  wc("Prague", "Czechia", "Europe", 50.0755, 14.4378, "Czech"),
  wc("Budapest", "Hungary", "Europe", 47.4979, 19.0402, "Hungarian"),
  wc("Athens", "Greece", "Europe", 37.9838, 23.7275, "Greek"),
  wc("Istanbul", "Türkiye", "Europe", 41.0082, 28.9784, "Turkish"),
  wc("Kyiv", "Ukraine", "Europe", 50.4501, 30.5234, "Ukrainian"),
  wc("Minsk", "Belarus", "Europe", 53.9006, 27.559, "Belarusian"),
  wc("Dublin", "Ireland", "Europe", 53.3498, -6.2603, "English"),
  wc("Moscow", "Russia", "Europe", 55.7558, 37.6173, "Russian"),
  wc("New York", "USA", "North America", 40.7128, -74.006, "English"),
  wc("Los Angeles", "USA", "North America", 34.0522, -118.2437, "English"),
  wc("Chicago", "USA", "North America", 41.8781, -87.6298, "English"),
  wc("San Francisco", "USA", "North America", 37.7749, -122.4194, "English"),
  wc("Toronto", "Canada", "North America", 43.6532, -79.3832, "English"),
  wc("Vancouver", "Canada", "North America", 49.2827, -123.1207, "English"),
  wc("Mexico City", "Mexico", "North America", 19.4326, -99.1332, "Spanish"),
  wc("São Paulo", "Brazil", "South America", -23.5505, -46.6333, "Portuguese"),
  wc("Rio de Janeiro", "Brazil", "South America", -22.9068, -43.1729, "Portuguese"),
  wc("Buenos Aires", "Argentina", "South America", -34.6037, -58.3816, "Spanish"),
  wc("Santiago", "Chile", "South America", -33.4489, -70.6693, "Spanish"),
  wc("Bogotá", "Colombia", "South America", 4.711, -74.0721, "Spanish"),
  wc("Lima", "Peru", "South America", -12.0464, -77.0428, "Spanish"),
  wc("Cairo", "Egypt", "Africa", 30.0444, 31.2357, "Arabic"),
  wc("Lagos", "Nigeria", "Africa", 6.5244, 3.3792, "English"),
  wc("Nairobi", "Kenya", "Africa", -1.2921, 36.8219, "English"),
  wc("Cape Town", "South Africa", "Africa", -33.9249, 18.4241, "English"),
  wc("Johannesburg", "South Africa", "Africa", -26.2041, 28.0473, "English"),
  wc("Casablanca", "Morocco", "Africa", 33.5731, -7.5898, "Arabic"),
  wc("Accra", "Ghana", "Africa", 5.6037, -0.187, "English"),
  wc("Dubai", "UAE", "Asia", 25.2048, 55.2708, "Arabic"),
  wc("Tel Aviv", "Israel", "Asia", 32.0853, 34.7818, "Hebrew"),
  wc("Delhi", "India", "Asia", 28.6139, 77.209, "Hindi"),
  wc("Noida", "India", "Asia", 28.5355, 77.391, "Hindi"),
  wc("Greater Noida", "India", "Asia", 28.4744, 77.504, "Hindi"),
  wc("Ghaziabad", "India", "Asia", 28.6692, 77.4538, "Hindi"),
  wc("Mumbai", "India", "Asia", 19.076, 72.8777, "Hindi"),
  wc("Bengaluru", "India", "Asia", 12.9716, 77.5946, "English"),
  wc("Karachi", "Pakistan", "Asia", 24.8607, 67.0011, "Urdu"),
  wc("Dhaka", "Bangladesh", "Asia", 23.8103, 90.4125, "Bengali"),
  wc("Bangkok", "Thailand", "Asia", 13.7563, 100.5018, "Thai"),
  wc("Singapore", "Singapore", "Asia", 1.3521, 103.8198, "English"),
  wc("Jakarta", "Indonesia", "Asia", -6.2088, 106.8456, "Indonesian"),
  wc("Manila", "Philippines", "Asia", 14.5995, 120.9842, "English"),
  wc("Hong Kong", "China", "Asia", 22.3193, 114.1694, "Chinese"),
  wc("Shanghai", "China", "Asia", 31.2304, 121.4737, "Chinese"),
  wc("Beijing", "China", "Asia", 39.9042, 116.4074, "Chinese"),
  wc("Seoul", "South Korea", "Asia", 37.5665, 126.978, "Korean"),
  wc("Tokyo", "Japan", "Asia", 35.6762, 139.6503, "Japanese"),
  wc("Osaka", "Japan", "Asia", 34.6937, 135.5023, "Japanese"),
  wc("Sydney", "Australia", "Oceania", -33.8688, 151.2093, "English"),
  wc("Melbourne", "Australia", "Oceania", -37.8136, 144.9631, "English"),
  wc("Auckland", "New Zealand", "Oceania", -36.8485, 174.7633, "English"),
];

const KNOWN_CITIES: Record<string, [number, number]> = {
  münchen: [48.1351, 11.582],
  bangalore: [12.9716, 77.5946],
};
for (const c of WORLD_CITIES) {
  KNOWN_CITIES[c.name.toLowerCase()] = c.coords;
}

const geocodeCache = new Map<string, [number, number]>();

export async function resolveCityCoords(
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

export function jitterCoords(
  base: [number, number],
  seed: number,
  spread = 0.028
): [number, number] {
  const angle = (seed * 137.5 * Math.PI) / 180;
  const dist = spread * (0.45 + ((seed % 4) * 0.2));
  return [base[0] + Math.sin(angle) * dist, base[1] + Math.cos(angle) * dist];
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function searchWorldCities(query: string): WorldCity[] {
  const q = norm(query);
  if (q.length < 1) return [];
  const starts = WORLD_CITIES.filter((c) => norm(c.name).startsWith(q));
  const rest = WORLD_CITIES.filter(
    (c) =>
      !starts.includes(c) &&
      (norm(c.name).includes(q) || norm(c.country).includes(q))
  );
  return [...starts, ...rest].slice(0, 6);
}

export async function searchNominatimPlaces(
  query: string
): Promise<WorldCity[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(
        q
      )}`
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: Record<string, string>;
    }>;
    return rows.map((r) => {
      const a = r.address ?? {};
      const name =
        a.city ||
        a.town ||
        a.village ||
        a.municipality ||
        r.display_name.split(",")[0];
      const coords: [number, number] = [parseFloat(r.lat), parseFloat(r.lon)];
      KNOWN_CITIES[name.toLowerCase()] = coords;
      return {
        key: `osm-${r.lat}-${r.lon}`,
        name,
        country: a.country ?? "",
        region: "OpenStreetMap",
        coords,
        primaryLang: "English",
      };
    });
  } catch {
    return [];
  }
}

export function generateCityInclusionData(city: WorldCity): {
  gaps: ConnectionGapItem[];
  communities: CommunityResponse[];
  opportunities: CommunityOpportunityItem[];
} {
  KNOWN_CITIES[city.name.toLowerCase()] = city.coords;

  const gaps: ConnectionGapItem[] = [
    {
      city: city.name,
      category: "international_students",
      demand_band: "20+",
      demand_level: "very_high",
      active_communities_available: 1,
      unmet_gap: true,
    },
    {
      city: city.name,
      category: "senior_digital",
      demand_band: "20+",
      demand_level: "very_high",
      active_communities_available: 1,
      unmet_gap: true,
    },
    {
      city: city.name,
      category: "study_buddies",
      demand_band: "10-19",
      demand_level: "high",
      active_communities_available: 1,
      unmet_gap: true,
    },
    {
      city: city.name,
      category: "remote_workers",
      demand_band: "10-19",
      demand_level: "high",
      active_communities_available: 2,
      unmet_gap: false,
    },
    {
      city: city.name,
      category: "language_exchange",
      demand_band: "5-9",
      demand_level: "moderate",
      active_communities_available: 2,
      unmet_gap: false,
    },
  ];

  const baseId =
    9000 +
    Math.abs(Math.round((city.coords[0] * 100 + city.coords[1] * 10) % 900));

  const communities: CommunityResponse[] = [
    {
      id: baseId + 1,
      name: `${city.name} Newcomer Welcome Circle`,
      description: `Low-pressure social onboarding in ${city.name} (${city.primaryLang} & English). Anonymous-Friendly · Wheelchair Accessible`,
      category: "international_students",
      city: city.name,
      availability: { days: ["thu"], time_slots: ["evening"] },
      created_by: 1,
      is_active: true,
    },
    {
      id: baseId + 2,
      name: `${city.name} Study Buddy Collective`,
      description: `Quiet pomodoro co-studying in ${city.name}. Quiet / Sensory-Friendly · Anonymous-Friendly`,
      category: "study_buddies",
      city: city.name,
      availability: { days: ["mon", "wed"], time_slots: ["afternoon"] },
      created_by: 1,
      is_active: true,
    },
    {
      id: baseId + 3,
      name: `${city.name} Senior Digital Helpdesk`,
      description: `Patient 1-on-1 smartphone and video-call coaching in ${city.name}. Senior-Friendly · Wheelchair Accessible`,
      category: "senior_digital",
      city: city.name,
      availability: { days: ["tue", "fri"], time_slots: ["morning"] },
      created_by: 1,
      is_active: true,
    },
    {
      id: baseId + 4,
      name: `${city.name} Quiet Remote Co-Working`,
      description: `Calm shared workspaces for remote workers in ${city.name}. Quiet / Sensory-Friendly`,
      category: "remote_workers",
      city: city.name,
      availability: { days: ["wed"], time_slots: ["morning"] },
      created_by: 1,
      is_active: true,
    },
    {
      id: baseId + 5,
      name: `${city.name} Language Exchange Table`,
      description: `Friendly ${city.primaryLang} & multilingual conversation meetup in ${city.name}. Anonymous-Friendly`,
      category: "language_exchange",
      city: city.name,
      availability: { days: ["sat"], time_slots: ["afternoon"] },
      created_by: 1,
      is_active: true,
    },
    {
      id: baseId + 6,
      name: `${city.name} Accessible Peer Support Online`,
      description: `Text-first & screen-reader accessible circle serving ${city.name}. Screen-Reader Friendly · Online / Hybrid`,
      category: "accessible_online",
      city: city.name,
      availability: { days: ["tue"], time_slots: ["evening"] },
      created_by: 1,
      is_active: true,
    },
  ];

  const opportunities: CommunityOpportunityItem[] = [
    {
      city: city.name,
      category: "international_students",
      demand_band: "20+",
      demand_level: "very_high",
      active_communities_count: 1,
      opportunity_type: "underserved_capacity",
      suggested_community_name: `${city.name} International Onboarding Hub`,
      action_recommendation: `High newcomer volume in ${city.name} with only 1 active welcome circle.`,
    },
    {
      city: city.name,
      category: "senior_digital",
      demand_band: "20+",
      demand_level: "very_high",
      active_communities_count: 1,
      opportunity_type: "missing_community",
      suggested_community_name: `${city.name} Neighborhood Senior Tech Café`,
      action_recommendation: `Start a recurring accessible helpdesk for older adults in ${city.name}.`,
    },
    {
      city: city.name,
      category: "study_buddies",
      demand_band: "10-19",
      demand_level: "high",
      active_communities_count: 1,
      opportunity_type: "missing_community",
      suggested_community_name: `${city.name} Evening Quiet Study Pod`,
      action_recommendation: `Bridge evening peer isolation for solo learners in ${city.name}.`,
    },
  ];

  return { gaps, communities, opportunities };
}
