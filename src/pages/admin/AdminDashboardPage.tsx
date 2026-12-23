import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Briefcase, CheckCircle2, FileBarChart2, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ReadinessStatusBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { adminApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AdminDashboardData } from '@/types/portal';

const BAR_COLORS = ['#0D9488', '#D97706', '#2563EB', '#64748B'];

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(
    () => dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD) ?? null,
  );
  const [loading, setLoading] = useState<boolean>(
    () => !dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD),
  );
  const [error, setError] = useState<string | null>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const fresh = await adminApi.getDashboard();
      dataCache.set(CACHE_KEYS.ADMIN_DASHBOARD, fresh);
      setData(fresh);
    } catch (err) {
      if (!silent) setError(normalizeApiError(err).message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const cached = dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD);
    void load(Boolean(cached));
    // Warm Client Accounts and Associates caches in the background for instant tab switching
    if (!dataCache.get(CACHE_KEYS.ADMIN_ACCOUNTS)) {
      adminApi.listAccounts().then((res) => dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, res)).catch(() => undefined);
    }
    if (!dataCache.get(CACHE_KEYS.ADMIN_ASSOCIATES)) {
      adminApi.listAssociates().then((res) => dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, res)).catch(() => undefined);
    }
    const unsub = dataCache.subscribe(CACHE_KEYS.ADMIN_DASHBOARD, () => {
      const updated = dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD);
      if (updated) setData(updated);
    });
    return unsub;
  }, []);

  return (
    <PortalLayout
      title="Admin Dashboard"
      subtitle="Live overview of associates, client accounts, and deployment readiness"
      actions={
        <Link to="/admin/accounts">
          <Button variant="accent" size="sm">
            Configure Account
          </Button>
        </Link>
      }
    >
      {loading && <LoadingIndicator label="Loading dashboard metrics..." />}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          {data.escalationCount > 0 && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="text-sm font-semibold">Human Trainer Review Required</p>
                  <p className="text-xs text-red-800">
                    {data.escalationCount} associate(s) reached the maximum 2 automatic improvement
                    cycles below the passing cutoff.
                  </p>
                </div>
              </div>
              <Link to="/admin/associates">
                <Button variant="outline" size="sm" className="border-red-300 bg-white text-red-900">
                  Review Associates
                </Button>
              </Link>
            </div>
          )}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card data-testid="kpi-total-associates" className="border-l-4 border-l-navy-900">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium uppercase tracking-wide">
                  Total Associates <Users className="h-4 w-4 text-navy-700" />
                </CardDescription>
                <CardTitle className="text-3xl font-bold">{data.totalAssociates}</CardTitle>
              </CardHeader>
            </Card>
            <Card data-testid="kpi-client-accounts" className="border-l-4 border-l-blue-600">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium uppercase tracking-wide">
                  Client Accounts <Briefcase className="h-4 w-4 text-blue-600" />
                </CardDescription>
                <CardTitle className="text-3xl font-bold">{data.totalClientAccounts}</CardTitle>
              </CardHeader>
            </Card>
            <Card data-testid="kpi-ready-count" className="border-l-4 border-l-teal-600">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium uppercase tracking-wide">
                  Ready for Deployment <CheckCircle2 className="h-4 w-4 text-teal-600" />
                </CardDescription>
                <CardTitle className="text-3xl font-bold">{data.readyForDeploymentCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card data-testid="kpi-needs-improvement" className="border-l-4 border-l-amber-500">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium uppercase tracking-wide">
                  Needs Improvement <AlertTriangle className="h-4 w-4 text-amber-600" />
                </CardDescription>
                <CardTitle className="text-3xl font-bold">{data.needsImprovementCount}</CardTitle>
              </CardHeader>
            </Card>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>Associate Performance</CardTitle>
                <CardDescription>Real-time assignment and latest calculated readiness status.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2.5 pr-4">Associate</th>
                      <th className="py-2.5 pr-4">Assigned Client</th>
                      <th className="py-2.5 pr-4">Readiness Score</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.associates.map((a) => (
                      <tr key={a.id} className="border-b last:border-b-0">
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-navy-900">{a.fullName}</p>
                          <p className="text-xs text-muted-foreground">{a.employeeId}</p>
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {a.assignedAccountName ?? <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-navy-900">
                          {a.latestReadinessScore != null ? `${a.latestReadinessScore}%` : 'Not Evaluated'}
                        </td>
                        <td className="py-3 pr-4">
                          <ReadinessStatusBadge
                            status={a.readinessStatus}
                            escalated={a.trainerEscalationRequired}
                          />
                        </td>
                        <td className="py-3 text-right">
                          <Link to={`/admin/reports/${a.id}`}>
                            <Button variant="outline" size="sm">
                              <FileBarChart2 className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Readiness Distribution</CardTitle>
                <CardDescription>Current status breakdown across associates.</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.readinessDistribution} margin={{ top: 8, right: 8, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="label"
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={48}
                      tick={{ fontSize: 10, fill: '#475569' }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {data.readinessDistribution.map((entry, idx) => (
                        <Cell key={entry.label} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
