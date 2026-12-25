const EARTH_RADIUS_KM = 6371;
const AVERAGE_CITY_SPEED_KMH = 22;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Estimates delivery ETA in minutes from distance remaining, with a minimum of 2 minutes.
 */
export function calculateEtaMinutes(distanceKm: number, prepBufferMinutes = 0): number {
  const travelMinutes = (distanceKm / AVERAGE_CITY_SPEED_KMH) * 60;
  return Math.max(2, Math.ceil(travelMinutes + prepBufferMinutes));
}
