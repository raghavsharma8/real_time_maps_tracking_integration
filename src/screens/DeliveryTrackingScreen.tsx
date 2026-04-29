import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import {TrackingMap} from '../components/TrackingMap';
import {useDeliveryTracking} from '../hooks/useDeliveryTracking';
import type {CoordinatePoint} from '../types/tracking';
import {formatTimestamp} from '../utils/time';

type Props = {
  orderId: string;
  destination: {
    latitude: number;
    longitude: number;
  };
};

const formatCoordinate = (point: CoordinatePoint | null) => {
  if (!point) {
    return 'Waiting';
  }

  return `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
};

export function DeliveryTrackingScreen({orderId, destination}: Props) {
  const tracking = useDeliveryTracking({orderId, destination});

  return (
    <View style={styles.container}>
      <View style={styles.metricsRow}>
        <Metric label="Lifecycle" value={tracking.lifecycle} />
        <Metric label="Permission" value={tracking.permissionStatus} />
        <Metric label="Sync" value={tracking.syncState} />
      </View>

      <TrackingMap
        currentLocation={tracking.currentLocation}
        destination={destination}
        path={tracking.path}
        statusLabel={`Path buffer ${tracking.path.length}/5`}
        emptyLabel="Start tracking to publish rider movement."
      />

      <View style={styles.footer}>
        <View style={styles.details}>
          <Text style={styles.sectionTitle}>Rider Snapshot</Text>
          <Text style={styles.detailText}>Order ID: {orderId}</Text>
          <Text style={styles.detailText}>Latest: {formatCoordinate(tracking.currentLocation)}</Text>
          <Text style={styles.detailText}>Location time: {formatTimestamp(tracking.lastLocationAt)}</Text>
          <Text style={styles.detailText}>Supabase sync: {formatTimestamp(tracking.lastSyncedAt)}</Text>
          <Text style={styles.detailText}>Write rule: 10s + 20m, with a 30s keepalive.</Text>
          {tracking.error ? <Text style={styles.errorText}>{tracking.error}</Text> : null}
        </View>

        <View style={styles.actions}>
          <Pressable style={[styles.button, styles.primaryButton]} onPress={tracking.startTracking}>
            <Text style={styles.primaryButtonLabel}>Start Tracking</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.secondaryButton]} onPress={tracking.stopTracking}>
            <Text style={styles.secondaryButtonLabel}>Stop Tracking</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Metric({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    flex: 1,
    minHeight: 68,
    padding: 12,
  },
  metricLabel: {
    color: '#6B7280',
    fontSize: 12,
    marginBottom: 6,
  },
  metricValue: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    gap: 14,
    padding: 14,
  },
  details: {
    gap: 6,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  detailText: {
    color: '#475467',
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  primaryButton: {
    backgroundColor: '#111827',
  },
  secondaryButton: {
    backgroundColor: '#E5E7EB',
  },
  primaryButtonLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButtonLabel: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
  },
});
