import type {LatLng, Region} from 'react-native-maps';

const EARTH_RADIUS_METERS = 6371000;

export const distanceInMeters = (from: LatLng, to: LatLng) => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(to.latitude - from.latitude);
  const deltaLongitude = toRadians(to.longitude - from.longitude);
  const startLatitude = toRadians(from.latitude);
  const endLatitude = toRadians(to.latitude);

  const haversine =
    Math.sin(deltaLatitude / 2) * Math.sin(deltaLatitude / 2) +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(deltaLongitude / 2) *
      Math.sin(deltaLongitude / 2);

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const isAccurateEnough = (accuracy: number | null | undefined, maxAccuracyMeters: number) =>
  accuracy == null || accuracy <= maxAccuracyMeters;

export const areCoordinatesNearlyEqual = (from: LatLng, to: LatLng, thresholdMeters = 2) =>
  distanceInMeters(from, to) <= thresholdMeters;

export const getMapRegion = (points: LatLng[], fallback: LatLng): Region => {
  const relevantPoints = points.length > 0 ? points : [fallback];
  const latitudes = relevantPoints.map(point => point.latitude);
  const longitudes = relevantPoints.map(point => point.longitude);

  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);

  const latitudeDelta = Math.max((maxLatitude - minLatitude) * 1.6, 0.01);
  const longitudeDelta = Math.max((maxLongitude - minLongitude) * 1.6, 0.01);

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta,
    longitudeDelta,
  };
};
