export type ServiceStatus = 'UP' | 'DOWN';
export type DatabaseStatus = 'CONNECTED' | 'DISCONNECTED';

export interface HealthCheckResponse {
  status: ServiceStatus;
  application: string;
  database: DatabaseStatus;
  timestamp: string;
}

export type ComponentConnectivity = 'CONNECTED' | 'DISCONNECTED' | 'CHECKING' | 'UNAVAILABLE';

export type HealthErrorKind = 'BACKEND_UNAVAILABLE' | 'DATABASE_ERROR' | null;

export interface SystemHealthState {
  isLoading: boolean;
  hasChecked: boolean;
  applicationName: string;
  backendStatus: ComponentConnectivity;
  databaseStatus: ComponentConnectivity;
  lastCheckedAt: string | null;
  serverTimestamp: string | null;
  httpStatus: number | null;
  errorKind: HealthErrorKind;
  errorMessage: string | null;
}
