import type {LatLng} from 'react-native-maps';

const PLACEHOLDER_SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
const PLACEHOLDER_SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
const PLACEHOLDER_GOOGLE_MAPS_KEY = 'YOUR_ANDROID_AND_IOS_GOOGLE_MAPS_SDK_KEY';

export const appConfig = {
  supabaseUrl: PLACEHOLDER_SUPABASE_URL,
  supabaseAnonKey: PLACEHOLDER_SUPABASE_ANON_KEY,
  googleMapsApiKey: PLACEHOLDER_GOOGLE_MAPS_KEY,
  defaultOrderId: 'order-demo-1001',
  defaultDestination: {
    latitude: 12.97194,
    longitude: 77.64115,
  } satisfies LatLng,
  defaultMapCenter: {
    latitude: 12.96984,
    longitude: 77.6376,
  } satisfies LatLng,
  tracking: {
    updateIntervalMs: 10000,
    keepAliveIntervalMs: 30000,
    distanceFilterMeters: 20,
    minPolylinePointDistanceMeters: 3,
    maxPathPoints: 5,
    maxAcceptedAccuracyMeters: 50,
    markerAnimationDurationMs: 900,
    staleAfterMs: 45000,
    watchIntervalMs: 10000,
    fastestIntervalMs: 5000,
  },
};

const isPlaceholder = (value: string, placeholder: string) =>
  !value || value.trim() === '' || value.trim() === placeholder;

export const isSupabaseConfigured = () =>
  !isPlaceholder(appConfig.supabaseUrl, PLACEHOLDER_SUPABASE_URL) &&
  !isPlaceholder(appConfig.supabaseAnonKey, PLACEHOLDER_SUPABASE_ANON_KEY);

export const hasGoogleMapsApiKey = () =>
  !isPlaceholder(appConfig.googleMapsApiKey, PLACEHOLDER_GOOGLE_MAPS_KEY);

export const getSetupMessages = () => {
  const messages: string[] = [];

  if (!isSupabaseConfigured()) {
    messages.push(
      'Add your Supabase URL and anon key in src/config/appConfig.ts before testing realtime sync.',
    );
  }

  if (!hasGoogleMapsApiKey()) {
    messages.push(
      'Add your Google Maps SDK key in src/config/appConfig.ts, android/app/src/main/res/values/google_maps_api.xml, and ios/RealTimeDeliveryTracking/Info.plist.',
    );
  }

  messages.push(
    'This build assumes authenticated Supabase users because the SQL enables RLS-protected reads and writes.',
  );

  return messages;
};
