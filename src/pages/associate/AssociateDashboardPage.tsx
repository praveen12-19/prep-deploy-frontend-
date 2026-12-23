import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Briefcase, CheckCircle2, Circle, Clock, Sparkles } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ReadinessStatusBadge, SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { associateApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AssociateDashboardData } from '@/types/portal';

export function AssociateDashboardPage() {
  const [data, setData] = useState<AssociateDashboardData | null>(
    () => dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) ?? null,
  );
  const [loading, setLoading] = useState<boolean>(
    () => dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) === undefined,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hasCache = dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) !== undefined;
    if (!hasCache) setLoading(true);
    associateApi
      .getDashboard()
      .then((fresh) => {
        dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, fresh);
        if (active) {
          setData(fresh);
          setError(null);
        }
        // Only warm associate caches when a client account is assigned (otherwise backend returns 400)
        if (fresh.assignedAccount) {
          if (dataCache.get(CACHE_KEYS.ASSOCIATE_LEARNING) === undefined) {
            associateApi
              .listLearning()
              .then((res) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, res))
              .catch(() => undefined);
          }
          if (dataCache.get(CACHE_KEYS.ASSOCIATE_READINESS) === undefined) {
            associateApi
              .getReadinessHistory()
              .then((res) => dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, res))
              .catch(() => undefined);
          }
        }
      })
      .catch((err) => {
        if (active && !hasCache) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (active && !hasCache) setLoading(false);
      });

    const unsub = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_DASHBOARD, () => {
      const updated = dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD);
      if (updated !== undefined && active) setData(updated);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return (
    <PortalLayout
      title="Associate Dashboard"
      subtitle={
        data?.assignedAccount
          ? 'Personalized preparation journey for your assigned client account'
          : 'Project assignment status'
      }
      actions={data?.assignedAccount ? <SourceBadge source={data.aiMode} /> : undefined}
    >
      {loading && <LoadingIndicator label="Loading your preparation workspace..." />}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && data && !data.assignedAccount && (
        <div className="space-y-6" data-testid="unassigned-associate-view">
          <section className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white shadow-elevated sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Welcome{data.employeeId ? ` · ${data.employeeId}` : ''}
            </p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{data.employeeName}</h2>
            <p className="mt-2 text-sm text-slate-200">
              You are not assigned to any project yet.
            </p>
          </section>

          <Card className="border-dashed border-slate-300">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-navy-900">
                <Briefcase className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-navy-900">No Project Assigned Yet</h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Please wait for your Admin to assign a client account. Your preparation modules
                will appear here automatically once a project is assigned.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && data && data.assignedAccount && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white shadow-elevated sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">
                  Welcome back · {data.employeeId}
                </p>
                <h2 className="text-2xl font-bold sm:text-3xl">{data.employeeName}</h2>
                <p className="text-sm text-slate-200">
                  {data.assignedAccount
                    ? `Assigned Client: ${data.assignedAccount.name} (${data.assignedAccount.difficulty} difficulty · ${data.assignedAccount.passingScore}% cutoff)`
                    : 'No client account assigned yet. Please check back once your trainer assigns one.'}
                </p>
                <div className="pt-1">
                  <ReadinessStatusBadge
                    status={data.readinessStatus}
                    escalated={data.trainerEscalationRequired}
                  />
                </div>
              </div>

              <div className="flex flex-col items-start gap-2 lg:items-end">
                <Link to={data.recommendedNextPath}>
                  <Button variant="teal" size="lg" data-testid="continue-preparation-btn">
                    {data.assignedAccount ? 'Continue Preparation' : 'View Status'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <p className="text-xs text-slate-300">{data.recommendedNextAction}</p>
              </div>
            </div>
          </section>

          {data.trainerEscalationRequired && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-950"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold">Human Trainer Review Required</p>
                <p className="text-xs text-red-800">
                  You have completed {data.improvementCyclesUsed}/{data.maxImprovementCycles} automatic
                  improvement cycles below the required cutoff. Your Admin Trainer has been notified
                  on the Admin Dashboard.
                </p>
              </div>
            </div>
          )}

          {data.improvementPlanActive && !data.trainerEscalationRequired && (
            <Card className="border-amber-300 bg-amber-50/70">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-amber-950">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  Targeted Improvement Plan Active (Cycle {data.improvementCyclesUsed}/{data.maxImprovementCycles})
                </CardTitle>
                <CardDescription className="text-amber-900">
                  Weak technologies flagged by Readiness Agent:{' '}
                  <strong>{data.pendingWeakTechnologies.join(', ')}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Link to="/associate/quick-learn">
                  <Button variant="outline" size="sm" className="bg-white">
                    Open Targeted Quick Learn
                  </Button>
                </Link>
                {data.readyForReassessment && (
                  <Link to="/associate/assessment">
                    <Button variant="teal" size="sm">
                      Launch Targeted Reassessment
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          )}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs uppercase">Current Readiness</CardDescription>
                <CardTitle className="text-3xl" data-testid="assoc-readiness-score">
                  {data.currentReadinessScore != null ? `${data.currentReadinessScore}%` : 'Not Evaluated'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs uppercase">Required Passing Score</CardDescription>
                <CardTitle className="text-3xl text-blue-700">
                  {data.passingScore != null ? `${data.passingScore}%` : '—'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs uppercase">Preparation Progress</CardDescription>
                <CardTitle className="text-3xl text-teal-700">
                  {data.preparationProgressPercent}%
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${data.preparationProgressPercent}%` }}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs uppercase">Improvement Cycles</CardDescription>
                <CardTitle className="text-3xl">
                  {data.improvementCyclesUsed}/{data.maxImprovementCycles}
                </CardTitle>
              </CardHeader>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Preparation Journey</CardTitle>
              <CardDescription>Complete each stage to unlock your final readiness recommendation.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                {data.journeySteps.map((step, idx) => {
                  const Icon =
                    step.status === 'COMPLETED'
                      ? CheckCircle2
                      : step.status === 'IN_PROGRESS'
                        ? Clock
                        : Circle;
                  return (
                    <Link
                      key={step.key}
                      to={step.path}
                      className={`rounded-xl border p-3.5 transition hover:border-blue-400 ${
                        step.status === 'COMPLETED'
                          ? 'border-teal-200 bg-teal-50/60'
                          : step.status === 'IN_PROGRESS'
                            ? 'border-blue-300 bg-blue-50/60'
                            : 'border-border bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">0{idx + 1}</span>
                        <Icon
                          className={`h-4 w-4 ${
                            step.status === 'COMPLETED'
                              ? 'text-teal-600'
                              : step.status === 'IN_PROGRESS'
                                ? 'text-blue-600'
                                : 'text-slate-300'
                          }`}
                        />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-navy-900">{step.label}</p>
                      <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
                        {step.status.replace('_', ' ').toLowerCase()}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {data.assignedAccount && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Assigned Technology Stack</CardTitle>
                  <CardDescription>{data.assignedAccount.name}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {data.assignedAccount.technologies.map((t) => (
                    <div key={t.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-navy-900">{t.name}</span>
                        <span className="text-muted-foreground">{t.weightage}% weight</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-500"
                          style={{ width: `${t.weightage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Identified Weak Areas</CardTitle>
                  <CardDescription>Updated from Skill Profiling, Interview, and Assessments.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.weakAreas.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No weak areas identified yet. Start your Skill Analysis diagnostic to uncover gaps.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {data.weakAreas.map((w) => (
                        <span
                          key={w}
                          className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="pt-2">
                    <Link to="/associate/reports">
                      <Button variant="outline" size="sm">
                        View Full Readiness Report
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
