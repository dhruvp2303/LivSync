// Privacy-preserving city & neighborhood coordinate lookup for Leaflet OpenStreetMap
// Returns approximate neighborhood centers so exact street/flat addresses are never exposed.

const LOCALITY_COORDS: Record<string, [number, number]> = {
  // Ahmedabad
  navrangpura: [23.0365, 72.5611],
  satellite: [23.0268, 72.5177],
  vastrapur: [23.035, 72.5293],
  'sg highway': [23.0468, 72.5071],
  bodakdev: [23.0402, 72.5079],
  ahmedabad: [23.0225, 72.5714],

  // Bengaluru
  indiranagar: [12.9784, 77.6408],
  koramangala: [12.9352, 77.6245],
  hsr: [12.9121, 77.6446],
  bellandur: [12.9279, 77.6762],
  bengaluru: [12.9716, 77.5946],

  // Mumbai
  bandra: [19.0596, 72.8295],
  'carter road': [19.0644, 72.8213],
  andheri: [19.1136, 72.8697],
  juhu: [19.1075, 72.8263],
  mumbai: [19.076, 72.8777],

  // Hyderabad
  'jubilee hills': [17.4326, 78.4071],
  kondapur: [17.4622, 78.3568],
  'hitec city': [17.4435, 78.3772],
  gachibowli: [17.4401, 78.3489],
  hyderabad: [17.385, 78.4867],

  // Pune & Delhi NCR & others
  pune: [18.5204, 73.8567],
  koregaon: [18.5362, 73.894],
  delhi: [28.6139, 77.209],
  'south delhi': [28.5355, 77.2167],
  gurgaon: [28.4595, 77.0266],
  chennai: [13.0827, 80.2707],
  jaipur: [26.9124, 75.7873],
};

function hashJitter(seed: string): [number, number] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % 10000;
  }
  // Small ~300–600m privacy jitter so markers show approximate neighborhood area, never exact building
  const dLat = ((h % 100) - 50) * 0.00012;
  const dLng = ((Math.floor(h / 100) % 100) - 50) * 0.00012;
  return [dLat, dLng];
}

export function resolveApproximateCoords(
  id: string,
  city: string,
  locality?: string,
  explicitLat?: number,
  explicitLng?: number
): { lat: number; lng: number } {
  const [jLat, jLng] = hashJitter(id);
  if (explicitLat != null && explicitLng != null) {
    return { lat: explicitLat + jLat * 0.5, lng: explicitLng + jLng * 0.5 };
  }

  const hay = `${locality || ''} ${city || ''}`.toLowerCase();
  for (const [key, coords] of Object.entries(LOCALITY_COORDS)) {
    if (hay.includes(key)) {
      return { lat: coords[0] + jLat, lng: coords[1] + jLng };
    }
  }
  // Default India central (Ahmedabad fallback)
  return { lat: 23.0225 + jLat, lng: 72.5714 + jLng };
}

export async function geocodeLocalityNominatim(
  query: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  if (!query.trim()) return null;
  // First check local lookup for instant zero-network results
  const qLower = query.toLowerCase();
  for (const [key, coords] of Object.entries(LOCALITY_COORDS)) {
    if (qLower.includes(key)) {
      return { lat: coords[0], lng: coords[1], label: query };
    }
  }
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { lat: string; lon: string; display_name: string }[];
    if (data && data[0]) {
      return {
        lat: Number(data[0].lat),
        lng: Number(data[0].lon),
        label: data[0].display_name,
      };
    }
    return null;
  } catch {
    return null;
  }
}
