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
