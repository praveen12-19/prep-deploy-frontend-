import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, RefreshCw } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { AgentStatusBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi, agentActivityApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AgentActivityItem, AssociateSummary } from '@/types/portal';

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

export function AgentActivityPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [selectedAssociateId, setSelectedAssociateId] = useState<string>('');
  const activeAssociateIdRef = useRef<string>(selectedAssociateId);
  activeAssociateIdRef.current = selectedAssociateId;
  const activityKey = CACHE_KEYS.agentActivity(selectedAssociateId);
  const [events, setEvents] = useState<AgentActivityItem[]>(
    () => dataCache.get<AgentActivityItem[]>(CACHE_KEYS.agentActivity('')) ?? [],
  );
  const [associates, setAssociates] = useState<AssociateSummary[]>(
    () => dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES) ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => dataCache.get<AgentActivityItem[]>(CACHE_KEYS.agentActivity('')) === undefined,
  );
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(true);

  const loadEvents = async (silent = false, targetId = selectedAssociateId) => {
    if (!silent) setLoading(true);
    setError(null);
    const key = CACHE_KEYS.agentActivity(targetId);
    try {
      const filterId = targetId ? Number(targetId) : undefined;
      const fresh = await agentActivityApi.list(filterId);
      dataCache.set(key, fresh);
      if (targetId === activeAssociateIdRef.current) setEvents(fresh);
    } catch (err) {
      if (!silent && targetId === activeAssociateIdRef.current) setError(normalizeApiError(err).message);
    } finally {
      if (!silent && targetId === activeAssociateIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    adminApi
      .listAssociates()
      .then((list) => {
        dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, list);
        setAssociates(list);
      })
      .catch(() => undefined);
    return dataCache.subscribe(CACHE_KEYS.ADMIN_ASSOCIATES, () => {
      const updated = dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES);
      if (updated !== undefined) setAssociates(updated);
    });
  }, [isAdmin]);

  useEffect(() => {
    const cached = dataCache.get<AgentActivityItem[]>(activityKey);
    if (cached !== undefined) {
      setEvents(cached);
      setLoading(false);
      void loadEvents(true, selectedAssociateId);
    } else {
      setEvents([]);
      void loadEvents(false, selectedAssociateId);
    }
    return dataCache.subscribe(activityKey, () => {
      const updated = dataCache.get<AgentActivityItem[]>(activityKey);
      if (updated !== undefined) {
        setEvents(updated);
        setLoading(false);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAssociateId, activityKey]);

  useEffect(() => {
    if (!polling) return;
    const id = window.setInterval(() => {
      void loadEvents(true, selectedAssociateId);
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polling, selectedAssociateId]);

  return (
    <PortalLayout
      title="Live Agent Activity Monitor"
      subtitle="Real persisted application-level agent orchestration events"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant={polling ? 'teal' : 'outline'}
            size="sm"
            onClick={() => setPolling((p) => !p)}
          >
            {polling ? 'Live Polling: ON' : 'Live Polling: PAUSED'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadEvents(events.length > 0)}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <Card className="border-l-4 border-l-blue-600 bg-blue-50/40">
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-700 sm:text-sm">
              <strong>Architecture note:</strong> Events reflect actual Spring Boot{' '}
              <span className="font-mono text-xs">AgentOrchestratorService</span> handoffs persisted
              in the database — no simulated timers or hardcoded logs.
            </div>
            {isAdmin && (
              <select
                aria-label="Filter by associate"
                value={selectedAssociateId}
                onChange={(e) => setSelectedAssociateId(e.target.value)}
                className="h-9 rounded-lg border border-input bg-white px-3 text-xs"
              >
                <option value="">All Associates &amp; Accounts</option>
                {associates.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.fullName} ({a.employeeId})
                  </option>
                ))}
              </select>
            )}
          </CardContent>
        </Card>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingIndicator label="Loading agent execution timeline..." />
        ) : events.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Bot className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-semibold text-navy-900">No agent activities recorded yet</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Events appear automatically as soon as client accounts are configured, associates
                are assigned, and skill profiling, learning, interview, or assessment workflows run.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3" data-testid="agent-activity-list">
            {events.map((ev) => (
              <Card key={ev.id} className="transition hover:border-blue-300">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-700">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-navy-900">
                          {ev.sourceAgent || 'System'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-800">
                          {ev.agentName}
                        </span>
                        {ev.targetAgent && ev.targetAgent !== ev.agentName && (
                          <>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-800">
                              {ev.targetAgent}
                            </span>
                          </>
                        )}
                      </div>
                      <CardTitle className="text-base">{ev.actionPerformed}</CardTitle>
                      <CardDescription className="text-xs">
                        {formatTime(ev.updatedAt)}
                        {ev.associateName ? ` · Associate: ${ev.associateName}` : ''}
                        {ev.clientAccountName ? ` · Account: ${ev.clientAccountName}` : ''}
                      </CardDescription>
                    </div>
                    <AgentStatusBadge status={ev.status} />
                  </div>
                </CardHeader>
                <CardContent className="pt-1 text-sm text-slate-700">
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed">
                    {ev.outputSummary}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
