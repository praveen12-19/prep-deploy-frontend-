import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSystemHealth } from '@/services/healthService';
import type { SystemHealthState } from '@/types/health';

const INITIAL_STATE: SystemHealthState = {
  isLoading: true,
  hasChecked: false,
  applicationName: 'Prep & Deploy Portal',
  backendStatus: 'CHECKING',
  databaseStatus: 'CHECKING',
  lastCheckedAt: null,
  serverTimestamp: null,
  httpStatus: null,
  errorKind: null,
  errorMessage: null,
};

export function useSystemHealth() {
  const [state, setState] = useState<SystemHealthState>(INITIAL_STATE);
  const requestIdRef = useRef(0);

  const checkHealth = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;

    setState((prev) => ({
      ...prev,
      isLoading: true,
      backendStatus: 'CHECKING',
      databaseStatus: 'CHECKING',
      errorKind: null,
      errorMessage: null,
    }));

    const result = await fetchSystemHealth();

    if (currentRequestId !== requestIdRef.current) {
      return;
    }

    if (result.ok && result.payload) {
      setState({
        isLoading: false,
        hasChecked: true,
        applicationName: result.payload.application,
        backendStatus: 'CONNECTED',
        databaseStatus: 'CONNECTED',
        lastCheckedAt: result.checkedAt,
        serverTimestamp: result.payload.timestamp,
        httpStatus: result.httpStatus,
        errorKind: null,
        errorMessage: null,
      });
      return;
    }

    if (result.errorKind === 'DATABASE_ERROR') {
      setState({
        isLoading: false,
        hasChecked: true,
        applicationName: result.payload?.application ?? 'Prep & Deploy Portal',
        backendStatus: 'CONNECTED',
        databaseStatus: 'DISCONNECTED',
        lastCheckedAt: result.checkedAt,
        serverTimestamp: result.payload?.timestamp ?? null,
        httpStatus: result.httpStatus,
        errorKind: 'DATABASE_ERROR',
        errorMessage: result.errorMessage,
      });
      return;
    }

    setState({
      isLoading: false,
      hasChecked: true,
      applicationName: 'Prep & Deploy Portal',
      backendStatus: 'DISCONNECTED',
      databaseStatus: 'UNAVAILABLE',
      lastCheckedAt: result.checkedAt,
      serverTimestamp: null,
      httpStatus: result.httpStatus,
      errorKind: 'BACKEND_UNAVAILABLE',
      errorMessage: result.errorMessage,
    });
  }, []);

  useEffect(() => {
    void checkHealth();
    return () => {
      requestIdRef.current += 1;
    };
  }, [checkHealth]);

  return { health: state, refresh: checkHealth };
}
