import {useCallback, useEffect, useRef, useState} from 'react';
import type {GeoPosition} from 'react-native-geolocation-service';

import {appConfig, isSupabaseConfigured} from '../config/appConfig';
import {
  getCurrentPosition,
  getLocationErrorMessage,
  requestLocationPermission,
  stopLocationWatch,
  watchLocation,
} from '../services/locationService';
import {upsertTrackingSnapshot} from '../services/trackingRepository';
import type {CoordinatePoint, DeliveryTrackingState, TrackingRecord} from '../types/tracking';
import {distanceInMeters, isAccurateEnough} from '../utils/geo';
import {appendPointToBuffer} from '../utils/pathBuffer';

type Params = {
  orderId: string;
  destination: {
    latitude: number;
    longitude: number;
  };
};

const toCoordinatePoint = (position: GeoPosition): CoordinatePoint => ({
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
  accuracy: position.coords.accuracy,
  heading: position.coords.heading,
  speed: position.coords.speed,
  timestamp: new Date(position.timestamp).toISOString(),
});

const INITIAL_STATE: DeliveryTrackingState = {
  lifecycle: 'idle',
  permissionStatus: 'not_requested',
  syncState: 'idle',
  currentLocation: null,
  path: [],
  lastLocationAt: null,
  lastSyncedAt: null,
  error: null,
};

export const useDeliveryTracking = ({orderId, destination}: Params) => {
  const [state, setState] = useState<DeliveryTrackingState>(INITIAL_STATE);

  const watchIdRef = useRef<number | null>(null);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathRef = useRef<CoordinatePoint[]>([]);
  const lastSyncedPointRef = useRef<CoordinatePoint | null>(null);
  const lastSyncedAtRef = useRef<number | null>(null);
  const pendingRecordRef = useRef<TrackingRecord | null>(null);
  const isSyncingRef = useRef(false);

  const clearRetryTimeout = () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
  };

  const flushPendingRecord = useCallback(async () => {
    if (isSyncingRef.current || !pendingRecordRef.current) {
      return;
    }

    if (!isSupabaseConfigured()) {
      setState(previous => ({
        ...previous,
        syncState: 'local_only',
      }));
      return;
    }

    isSyncingRef.current = true;
    const record = pendingRecordRef.current;
    pendingRecordRef.current = null;

    setState(previous => ({
      ...previous,
      syncState: 'syncing',
    }));

    try {
      await upsertTrackingSnapshot(record);
      lastSyncedPointRef.current = record.currentLocation;
      lastSyncedAtRef.current = Date.now();

      setState(previous => ({
        ...previous,
        syncState: 'live',
        lastSyncedAt: new Date().toISOString(),
        error: previous.error?.includes('Supabase') ? null : previous.error,
      }));
    } catch (error) {
      pendingRecordRef.current = record;
      setState(previous => ({
        ...previous,
        syncState: 'error',
        error:
          error instanceof Error
            ? error.message
            : 'Supabase sync failed. The app will retry automatically.',
      }));

      clearRetryTimeout();
      retryTimeoutRef.current = setTimeout(() => {
        flushPendingRecord().catch(() => undefined);
      }, 3000);
    } finally {
      isSyncingRef.current = false;

      if (pendingRecordRef.current) {
        flushPendingRecord().catch(() => undefined);
      }
    }
  }, []);

  const handlePosition = useCallback(
    (position: GeoPosition) => {
      const nextPoint = toCoordinatePoint(position);

      if (
        !isAccurateEnough(
          nextPoint.accuracy,
          appConfig.tracking.maxAcceptedAccuracyMeters,
        )
      ) {
        return;
      }

      const nextPath = appendPointToBuffer(
        pathRef.current,
        nextPoint,
        appConfig.tracking.maxPathPoints,
        appConfig.tracking.minPolylinePointDistanceMeters,
      );

      pathRef.current = nextPath;

      setState(previous => ({
        ...previous,
        lifecycle: 'tracking',
        currentLocation: nextPoint,
        path: nextPath,
        lastLocationAt: nextPoint.timestamp,
        error: null,
      }));

      const now = Date.now();
      const elapsed =
        lastSyncedAtRef.current == null ? Number.MAX_SAFE_INTEGER : now - lastSyncedAtRef.current;
      const movedSinceLastSync =
        lastSyncedPointRef.current == null
          ? Number.MAX_SAFE_INTEGER
          : distanceInMeters(lastSyncedPointRef.current, nextPoint);

      const shouldSync =
        elapsed >= appConfig.tracking.keepAliveIntervalMs ||
        (elapsed >= appConfig.tracking.updateIntervalMs &&
          movedSinceLastSync >= appConfig.tracking.distanceFilterMeters);

      if (!shouldSync) {
        return;
      }

      pendingRecordRef.current = {
        orderId,
        currentLocation: nextPoint,
        path: nextPath,
        destination,
        updatedAt: new Date(now).toISOString(),
      };

      flushPendingRecord().catch(() => undefined);
    },
    [destination, flushPendingRecord, orderId],
  );

  const stopTracking = useCallback(() => {
    stopLocationWatch(watchIdRef.current);
    watchIdRef.current = null;
    clearRetryTimeout();

    setState(previous => ({
      ...previous,
      lifecycle: previous.lifecycle === 'idle' ? 'idle' : 'stopped',
    }));
  }, []);

  const startTracking = useCallback(async () => {
    if (watchIdRef.current != null) {
      return;
    }

    setState(previous => ({
      ...previous,
      lifecycle: 'starting',
      error: null,
    }));

    const permissionStatus = await requestLocationPermission();

    setState(previous => ({
      ...previous,
      permissionStatus,
    }));

    if (permissionStatus !== 'granted') {
      setState(previous => ({
        ...previous,
        lifecycle: 'error',
        error:
          permissionStatus === 'disabled'
            ? 'Location services are disabled on this device.'
            : 'Location permission is required to start tracking.',
      }));
      return;
    }

    try {
      const initialPosition = await getCurrentPosition();
      handlePosition(initialPosition);
    } catch (error) {
      setState(previous => ({
        ...previous,
        lifecycle: 'error',
        error:
          error instanceof Error ? error.message : 'Failed to get the initial location sample.',
      }));
    }

    watchIdRef.current = watchLocation(handlePosition, error => {
      setState(previous => ({
        ...previous,
        lifecycle: 'error',
        error: getLocationErrorMessage(error),
      }));
    });
  }, [handlePosition]);

  useEffect(() => stopTracking, [stopTracking]);

  return {
    ...state,
    startTracking,
    stopTracking,
    isTracking: watchIdRef.current != null,
  };
};
