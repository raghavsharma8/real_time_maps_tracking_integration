import {useEffect, useState} from 'react';

import {appConfig, isSupabaseConfigured} from '../config/appConfig';
import {fetchTrackingSnapshot, subscribeToTracking} from '../services/trackingRepository';
import type {CustomerTrackingState, FreshnessState, TrackingRecord} from '../types/tracking';
import {getFreshnessState} from '../utils/time';

export const useCustomerTracking = (orderId: string) => {
  const [tracking, setTracking] = useState<TrackingRecord | null>(null);
  const [connectionStatus, setConnectionStatus] = useState('idle');
  const [freshness, setFreshness] = useState<FreshnessState>('waiting');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    if (!isSupabaseConfigured()) {
      setConnectionStatus('config_required');
      setIsLoading(false);
      setFreshness('waiting');
      return undefined;
    }

    const loadSnapshot = async () => {
      setIsLoading(true);
      setConnectionStatus('connecting');
      setError(null);

      try {
        const snapshot = await fetchTrackingSnapshot(orderId);

        if (!isMounted) {
          return;
        }

        setTracking(snapshot);
        setFreshness(getFreshnessState(snapshot?.updatedAt ?? null, appConfig.tracking.staleAfterMs));
      } catch (loadError) {
        if (!isMounted) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : 'Unable to load tracking data.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSnapshot().catch(loadError => {
      if (!isMounted) {
        return;
      }

      setError(loadError instanceof Error ? loadError.message : 'Unable to load tracking data.');
      setIsLoading(false);
    });

    const unsubscribe = subscribeToTracking(
      orderId,
      nextRecord => {
        if (!isMounted) {
          return;
        }

        setTracking(nextRecord);
        setFreshness(getFreshnessState(nextRecord?.updatedAt ?? null, appConfig.tracking.staleAfterMs));
      },
      status => {
        if (!isMounted) {
          return;
        }

        setConnectionStatus(status.toLowerCase());
      },
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [orderId]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFreshness(getFreshnessState(tracking?.updatedAt ?? null, appConfig.tracking.staleAfterMs));
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [tracking?.updatedAt]);

  const state: CustomerTrackingState = {
    tracking,
    freshness,
    connectionStatus,
    error,
    isLoading,
  };

  return state;
};
