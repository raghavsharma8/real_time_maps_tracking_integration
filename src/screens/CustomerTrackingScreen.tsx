import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {TrackingMap} from '../components/TrackingMap';
import {useCustomerTracking} from '../hooks/useCustomerTracking';
import {formatTimestamp} from '../utils/time';

type Props = {
  orderId: string;
  fallbackDestination: {
    latitude: number;
    longitude: number;
  };
};

export function CustomerTrackingScreen({orderId, fallbackDestination}: Props) {
  const customerState = useCustomerTracking(orderId);
  const tracking = customerState.tracking;

  return (
    <View style={styles.container}>
      <View style={styles.metricsRow}>
        <Metric label="Connection" value={customerState.connectionStatus} />
        <Metric label="Freshness" value={customerState.freshness} />
        <Metric
          label="Updated"
          value={formatTimestamp(tracking?.updatedAt ?? null)}
        />
      </View>

      <TrackingMap
        currentLocation={tracking?.currentLocation ?? null}
        destination={tracking?.destination ?? fallbackDestination}
        path={tracking?.path ?? []}
        statusLabel={
          tracking ? `Realtime ${customerState.connectionStatus}` : 'Waiting for first rider write'
        }
        emptyLabel="Customer is waiting for the first live tracking snapshot."
      />

      <View style={styles.footer}>
        <Text style={styles.sectionTitle}>Customer Tracking View</Text>
        <Text style={styles.detailText}>Order ID: {orderId}</Text>
        <Text style={styles.detailText}>
          Polyline strategy: last 5 rider coordinates plus destination.
        </Text>
        <Text style={styles.detailText}>
          Route style: simulated straight-line trail, not turn-by-turn road routing.
        </Text>
        {customerState.isLoading ? (
          <Text style={styles.detailText}>Loading initial snapshot from Supabase.</Text>
        ) : null}
        {customerState.error ? <Text style={styles.errorText}>{customerState.error}</Text> : null}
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
    gap: 6,
    padding: 14,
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
});
