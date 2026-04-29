/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-maps', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  const createMockComponent = () =>
    ReactModule.forwardRef((props: any, ref: any) => {
      ReactModule.useImperativeHandle(ref, () => ({
        animateMarkerToCoordinate: jest.fn(),
        animateToRegion: jest.fn(),
        fitToCoordinates: jest.fn(),
      }));

      return ReactModule.createElement(View, props, props.children);
    });

  class AnimatedRegion {
    setValue() {}

    timing() {
      return {
        start: jest.fn(),
      };
    }
  }

  const MockMapComponent = createMockComponent();

  return {
    __esModule: true,
    default: MockMapComponent,
    Marker: MockMapComponent,
    MarkerAnimated: MockMapComponent,
    Polyline: MockMapComponent,
    AnimatedRegion,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('react-native-geolocation-service', () => ({
  __esModule: true,
  default: {
    requestAuthorization: jest.fn().mockResolvedValue('granted'),
    getCurrentPosition: jest.fn(),
    watchPosition: jest.fn().mockReturnValue(1),
    clearWatch: jest.fn(),
    stopObserving: jest.fn(),
  },
  PositionError: {
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
    PLAY_SERVICE_NOT_AVAILABLE: 4,
    SETTINGS_NOT_SATISFIED: 5,
    INTERNAL_ERROR: -1,
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    __esModule: true,
    SafeAreaProvider: ({children}: {children: React.ReactNode}) =>
      ReactModule.createElement(View, null, children),
  };
});

test('renders correctly', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<App />);
  });

  expect(JSON.stringify(tree!.toJSON())).toContain('Real-Time Delivery Tracking');
});
