import {PermissionsAndroid, Platform} from 'react-native';
import Geolocation, {
  type GeoError,
  type GeoPosition,
  PositionError,
} from 'react-native-geolocation-service';

import {appConfig} from '../config/appConfig';
import type {PermissionStatus} from '../types/tracking';

export const requestLocationPermission = async (): Promise<PermissionStatus> => {
  if (Platform.OS === 'ios') {
    const result = await Geolocation.requestAuthorization('whenInUse');

    switch (result) {
      case 'granted':
        return 'granted';
      case 'disabled':
        return 'disabled';
      default:
        return 'denied';
    }
  }

  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location access required',
      message: 'Delivery tracking needs live location access while an order is active.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    },
  );

  return granted === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied';
};

export const getCurrentPosition = () =>
  new Promise<GeoPosition>((resolve, reject) => {
    Geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
      distanceFilter: appConfig.tracking.distanceFilterMeters,
      accuracy: {
        android: 'high',
        ios: 'bestForNavigation',
      },
    });
  });

export const watchLocation = (
  onSuccess: (position: GeoPosition) => void,
  onError: (error: GeoError) => void,
) =>
  Geolocation.watchPosition(onSuccess, onError, {
    enableHighAccuracy: true,
    distanceFilter: appConfig.tracking.distanceFilterMeters,
    interval: appConfig.tracking.watchIntervalMs,
    fastestInterval: appConfig.tracking.fastestIntervalMs,
    showLocationDialog: true,
    forceRequestLocation: true,
    accuracy: {
      android: 'high',
      ios: 'bestForNavigation',
    },
  });

export const stopLocationWatch = (watchId: number | null) => {
  if (watchId != null) {
    Geolocation.clearWatch(watchId);
  }

  Geolocation.stopObserving();
};

export const getLocationErrorMessage = (error: GeoError) => {
  switch (error.code) {
    case PositionError.PERMISSION_DENIED:
      return 'Location permission was denied.';
    case PositionError.POSITION_UNAVAILABLE:
      return 'Location is currently unavailable.';
    case PositionError.TIMEOUT:
      return 'Location request timed out.';
    case PositionError.SETTINGS_NOT_SATISFIED:
      return 'Enable high-accuracy location on the device to continue tracking.';
    case PositionError.PLAY_SERVICE_NOT_AVAILABLE:
      return 'Google Play Services is unavailable on this device.';
    default:
      return error.message || 'Unable to read device location.';
  }
};
