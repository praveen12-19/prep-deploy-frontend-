import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, FileBarChart2, TrendingUp } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ReadinessStatusBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AssociateSummary, ReadinessReport } from '@/types/portal';

export function ReadinessReportPage() {
  const { user } = useAuth();
  const { associateId } = useParams();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  const reportKey = isAdmin ? (associateId ? CACHE_KEYS.report(associateId) : null) : CACHE_KEYS.report('me');

  const [associates, setAssociates] = useState<AssociateSummary[]>(
    () => (isAdmin ? dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES) ?? [] : []),
  );
  const [report, setReport] = useState<ReadinessReport | null>(
    () => (reportKey ? dataCache.get<ReadinessReport | null>(reportKey) ?? null : null),
  );
  const [loading, setLoading] = useState<boolean>(
    () => Boolean(reportKey) && dataCache.get<ReadinessReport | null>(reportKey!) === undefined,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const cached = dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES);
    if (cached && cached.length > 0 && !associateId) {
      navigate(`/admin/reports/${cached[0].id}`, { replace: true });
    }
    adminApi
      .listAssociates()
      .then((list) => {
        dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, list);
        setAssociates(list);
        if (!associateId && list.length > 0) {
          navigate(`/admin/reports/${list[0].id}`, { replace: true });
        }
      })
      .catch(() => undefined);
    return dataCache.subscribe(CACHE_KEYS.ADMIN_ASSOCIATES, () => {
      const updated = dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES);
      if (updated !== undefined) setAssociates(updated);
    });
  }, [isAdmin, associateId, navigate]);

  useEffect(() => {
    if (!reportKey) {
      setReport(null);
      setLoading(false);
      setError(null);
      return;
    }
    let active = true;
    const cached = dataCache.get<ReadinessReport | null>(reportKey);
    const hasCache = cached !== undefined;
    if (hasCache) {
      setReport(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    const req = isAdmin
      ? reportsApi.getAssociateReport(Number(associateId))
      : reportsApi.getMyReport();

    req
      .then((data) => {
        dataCache.set(reportKey, data);
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active && !hasCache) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (active && !hasCache) setLoading(false);
      });

    const unsub = dataCache.subscribe(reportKey, () => {
      const updated = dataCache.get<ReadinessReport | null>(reportKey);
      if (updated !== undefined && active) {
        setReport(updated);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [isAdmin, associateId, reportKey]);

  const techChartData = report?.latestReadiness
    ? Object.entries(report.latestReadiness.technologyScores).map(([tech, score]) => ({
        tech,
        score,
      }))
    : [];

  const historyChartData = (report?.readinessHistory ?? [])
    .filter((h) => h.finalReadinessScore != null)
    .map((h) => ({
      version: `v${h.versionNumber}${h.improvementCycle > 0 ? ` (C${h.improvementCycle})` : ''}`,
      score: h.finalReadinessScore,
    }));

  const firstFinal = historyChartData.length > 0 ? historyChartData[0].score : null;
  const latestFinal =
    historyChartData.length > 0 ? historyChartData[historyChartData.length - 1].score : null;

  return (
    <PortalLayout
      title="Readiness Report"
      subtitle="Reporting Agent — consolidated readiness metrics, charts, and improvement history"
      actions={
        isAdmin && associates.length > 0 ? (
          <select
            aria-label="Select associate report"
            value={associateId ?? ''}
            onChange={(e) => navigate(`/admin/reports/${e.target.value}`)}
            className="h-9 rounded-lg border border-input bg-white px-3 text-xs"
          >
            {associates.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.fullName} ({a.employeeId})
              </option>
            ))}
          </select>
        ) : undefined
      }
    >
      {loading && <LoadingIndicator label="Compiling readiness report..." />}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && !report && (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <FileBarChart2 className="mb-3 h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-navy-900">Select an associate to view their report.</p>
          </CardContent>
        </Card>
      )}

      {!loading && report && (
        <div className="space-y-6" data-testid="readiness-report">
          <Card className="border-t-4 border-t-navy-900">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-xl">{report.associateName}</CardTitle>
                  <CardDescription>
                    {report.employeeId}
                    {report.clientAccount ? ` · ${report.clientAccount.name}` : ' · No account assigned'}
                  </CardDescription>
                </div>
                <ReadinessStatusBadge
                  status={report.latestReadiness?.status ?? 'NOT_EVALUATED'}
                  escalated={report.trainerEscalationRequired}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-lg bg-slate-50 p-3.5 text-sm text-slate-800">{report.summaryText}</p>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs text-muted-foreground">Final Readiness</p>
                  <p className="mt-1 text-2xl font-bold text-navy-900">
                    {report.latestReadiness?.finalReadinessScore != null
                      ? `${report.latestReadiness.finalReadinessScore}%`
                      : 'Not Evaluated'}
                  </p>
                </div>
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs text-muted-foreground">Required Cutoff</p>
                  <p className="mt-1 text-2xl font-bold text-blue-700">
                    {report.clientAccount ? `${report.clientAccount.passingScore}%` : '—'}
                  </p>
                </div>
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs text-muted-foreground">Interview Score</p>
                  <p className="mt-1 text-2xl font-bold text-teal-700">
                    {report.latestReadiness?.interviewScore != null
                      ? `${report.latestReadiness.interviewScore}%`
                      : 'Pending'}
                  </p>
                </div>
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs text-muted-foreground">Presentation Score</p>
                  <p className="mt-1 text-2xl font-bold text-slate-800">
                    {report.latestReadiness?.presentationScore != null
                      ? `${report.latestReadiness.presentationScore}%`
                      : 'Pending'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Technology Performance</CardTitle>
                <CardDescription>Latest merged scores (unaffected skills preserved on reassessment).</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {techChartData.length === 0 ? (
                  <p className="pt-20 text-center text-sm text-muted-foreground">
                    Complete the adaptive assessment to view technology scores.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={techChartData} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="tech" interval={0} tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      {report.clientAccount && (
                        <ReferenceLine
                          y={report.clientAccount.passingScore}
                          stroke="#DC2626"
                          strokeDasharray="4 4"
                          label={{ value: 'Cutoff', fill: '#DC2626', fontSize: 11 }}
                        />
                      )}
                      <Bar dataKey="score" fill="#2563EB" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Readiness Progress</CardTitle>
                    <CardDescription>Before-and-after comparison across evaluation cycles.</CardDescription>
                  </div>
                  {firstFinal != null && latestFinal != null && historyChartData.length > 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {firstFinal}% → {latestFinal}%
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="h-72">
                {historyChartData.length === 0 ? (
                  <p className="pt-20 text-center text-sm text-muted-foreground">
                    Final readiness trend appears once all mandatory evaluations are completed.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={historyChartData} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="version" tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      {report.clientAccount && (
                        <ReferenceLine y={report.clientAccount.passingScore} stroke="#DC2626" strokeDasharray="4 4" />
                      )}
                      <Line type="monotone" dataKey="score" stroke="#0D9488" strokeWidth={3} dot={{ r: 5 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-teal-800">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" /> Strengths
                </CardTitle>
              </CardHeader>
              <CardContent>
                {report.strengths.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Not evaluated yet.</p>
                ) : (
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {report.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600" /> Weak Areas
                </CardTitle>
              </CardHeader>
              <CardContent>
                {report.weakAreas.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No active weak areas identified.</p>
                ) : (
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {report.weakAreas.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Recommended Improvements</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {report.recommendedImprovements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
