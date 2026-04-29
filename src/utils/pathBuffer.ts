import type {LatLng} from 'react-native-maps';

import type {CoordinatePoint} from '../types/tracking';
import {areCoordinatesNearlyEqual} from './geo';

export const appendPointToBuffer = (
  path: CoordinatePoint[],
  nextPoint: CoordinatePoint,
  maxPoints: number,
  dedupeThresholdMeters: number,
) => {
  if (path.length === 0) {
    return [nextPoint];
  }

  const lastPoint = path[path.length - 1];

  if (areCoordinatesNearlyEqual(lastPoint, nextPoint, dedupeThresholdMeters)) {
    return [...path.slice(0, -1), nextPoint];
  }

  return [...path, nextPoint].slice(-maxPoints);
};

export const buildRoutePolyline = (
  path: CoordinatePoint[],
  currentLocation: CoordinatePoint | null,
  destination: LatLng,
) => {
  const points: LatLng[] = [];

  path.forEach(point => {
    const previous = points[points.length - 1];

    if (!previous || !areCoordinatesNearlyEqual(previous, point, 2)) {
      points.push({
        latitude: point.latitude,
        longitude: point.longitude,
      });
    }
  });

  if (currentLocation) {
    const previous = points[points.length - 1];

    if (!previous || !areCoordinatesNearlyEqual(previous, currentLocation, 2)) {
      points.push({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      });
    }
  }

  const previous = points[points.length - 1];

  if (!previous || !areCoordinatesNearlyEqual(previous, destination, 2)) {
    points.push(destination);
  }

  return points;
};
