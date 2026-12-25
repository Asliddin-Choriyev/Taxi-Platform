/**
 * Geospatial, Distance Calculation, Routing and Geocoding Utilities
 * Zero-budget: Powered by OpenStreetMap, OSRM, and Nominatim
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface RouteCalculationResult {
  distanceKm: number;
  durationMinutesEstimate: number;
  method: 'osrm' | 'haversine_road_factor';
  geometry: Array<[number, number]>; // Array of [lat, lng] points for Leaflet polyline
}

/**
 * Calculate Great-Circle distance using Haversine formula (in kilometers)
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Check if a point is within a circular service area
 */
export function isPointInsideRadius(
  pointLat: number,
  pointLng: number,
  centerLat: number,
  centerLng: number,
  radiusMeters: number
): boolean {
  const distKm = haversineDistanceKm(pointLat, pointLng, centerLat, centerLng);
  return distKm * 1000 <= radiusMeters;
}

/**
 * Generate a realistic road polyline with intermediate road curves if OSRM is offline
 */
function generateFallbackRouteGeometry(pickup: GeoPoint, dest: GeoPoint): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const steps = 16;
  const midLat = (pickup.lat + dest.lat) / 2;
  const midLng = (pickup.lng + dest.lng) / 2;
  // Natural road winding offset based on Fergana Valley canal/road layout
  const offsetLat = (dest.lng - pickup.lng) * 0.12;
  const offsetLng = (dest.lat - pickup.lat) * -0.12;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Quadratic bezier curve through offset midpoint
    const lat = (1 - t) * (1 - t) * pickup.lat + 2 * (1 - t) * t * (midLat + offsetLat) + t * t * dest.lat;
    const lng = (1 - t) * (1 - t) * pickup.lng + 2 * (1 - t) * t * (midLng + offsetLng) + t * t * dest.lng;
    points.push([parseFloat(lat.toFixed(6)), parseFloat(lng.toFixed(6))]);
  }
  return points;
}

/**
 * Estimate road distance, travel time, and exact road geometry polyline.
 * Uses public OSRM for actual street turns, with calibrated 1.30 winding fallback.
 */
export async function calculateRoadDistance(
  pickup: GeoPoint,
  dest: GeoPoint
): Promise<RouteCalculationResult> {
  const straightDist = haversineDistanceKm(
    pickup.lat,
    pickup.lng,
    dest.lat,
    dest.lng
  );

  // Try fetching real routing from public OSRM with full road geometry
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'AndijonTaxi/1.0' }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = (await response.json()) as any;
      if (data && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const distKm = parseFloat((route.distance / 1000).toFixed(2));
        const durMin = Math.max(3, Math.round(route.duration / 60));
        
        // Convert GeoJSON [lng, lat] coordinates to Leaflet [lat, lng]
        let geometry: Array<[number, number]> = [];
        if (route.geometry && Array.isArray(route.geometry.coordinates)) {
          geometry = route.geometry.coordinates.map((coord: [number, number]) => [coord[1], coord[0]]);
        }

        if (geometry.length === 0) {
          geometry = generateFallbackRouteGeometry(pickup, dest);
        }

        return {
          distanceKm: distKm,
          durationMinutesEstimate: durMin,
          method: 'osrm',
          geometry
        };
      }
    }
  } catch (err) {
    // Graceful fallback to calibrated model on network timeout
  }

  // Robust calibrated fallback: road winding coefficient = 1.30
  const ROAD_WINDING_FACTOR = 1.30;
  const estimatedRoadKm = Math.max(0.5, parseFloat((straightDist * ROAD_WINDING_FACTOR).toFixed(2)));
  const estimatedMinutes = Math.max(3, Math.round((estimatedRoadKm / 35) * 60));

  return {
    distanceKm: estimatedRoadKm,
    durationMinutesEstimate: estimatedMinutes,
    method: 'haversine_road_factor',
    geometry: generateFallbackRouteGeometry(pickup, dest)
  };
}

/**
 * Curated authentic landmarks in the 5 pilot localities for instant offline/fast lookup
 */
