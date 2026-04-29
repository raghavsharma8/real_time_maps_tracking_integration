import type {RealtimeChannel} from '@supabase/supabase-js';

import {supabase} from './supabase';
import type {CoordinatePoint, TrackingRecord} from '../types/tracking';

type TrackingRow = {
  order_id: string;
  current_location: unknown;
  path: unknown;
  destination: unknown;
  updated_at: string;
};

const TRACKING_TABLE = 'tracking';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const parseNumber = (value: unknown) => (typeof value === 'number' ? value : null);

const parseCoordinatePoint = (value: unknown): CoordinatePoint | null => {
  if (!isObject(value)) {
    return null;
  }

  const latitude = parseNumber(value.latitude);
  const longitude = parseNumber(value.longitude);

  if (latitude == null || longitude == null) {
    return null;
  }

  return {
    latitude,
    longitude,
    timestamp: typeof value.timestamp === 'string' ? value.timestamp : new Date().toISOString(),
    accuracy: parseNumber(value.accuracy),
    heading: parseNumber(value.heading),
    speed: parseNumber(value.speed),
  };
};

const parsePath = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(parseCoordinatePoint)
    .filter((point): point is CoordinatePoint => point != null);
};

const parseDestination = (value: unknown) => {
  if (!isObject(value)) {
    return null;
  }

  const latitude = parseNumber(value.latitude);
  const longitude = parseNumber(value.longitude);

  if (latitude == null || longitude == null) {
    return null;
  }

  return {latitude, longitude};
};

const mapRowToTrackingRecord = (row: TrackingRow): TrackingRecord | null => {
  const currentLocation = parseCoordinatePoint(row.current_location);
  const destination = parseDestination(row.destination);

  if (!currentLocation || !destination) {
    return null;
  }

  return {
    orderId: row.order_id,
    currentLocation,
    path: parsePath(row.path),
    destination,
    updatedAt: row.updated_at,
  };
};

const mapTrackingRecordToRow = (record: TrackingRecord) => ({
  order_id: record.orderId,
  current_location: record.currentLocation,
  path: record.path,
  destination: record.destination,
  updated_at: record.updatedAt,
});

export const fetchTrackingSnapshot = async (orderId: string) => {
  if (!supabase) {
    return null;
  }

  const {data, error} = await supabase
    .from(TRACKING_TABLE)
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle<TrackingRow>();

  if (error) {
    throw error;
  }

  return data ? mapRowToTrackingRecord(data) : null;
};

export const upsertTrackingSnapshot = async (record: TrackingRecord) => {
  if (!supabase) {
    return null;
  }

  const {data, error} = await supabase
    .from(TRACKING_TABLE)
    .upsert(mapTrackingRecordToRow(record), {
      onConflict: 'order_id',
    })
    .select('*')
    .single<TrackingRow>();

  if (error) {
    throw error;
  }

  return mapRowToTrackingRecord(data);
};

export const subscribeToTracking = (
  orderId: string,
  onRecord: (record: TrackingRecord | null) => void,
  onStatus?: (status: string) => void,
) => {
  const client = supabase;

  if (!client) {
    return () => undefined;
  }

  const channel: RealtimeChannel = client
    .channel(`tracking:${orderId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TRACKING_TABLE,
        filter: `order_id=eq.${orderId}`,
      },
      payload => {
        if (payload.eventType === 'DELETE') {
          onRecord(null);
          return;
        }

        onRecord(mapRowToTrackingRecord(payload.new as TrackingRow));
      },
    )
    .subscribe(status => {
      onStatus?.(status);
    });

  return () => {
    client.removeChannel(channel).catch(() => undefined);
  };
};
