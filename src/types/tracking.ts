import type {LatLng} from 'react-native-maps';

export type AppMode = 'delivery' | 'customer';
export type TrackingLifecycle = 'idle' | 'starting' | 'tracking' | 'stopped' | 'error';
export type PermissionStatus = 'not_requested' | 'granted' | 'denied' | 'disabled';
export type SyncState = 'idle' | 'local_only' | 'syncing' | 'live' | 'error';
export type FreshnessState = 'waiting' | 'live' | 'stale';

export interface CoordinatePoint extends LatLng {
  timestamp: string;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

export interface TrackingRecord {
  orderId: string;
  currentLocation: CoordinatePoint;
  path: CoordinatePoint[];
  destination: LatLng;
  updatedAt: string;
}

export interface DeliveryTrackingState {
  lifecycle: TrackingLifecycle;
  permissionStatus: PermissionStatus;
  syncState: SyncState;
  currentLocation: CoordinatePoint | null;
  path: CoordinatePoint[];
  lastLocationAt: string | null;
  lastSyncedAt: string | null;
  error: string | null;
}

export interface CustomerTrackingState {
  tracking: TrackingRecord | null;
  freshness: FreshnessState;
  connectionStatus: string;
  error: string | null;
  isLoading: boolean;
}
