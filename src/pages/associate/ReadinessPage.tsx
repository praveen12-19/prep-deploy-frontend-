import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Calculator, FileBarChart2, RefreshCw, TrendingUp } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ReadinessStatusBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { agentActivityApi, associateApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AssociateDashboardData, ReadinessRecord } from '@/types/portal';

export function ReadinessPage() {
  const { showToast } = useToast();
  const [history, setHistory] = useState<ReadinessRecord[]>(
    () => dataCache.get<ReadinessRecord[]>(CACHE_KEYS.ASSOCIATE_READINESS) ?? [],
  );
  const [dashboard, setDashboard] = useState<AssociateDashboardData | null>(
    () => dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) ?? null,
  );
  const [loading, setLoading] = useState<boolean>(
    () =>
      dataCache.get<ReadinessRecord[]>(CACHE_KEYS.ASSOCIATE_READINESS) === undefined ||
      dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) === undefined,
  );
  const [working, setWorking] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [h, d] = await Promise.all([
        associateApi.getReadinessHistory(),
        associateApi.getDashboard(),
      ]);
      dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, h);
      dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d);
      setHistory(h);
      setDashboard(d);
    } catch (err) {
      if (!silent) showToast(normalizeApiError(err).message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const hasCache =
      dataCache.get(CACHE_KEYS.ASSOCIATE_READINESS) !== undefined &&
      dataCache.get(CACHE_KEYS.ASSOCIATE_DASHBOARD) !== undefined;
    void load(hasCache);
    const unsubHistory = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_READINESS, () => {
      const updated = dataCache.get<ReadinessRecord[]>(CACHE_KEYS.ASSOCIATE_READINESS);
      if (updated !== undefined) setHistory(updated);
    });
    const unsubDash = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_DASHBOARD, () => {
      const updated = dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD);
      if (updated !== undefined) setDashboard(updated);
    });
    return () => {
      unsubHistory();
      unsubDash();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRecalculate = async () => {
    setWorking(true);
    try {
      const record = await associateApi.calculateReadiness(false);
      const nextHistory = [...history.filter((h) => h.id !== record.id), record];
      setHistory(nextHistory);
      dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, nextHistory);
      showToast('Readiness score recalculated deterministically.', 'success');
      void Promise.all([
        associateApi.getReadinessHistory().then((h) => dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, h)),
        associateApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d)),
        associateApi.listLearning().then((m) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, m)),
        agentActivityApi.list().then((ev) => dataCache.set(CACHE_KEYS.agentActivity(''), ev)),
        reportsApi.getMyReport().then((r) => dataCache.set(CACHE_KEYS.report('me'), r)),
      ]).catch(() => undefined);
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const latest = history.length > 0 ? history[history.length - 1] : null;
  const previous = history.length > 1 ? history[history.length - 2] : null;

  return (
    <PortalLayout
      title="My Readiness"
      subtitle="Readiness Agent — deterministic weighted scoring and deployment recommendation"
      actions={
        <div className="flex gap-2">
          <Link to="/associate/reports">
            <Button variant="outline" size="sm">
              <FileBarChart2 className="h-4 w-4" />
              Full Report
            </Button>
          </Link>
          <Button variant="accent" size="sm" disabled={working} onClick={() => void handleRecalculate()}>
            <RefreshCw className="h-4 w-4" />
            Recalculate
          </Button>
        </div>
      }
    >
      {loading && <LoadingIndicator label="Loading readiness score..." />}

      {!loading && (
        <div className="space-y-6">
          <Card className="border-l-4 border-l-navy-900 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calculator className="h-4 w-4 text-blue-600" />
                Deterministic Scoring Formula
              </CardTitle>
              <CardDescription>
                Final Readiness Score = (Weighted Assessment × 0.50) + (Mock Interview × 0.35) +
                (Presentation × 0.15). Diagnostic assessment personalizes Quick Learn and is{' '}
                <strong>not</strong> double-counted.
              </CardDescription>
            </CardHeader>
          </Card>

          {dashboard?.trainerEscalationRequired && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-950">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold">Human Trainer Review Required</p>
                <p className="text-xs text-red-800">
                  Reached maximum of 2 automatic improvement cycles below cutoff. Escalated to Admin Trainer.
                </p>
              </div>
            </div>
          )}

          {!latest ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Not Evaluated yet. Complete your Adaptive Assessment, Mock Interview, and
                Presentation Evaluation to compute your readiness score.
              </CardContent>
            </Card>
          ) : (
            <>
              <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <Card className="bg-navy-900 text-white">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs uppercase text-teal-200">
                      Final Readiness
                    </CardDescription>
                    <CardTitle className="text-3xl text-white" data-testid="final-readiness-value">
                      {latest.finalReadinessScore != null ? `${latest.finalReadinessScore}%` : 'In Progress'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <ReadinessStatusBadge
                      status={latest.status}
                      escalated={latest.trainerEscalationRequired}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs uppercase">Weighted Assessment (50%)</CardDescription>
                    <CardTitle className="text-2xl text-blue-700">
                      {latest.weightedAssessmentScore != null ? `${latest.weightedAssessmentScore}%` : 'Pending'}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs uppercase">Mock Interview (35%)</CardDescription>
                    <CardTitle className="text-2xl text-teal-700">
                      {latest.interviewScore != null ? `${latest.interviewScore}%` : 'Pending'}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs uppercase">Presentation (15%)</CardDescription>
                    <CardTitle className="text-2xl">
                      {latest.presentationScore != null ? `${latest.presentationScore}%` : 'Pending'}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </section>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Recommendation</CardTitle>
                  <CardDescription>Required cutoff: {latest.passingScore}%</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="rounded-lg bg-slate-50 p-4 text-sm text-navy-900">
                    {latest.recommendation}
                  </p>
                  {previous && previous.finalReadinessScore != null && latest.finalReadinessScore != null && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Before &amp; After: {previous.finalReadinessScore}% → {latest.finalReadinessScore}%
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries(latest.technologyScores).map(([tech, score]) => (
                      <div key={tech} className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">{tech}</p>
                        <p className="text-xl font-bold text-navy-900">{score}%</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Readiness History</CardTitle>
                  <CardDescription>Every calculation is preserved across improvement cycles.</CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b text-xs uppercase text-muted-foreground">
                        <th className="py-2 pr-3">Version</th>
                        <th className="py-2 pr-3">Cycle</th>
                        <th className="py-2 pr-3">Assessment</th>
                        <th className="py-2 pr-3">Interview</th>
                        <th className="py-2 pr-3">Presentation</th>
                        <th className="py-2 pr-3">Final</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h) => (
                        <tr key={h.id} className="border-b last:border-b-0">
                          <td className="py-2.5 pr-3 font-semibold">v{h.versionNumber}</td>
                          <td className="py-2.5 pr-3">{h.improvementCycle}</td>
                          <td className="py-2.5 pr-3">{h.weightedAssessmentScore != null ? `${h.weightedAssessmentScore}%` : '—'}</td>
                          <td className="py-2.5 pr-3">{h.interviewScore != null ? `${h.interviewScore}%` : '—'}</td>
                          <td className="py-2.5 pr-3">{h.presentationScore != null ? `${h.presentationScore}%` : '—'}</td>
                          <td className="py-2.5 pr-3 font-bold text-navy-900">
                            {h.finalReadinessScore != null ? `${h.finalReadinessScore}%` : '—'}
                          </td>
                          <td className="py-2.5">
                            <ReadinessStatusBadge status={h.status} escalated={h.trainerEscalationRequired} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