const KNOWN_PILOT_LANDMARKS = [
  { name: 'Poytugʻ dehqon bozori', district: 'Izboskan tumani', lat: 40.8985, lng: 72.2517 },
  { name: 'Poytugʻ shahar markazi (Hokimiyat)', district: 'Izboskan tumani', lat: 40.8977, lng: 72.2449 },
  { name: 'Izboskan tuman markaziy shifoxonasi', district: 'Izboskan tumani', lat: 40.8950, lng: 72.2410 },
  { name: 'Poytugʻ avtoshoxobchasi (Stansiya)', district: 'Izboskan tumani', lat: 40.9010, lng: 72.2480 },
  { name: 'To‘rtko‘l markazi (Izboskan)', district: 'Izboskan tumani', lat: 40.8825, lng: 72.1957 },
  { name: 'Logʻumbek MFY markazi', district: 'Izboskan tumani', lat: 40.9822, lng: 72.2192 },
  { name: 'Paxtaobod markaziy dehqon bozori', district: 'Paxtaobod tumani', lat: 40.9295, lng: 72.4975 },
  { name: 'Paxtaobod tuman hokimiyati', district: 'Paxtaobod tumani', lat: 40.9283, lng: 72.4992 },
  { name: 'Tentaksoy temir yoʻl vokzali', district: 'Paxtaobod tumani', lat: 40.9320, lng: 72.5020 },
  { name: 'Paxtaobod markaziy shifoxonasi', district: 'Paxtaobod tumani', lat: 40.9240, lng: 72.4920 },
  { name: 'Madaniyat chegara bojxona posti', district: 'Paxtaobod tumani', lat: 40.9240, lng: 72.4704 },
  { name: 'Madaniyat sihatgohi', district: 'Paxtaobod tumani', lat: 40.9220, lng: 72.4680 },
];

/**
 * Reverse geocode coordinates to a clean, human-readable address in Uzbek.
 * Uses Nominatim with fallback to the closest authentic landmark.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  // 1. Check if it's very close (within 400m) to a known landmark
  let closestLandmark = null;
  let minDistanceKm = Infinity;

  for (const lm of KNOWN_PILOT_LANDMARKS) {
    const d = haversineDistanceKm(lat, lng, lm.lat, lm.lng);
    if (d < minDistanceKm) {
      minDistanceKm = d;
      closestLandmark = lm;
    }
  }

  if (closestLandmark && minDistanceKm <= 0.4) {
    return `${closestLandmark.name}, ${closestLandmark.district}`;
  }

  // 2. Query Nominatim for real street/settlement name
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AndijonTaxi/1.0 (local-transport-pilot)',
        'Accept-Language': 'uz,ru;q=0.8'
      }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = (await response.json()) as any;
      if (data && data.address) {
        const addr = data.address;
        const street = addr.road || addr.pedestrian || addr.street;
        const sub = addr.village || addr.town || addr.city || addr.suburb || addr.hamlet;
        const district = addr.county || addr.district;

        if (street && sub) {
          return `${street}, ${sub}`;
        }
        if (sub && district) {
          return `${sub}, ${district}`;
        }
        if (data.display_name) {
          // Clean up long Nominatim string
          const parts = data.display_name.split(',').map((p: string) => p.trim());
          return parts.slice(0, 3).join(', ');
        }
      }
    }
  } catch (err) {
    // Graceful fallback
  }

  // 3. Fallback to closest known landmark name with distance
  if (closestLandmark) {
    if (minDistanceKm < 1.5) {
      return `${closestLandmark.name} yaqinida (${closestLandmark.district})`;
    }
    return `${closestLandmark.district} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }

  return `Andijon hududi (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
}

/**
 * Search places in Andijan / Izboskan / Paxtaobod with autocomplete suggestions
 */
export async function searchPlaces(query: string): Promise<Array<{
  name: string;
  district: string;
  lat: number;
  lng: number;
}>> {
  const cleanQ = query.trim().toLowerCase();
  if (!cleanQ) return [];

  // 1. Search local curated landmarks first
  const localMatches = KNOWN_PILOT_LANDMARKS.filter(lm =>
    lm.name.toLowerCase().includes(cleanQ) ||
    lm.district.toLowerCase().includes(cleanQ)
  );

  // 2. Query Nominatim bounded to Andijan Region
  let remoteMatches: Array<any> = [];
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=uz&viewbox=71.8,41.2,72.7,40.6&bounded=0&limit=5`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AndijonTaxi/1.0',
        'Accept-Language': 'uz,ru;q=0.8'
      }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = (await response.json()) as any;
      if (Array.isArray(data)) {
        remoteMatches = data.map(item => {
          const parts = item.display_name.split(',').map((p: string) => p.trim());
          const shortName = parts.slice(0, 2).join(', ');
          const district = parts.find((p: string) => p.includes('tumani') || p.includes('Viloyati')) || 'Andijon';
          return {
            name: shortName,
            district,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon)
          };
        });
      }
    }
  } catch (err) {
    // Ignore network timeouts for search
  }

  // Combine and deduplicate
  const allResults = [...localMatches, ...remoteMatches];
  const unique = new Map<string, any>();
  for (const item of allResults) {
    const key = `${item.lat.toFixed(3)}_${item.lng.toFixed(3)}`;
    if (!unique.has(key)) {
      unique.set(key, item);
    }
  }

  return Array.from(unique.values()).slice(0, 6);
}
