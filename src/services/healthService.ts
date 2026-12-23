import { normalizeApiError } from '@/lib/apiError';
import { apiClient } from '@/services/apiClient';
import type { HealthCheckResponse } from '@/types/health';

export interface HealthCheckResult {
  ok: boolean;
  httpStatus: number | null;
  payload: HealthCheckResponse | null;
  errorKind: 'BACKEND_UNAVAILABLE' | 'DATABASE_ERROR' | null;
  errorMessage: string | null;
  checkedAt: string;
}

function isHealthPayload(value: unknown): value is HealthCheckResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.status === 'UP' || candidate.status === 'DOWN') &&
    typeof candidate.application === 'string' &&
    (candidate.database === 'CONNECTED' || candidate.database === 'DISCONNECTED') &&
    typeof candidate.timestamp === 'string'
  );
}

export async function fetchSystemHealth(signal?: AbortSignal): Promise<HealthCheckResult> {
  const checkedAt = new Date().toISOString();

  try {
    const response = await apiClient.get<HealthCheckResponse>('/health', { signal });
    const data = response.data;

    if (!isHealthPayload(data)) {
      return {
        ok: false,
        httpStatus: response.status,
        payload: null,
        errorKind: 'BACKEND_UNAVAILABLE',
        errorMessage: 'The backend returned an unexpected health response format.',
        checkedAt,
      };
    }

    if (data.status === 'UP' && data.database === 'CONNECTED') {
      return {
        ok: true,
        httpStatus: response.status,
        payload: data,
        errorKind: null,
        errorMessage: null,
        checkedAt,
      };
    }

    return {
      ok: false,
      httpStatus: response.status,
      payload: data,
      errorKind: 'DATABASE_ERROR',
      errorMessage: 'Backend is reachable, but the database connection check failed.',
      checkedAt,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);

    if (isHealthPayload(normalized.data) && normalized.data.database === 'DISCONNECTED') {
      return {
        ok: false,
        httpStatus: normalized.status,
        payload: normalized.data,
        errorKind: 'DATABASE_ERROR',
        errorMessage: 'Backend is reachable, but the database service is currently disconnected.',
        checkedAt,
      };
    }

    return {
      ok: false,
      httpStatus: normalized.status,
      payload: null,
      errorKind: 'BACKEND_UNAVAILABLE',
      errorMessage: normalized.message,
      checkedAt,
    };
  }
}
