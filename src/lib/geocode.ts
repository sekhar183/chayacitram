const cache = new Map<string, string>();
let lastRequestAt = 0;

async function rateLimitedFetch(url: string): Promise<Response> {
  const now = Date.now();
  const elapsed = now - lastRequestAt;
  if (elapsed < 1100) {
    await new Promise((r) => setTimeout(r, 1100 - elapsed));
  }
  lastRequestAt = Date.now();
  return fetch(url, { headers: { 'User-Agent': 'PhotoLibraryApp/1.0' } });
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (cache.has(key)) return cache.get(key)!;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10`;
    const res = await rateLimitedFetch(url);
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    const data = await res.json() as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        county?: string;
        state?: string;
        country?: string;
      };
      display_name?: string;
    };
    const a = data.address ?? {};
    const place = a.city ?? a.town ?? a.village ?? a.county ?? a.state ?? a.country ?? 'Unknown location';
    const name = a.state && place !== a.state ? `${place}, ${a.state}` : place;
    cache.set(key, name);
    return name;
  } catch {
    return 'Unknown location';
  }
}
