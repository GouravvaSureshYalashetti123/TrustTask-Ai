export const NEIGHBORHOOD_PRESETS = [
  { name: 'Mission District', lat: 37.7599, lng: -122.4148 },
  { name: 'SoMa', lat: 37.7785, lng: -122.4056 },
  { name: 'Hayes Valley', lat: 37.7759, lng: -122.4245 },
  { name: 'Castro', lat: 37.7609, lng: -122.4350 },
  { name: 'Marina District', lat: 37.8015, lng: -122.4368 },
  { name: 'Nob Hill', lat: 37.7930, lng: -122.4161 },
  { name: 'Inner Sunset', lat: 37.7634, lng: -122.4660 },
  { name: 'North Beach', lat: 37.8005, lng: -122.4091 },
];

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    [lat1, lng1, lat2, lng2].some(
      (v) => typeof v !== 'number' || Number.isNaN(v)
    )
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
