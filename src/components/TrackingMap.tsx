import React, {useEffect, useMemo, useRef} from 'react';
import {Platform, StyleSheet, Text, View} from 'react-native';
import MapView, {
  AnimatedRegion,
  Marker,
  MarkerAnimated,
  Polyline,
  PROVIDER_GOOGLE,
} from 'react-native-maps';

import {appConfig, hasGoogleMapsApiKey} from '../config/appConfig';
import type {CoordinatePoint} from '../types/tracking';
import {getMapRegion} from '../utils/geo';
import {buildRoutePolyline} from '../utils/pathBuffer';

type Props = {
  currentLocation: CoordinatePoint | null;
  destination: {
    latitude: number;
    longitude: number;
  };
  path: CoordinatePoint[];
  statusLabel: string;
  emptyLabel: string;
};

export function TrackingMap({
  currentLocation,
  destination,
  path,
  statusLabel,
  emptyLabel,
}: Props) {
  const mapRef = useRef<MapView | null>(null);
  const markerRef = useRef<any>(null);
  const initialMarkerPoint = currentLocation ?? {
    ...destination,
    timestamp: new Date().toISOString(),
  };

  const animatedCoordinate = useRef(
    new AnimatedRegion({
      latitude: initialMarkerPoint.latitude,
      longitude: initialMarkerPoint.longitude,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;

  const routeCoordinates = useMemo(
    () => buildRoutePolyline(path, currentLocation, destination),
    [currentLocation, destination, path],
  );

  const mapProvider =
    Platform.OS === 'ios' ? (hasGoogleMapsApiKey() ? PROVIDER_GOOGLE : undefined) : PROVIDER_GOOGLE;

  useEffect(() => {
    if (!currentLocation) {
      return;
    }

    const nextAnimatedValue = {
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      latitudeDelta: 0,
      longitudeDelta: 0,
    };

    if (Platform.OS === 'android' && markerRef.current?.animateMarkerToCoordinate) {
      markerRef.current.animateMarkerToCoordinate(currentLocation, appConfig.tracking.markerAnimationDurationMs);
      (animatedCoordinate as any).setValue(nextAnimatedValue);
      return;
    }

    (animatedCoordinate as any)
      .timing({
        ...nextAnimatedValue,
        duration: appConfig.tracking.markerAnimationDurationMs,
        useNativeDriver: false,
      })
      .start();
  }, [animatedCoordinate, currentLocation]);

  useEffect(() => {
    const cameraPoints = currentLocation
      ? [...routeCoordinates, currentLocation]
      : routeCoordinates;

    if (!mapRef.current || cameraPoints.length === 0) {
      return;
    }

    if (cameraPoints.length === 1) {
      mapRef.current.animateToRegion(getMapRegion(cameraPoints, destination), 500);
      return;
    }

    mapRef.current.fitToCoordinates(cameraPoints, {
      animated: true,
      edgePadding: {
        top: 80,
        right: 60,
        bottom: 80,
        left: 60,
      },
    });
  }, [currentLocation, destination, routeCoordinates]);

  return (
    <View style={styles.container}>
      <MapView
        ref={map => {
          mapRef.current = map;
        }}
        provider={mapProvider}
        style={StyleSheet.absoluteFill}
        initialRegion={getMapRegion(routeCoordinates, destination)}
        showsCompass
        showsMyLocationButton={false}>
        <MarkerAnimated
          ref={reference => {
            markerRef.current = reference;
          }}
          coordinate={animatedCoordinate as any}
          title="Delivery rider"
          description="Current live position"
          pinColor="#2563EB"
        />
        <Marker coordinate={destination} title="Destination" pinColor="#DC2626" />
        {routeCoordinates.length >= 2 ? (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#2563EB"
            strokeWidth={4}
          />
        ) : null}
      </MapView>

      <View style={styles.statusPill}>
        <Text style={styles.statusText}>{statusLabel}</Text>
      </View>

      {!currentLocation ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{emptyLabel}</Text>
          <Text style={styles.emptySubtitle}>
            The map is centered on the destination until the first valid location arrives.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#D1D5DB',
    borderRadius: 8,
    flex: 1,
    minHeight: 320,
    overflow: 'hidden',
  },
  statusPill: {
    backgroundColor: 'rgba(17, 24, 39, 0.82)',
    borderRadius: 6,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    position: 'absolute',
    top: 12,
  },
  statusText: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 8,
    bottom: 16,
    left: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: 'absolute',
    right: 16,
  },
  emptyTitle: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySubtitle: {
    color: '#4B5563',
    fontSize: 12,
    lineHeight: 18,
  },
});
