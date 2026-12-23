import { CheckCircle2, Clock, Database, Monitor, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { BrandMark } from '@/components/common/BrandMark';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { useSystemHealth } from '@/hooks/useSystemHealth';
import { API_BASE_URL } from '@/services/apiClient';
import type { ComponentConnectivity } from '@/types/health';

function mapConnectivityToBadge(status: ComponentConnectivity): {
  label: string;
  variant: 'connected' | 'disconnected' | 'warning' | 'checking';
} {
  switch (status) {
    case 'CONNECTED':
      return { label: 'Connected', variant: 'connected' };
    case 'DISCONNECTED':
      return { label: 'Disconnected', variant: 'disconnected' };
    case 'UNAVAILABLE':
      return { label: 'Unavailable', variant: 'warning' };
    case 'CHECKING':
    default:
      return { label: 'Checking...', variant: 'checking' };
  }
}

function formatTimestamp(isoString: string | null): string {
  if (!isoString) {
    return 'Not yet checked';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(parsed);
}

export function SystemStatusPage() {
  const { health, refresh } = useSystemHealth();

  const backendBadge = mapConnectivityToBadge(health.backendStatus);
  const databaseBadge = mapConnectivityToBadge(health.databaseStatus);

  const overallBadge = health.isLoading
    ? { label: 'Verifying Services', variant: 'checking' as const }
    : health.backendStatus === 'CONNECTED' && health.databaseStatus === 'CONNECTED'
      ? { label: 'All Systems Operational', variant: 'connected' as const }
      : health.errorKind === 'DATABASE_ERROR'
        ? { label: 'Database Disconnected', variant: 'disconnected' as const }
        : { label: 'Backend Disconnected', variant: 'disconnected' as const };

  return (
    <AppLayout>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-2xl border border-navy-800 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white shadow-elevated sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-3">
                <BrandMark className="h-11 w-11 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">
                    Team Tech Titans
                  </p>
                  <StatusBadge
                    variant={overallBadge.variant}
                    label={overallBadge.label}
                    className="mt-1 border-white/20 bg-white/10 text-white"
                  />
                </div>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                AI-Powered Prep &amp; Deploy Portal
              </h1>
              <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                Enterprise platform that prepares associates for client account requirements,
                identifies skill gaps, conducts intelligent evaluations, and determines deployment
                readiness. This status view verifies live connectivity across the Phase 0
                application stack.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
              <Button
                variant="teal"
                size="lg"
                onClick={() => void refresh()}
                disabled={health.isLoading}
                data-testid="refresh-status-btn"
                className="w-full sm:w-auto"
              >
                <RefreshCw
                  className={`h-4 w-4 ${health.isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {health.isLoading ? 'Refreshing...' : 'Refresh Status'}
              </Button>
              <div className="flex items-center gap-2 text-xs text-slate-300" data-testid="last-checked">
                <Clock className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
                <span>Last checked: {formatTimestamp(health.lastCheckedAt)}</span>
              </div>
            </div>
          </div>
        </section>

        {health.isLoading && (
          <LoadingIndicator label="Checking backend API and database connectivity..." />
        )}

        {!health.isLoading && health.errorKind === 'BACKEND_UNAVAILABLE' && (
          <ErrorState
            variant="backend"
            title="Backend service unavailable"
            description={
              health.errorMessage ??
              'Unable to connect to the backend health endpoint. Verify that the Spring Boot server is running.'
            }
            onRetry={() => void refresh()}
            retryDisabled={health.isLoading}
          />
        )}

        {!health.isLoading && health.errorKind === 'DATABASE_ERROR' && (
          <ErrorState
            variant="database"
            title="Database connectivity failure"
            description={
              health.errorMessage ??
              'The backend responded, but the live database connectivity check failed.'
            }
            onRetry={() => void refresh()}
            retryDisabled={health.isLoading}
          />
        )}

        <section
          aria-label="Service connectivity status"
          aria-busy={health.isLoading}
          className="grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          <Card data-testid="status-frontend" className="border-t-4 border-t-blue-600">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
                  <Monitor className="h-5 w-5" aria-hidden="true" />
                </div>
                <StatusBadge variant="connected" label="Active" />
              </div>
              <CardTitle className="pt-3">Frontend Application</CardTitle>
              <CardDescription>React · TypeScript · Vite</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Client interface is loaded and serving the Phase 0 system status view.</p>
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                API base: <span className="break-all font-mono">{API_BASE_URL}</span>
              </p>
            </CardContent>
          </Card>

          <Card data-testid="status-backend" className="border-t-4 border-t-navy-900">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-lg bg-slate-100 p-2.5 text-navy-900">
                  <Server className="h-5 w-5" aria-hidden="true" />
                </div>
                <StatusBadge variant={backendBadge.variant} label={backendBadge.label} />
              </div>
              <CardTitle className="pt-3">Backend API</CardTitle>
              <CardDescription>Spring Boot 3 · Java 17 target</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {health.isLoading ? (
                <div className="space-y-2" aria-hidden="true">
                  <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200" />
                </div>
              ) : health.backendStatus === 'CONNECTED' ? (
                <>
                  <p>REST API responded from the live health endpoint.</p>
                  <p className="text-xs font-medium text-slate-600">
                    HTTP status: <span className="font-mono">{health.httpStatus ?? 200}</span>
                  </p>
                </>
              ) : (
                <>
                  <p>Unable to confirm backend availability from the health check endpoint.</p>
                  <p className="text-xs font-medium text-red-700">
                    {health.httpStatus ? `HTTP status: ${health.httpStatus}` : 'Network or server unreachable'}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card data-testid="status-database" className="border-t-4 border-t-teal-600">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-lg bg-teal-50 p-2.5 text-teal-700">
                  <Database className="h-5 w-5" aria-hidden="true" />
                </div>
                <StatusBadge variant={databaseBadge.variant} label={databaseBadge.label} />
              </div>
              <CardTitle className="pt-3">Database Storage</CardTitle>
              <CardDescription>Supabase PostgreSQL (Dev) · Isolated DB (Tests)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {health.isLoading ? (
                <div className="space-y-2" aria-hidden="true">
                  <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                </div>
              ) : health.databaseStatus === 'CONNECTED' ? (
                <>
                  <p>Live connectivity query succeeded against the configured database.</p>
                  <p className="text-xs font-medium text-slate-600">
                    Probe result: <span className="font-mono">CONNECTED</span>
                  </p>
                </>
              ) : health.databaseStatus === 'DISCONNECTED' ? (
                <>
                  <p>The backend reported that the database connectivity check failed.</p>
                  <p className="text-xs font-medium text-red-700">
                    Probe result: <span className="font-mono">DISCONNECTED</span>
                  </p>
                </>
              ) : (
                <>
                  <p>Database status cannot be verified while the backend is unreachable.</p>
                  <p className="text-xs font-medium text-amber-800">
                    Probe result: <span className="font-mono">UNAVAILABLE</span>
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-navy-900">
              <ShieldCheck className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <CardTitle className="text-base">Foundation Scope &amp; Diagnostics</CardTitle>
            </div>
            <CardDescription>
              Diagnostic values reflect real responses from GET /api/v1/health.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Application
                </dt>
                <dd className="mt-1 font-semibold text-navy-900">{health.applicationName}</dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Health Endpoint
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-navy-900">
                  GET /api/v1/health
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Server Timestamp
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-navy-900" data-testid="server-timestamp">
                  {health.serverTimestamp ?? 'Unavailable'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Current Phase
                </dt>
                <dd className="mt-1 font-semibold text-navy-900">Phase 0 — Project Setup</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
