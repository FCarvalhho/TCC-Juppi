import type { Coordinates } from './geo';

export type MapBounds = { west: number; south: number; east: number; north: number };
export type MapPoint = { left: number; top: number };

const toRadians = (degrees: number) => degrees * Math.PI / 180;
const toDegrees = (radians: number) => radians * 180 / Math.PI;
const mercatorY = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + toRadians(latitude) / 2));
const latitudeFromY = (y: number) => toDegrees(2 * Math.atan(Math.exp(y)) - Math.PI / 2);

export function mapViewport(venue: Coordinates, user: Coordinates | null, width: number, height: number) {
  const venueX = toRadians(venue.longitude);
  const venueY = mercatorY(venue.latitude);
  // A prévia externa recebe apenas uma região aproximada do celular (~1 km).
  const approximateUser = user ? {
    latitude: Math.round(user.latitude * 100) / 100,
    longitude: Math.round(user.longitude * 100) / 100,
  } : null;
  const userX = approximateUser ? toRadians(approximateUser.longitude) : venueX;
  const userY = approximateUser ? mercatorY(approximateUser.latitude) : venueY;
  const aspect = width / height;
  const spanX = Math.max(toRadians(0.012), Math.abs(venueX - userX) / 0.65, Math.abs(venueY - userY) * aspect / 0.65);
  const spanY = spanX / aspect;
  const centerX = (venueX + userX) / 2;
  const centerY = (venueY + userY) / 2;
  const westX = centerX - spanX / 2;
  const northY = centerY + spanY / 2;
  const point = (x: number, y: number): MapPoint => ({
    left: (x - westX) / spanX * width,
    top: (northY - y) / spanY * height,
  });

  return {
    bounds: {
      west: toDegrees(westX), south: latitudeFromY(centerY - spanY / 2),
      east: toDegrees(centerX + spanX / 2), north: latitudeFromY(northY),
    } satisfies MapBounds,
    venuePoint: point(venueX, venueY),
    userPoint: user ? point(toRadians(user.longitude), mercatorY(user.latitude)) : null,
  };
}
