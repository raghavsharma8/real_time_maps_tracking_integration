import React, {useMemo, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {ConfigBanner} from '../components/ConfigBanner';
import {ModeSwitch} from '../components/ModeSwitch';
import {appConfig, getSetupMessages} from '../config/appConfig';
import {CustomerTrackingScreen} from './CustomerTrackingScreen';
import {DeliveryTrackingScreen} from './DeliveryTrackingScreen';
import type {AppMode} from '../types/tracking';

export function TrackingDemoScreen() {
  const [mode, setMode] = useState<AppMode>('delivery');
  const [orderId, setOrderId] = useState(appConfig.defaultOrderId);

  const setupMessages = useMemo(() => getSetupMessages(), []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}>
      <View style={styles.container}>
        <ConfigBanner messages={setupMessages} />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Real-Time Delivery Tracking</Text>
            <Text style={styles.title}>Low-cost live tracking with Supabase Realtime</Text>
            <Text style={styles.subtitle}>
              Use the same order ID on the rider and customer devices to watch updates move across in realtime.
            </Text>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Active Order</Text>
            <TextInput
              value={orderId}
              onChangeText={setOrderId}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="order-demo-1001"
              placeholderTextColor="#98A2B3"
            />
            <Text style={styles.helperText}>
              Destination seed: {appConfig.defaultDestination.latitude.toFixed(5)},{' '}
              {appConfig.defaultDestination.longitude.toFixed(5)}
            </Text>
          </View>

          <ModeSwitch value={mode} onChange={setMode} />

          <View style={styles.surface}>
            {mode === 'delivery' ? (
              <DeliveryTrackingScreen
                orderId={orderId}
                destination={appConfig.defaultDestination}
              />
            ) : (
              <CustomerTrackingScreen
                orderId={orderId}
                fallbackDestination={appConfig.defaultDestination}
              />
            )}
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    backgroundColor: '#F3F4F6',
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 16,
    paddingBottom: 24,
  },
  header: {
    gap: 6,
  },
  eyebrow: {
    color: '#475467',
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 31,
  },
  subtitle: {
    color: '#475467',
    fontSize: 14,
    lineHeight: 21,
  },
  panel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    gap: 10,
    padding: 14,
  },
  panelTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D0D5DD',
    borderRadius: 8,
    borderWidth: 1,
    color: '#111827',
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  helperText: {
    color: '#667085',
    fontSize: 12,
    lineHeight: 18,
  },
  surface: {
    minHeight: 560,
  },
});
