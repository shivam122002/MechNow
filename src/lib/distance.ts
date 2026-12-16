export function point(value: string) {
  if (!/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(value)) return null;
  const [lat, lng] = value.split(",").map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
export function within(
  query: string,
  location: string,
  coordinates: string,
  radius: number,
) {
  const from = point(query);
  if (!from) return location.toLowerCase().includes(query.toLowerCase());
  const to = point(coordinates);
  if (!to) return false;
  const rad = Math.PI / 180;
  const a =
    Math.sin(((from.lat - to.lat) * rad) / 2) ** 2 +
    Math.cos(from.lat * rad) *
      Math.cos(to.lat * rad) *
      Math.sin(((from.lng - to.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a))) <= radius;
}
