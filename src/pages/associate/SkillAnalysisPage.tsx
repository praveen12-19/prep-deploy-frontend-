import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, CheckCircle2, Play, Target, XCircle } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { DifficultyBadge, SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { agentActivityApi, associateApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { DiagnosticAttempt } from '@/types/portal';

export function SkillAnalysisPage() {
  const { showToast } = useToast();
  const [attempt, setAttempt] = useState<DiagnosticAttempt | null>(
    () => dataCache.get<DiagnosticAttempt | null>(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC) ?? null,
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(
    () => dataCache.get<DiagnosticAttempt | null>(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC) === undefined,
  );
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hasCache = dataCache.get<DiagnosticAttempt | null>(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC) !== undefined;
    associateApi
      .getLatestDiagnostic()
      .then((res) => {
        dataCache.set(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC, res);
        if (active) setAttempt(res);
      })
      .catch((err) => {
        if (active && !hasCache) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (active && !hasCache) setLoading(false);
      });
    const unsub = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC, () => {
      const updated = dataCache.get<DiagnosticAttempt | null>(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC);
      if (updated !== undefined && active) setAttempt(updated);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleStart = async (useOfflineFallback = false) => {
    setWorking(true);
    setError(null);
    try {
      const started = await associateApi.startDiagnostic(useOfflineFallback);
      dataCache.set(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC, started);
      setAttempt(started);
      setAnswers({});
      showToast('Diagnostic assessment ready.', 'success');
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setWorking(false);
    }
  };

  const handleSubmit = async () => {
    if (!attempt) return;
    if (Object.keys(answers).length < attempt.questions.length) {
      showToast('Please answer all diagnostic questions before submitting.', 'error');
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const evaluated = await associateApi.submitDiagnostic(attempt.id, answers);
      dataCache.set(CACHE_KEYS.ASSOCIATE_DIAGNOSTIC, evaluated);
      setAttempt(evaluated);
      showToast('Skill gaps analyzed and handed off to Quick Learn Agent!', 'success');
      // Refresh downstream views silently so switching tabs reflects handoff immediately
      void Promise.all([
        associateApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d)),
        associateApi.listLearning().then((m) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, m)),
        agentActivityApi.list().then((ev) => dataCache.set(CACHE_KEYS.agentActivity(''), ev)),
        reportsApi.getMyReport().then((r) => dataCache.set(CACHE_KEYS.report('me'), r)),
      ]).catch(() => undefined);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setWorking(false);
    }
  };

  const chartData = attempt
    ? Object.entries(attempt.technologyScores).map(([tech, score]) => ({ tech, score }))
    : [];

  return (
    <PortalLayout
      title="Skill Analysis"
      subtitle="Skill Profiling Agent — 8-question diagnostic (not double-counted in final readiness)"
      actions={attempt ? <SourceBadge source={attempt.source} /> : undefined}
    >
      <div className="space-y-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p>{error}</p>
            {!attempt && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 bg-white"
                onClick={() => void handleStart(true)}
                disabled={working}
              >
                Use Offline Practice Mode (Curated Bank)
              </Button>
            )}
          </div>
        )}

        {loading && <LoadingIndicator label="Loading skill analysis..." />}

        {!loading && !attempt && (
          <Card className="border-t-4 border-t-blue-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" /> Diagnostic Skill Assessment
              </CardTitle>
              <CardDescription>
                Generates 8 MCQs (2 per assigned technology) to map your strong skills and gaps.
                Identified weak technologies are automatically sent to the Quick Learn Agent.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="accent" onClick={() => void handleStart(false)} disabled={working} data-testid="start-diagnostic-btn">
                <Play className="h-4 w-4" />
                {working ? 'Generating Questions...' : 'Start Diagnostic Assessment'}
              </Button>
              <Button variant="outline" onClick={() => void handleStart(true)} disabled={working}>
                Start Offline Practice Mode
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && attempt && attempt.status === 'IN_PROGRESS' && (
          <div className="space-y-4">
            {attempt.questions.map((q, idx) => (
              <Card key={q.id} data-testid={`diag-q-${idx + 1}`}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-blue-700">
                      Question {idx + 1} · {q.technology}
                    </span>
                    <DifficultyBadge difficulty={q.difficulty} />
                  </div>
                  <CardTitle className="pt-1 text-base leading-snug">{q.question}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {q.options.map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                        answers[q.id] === opt
                          ? 'border-blue-600 bg-blue-50 text-navy-900'
                          : 'border-border bg-white hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </CardContent>
              </Card>
            ))}
            <div className="flex justify-end">
              <Button
                variant="teal"
                size="lg"
                disabled={working}
                onClick={() => void handleSubmit()}
                data-testid="submit-diagnostic-btn"
              >
                {working ? 'Evaluating & Handing Off...' : 'Submit Diagnostic'}
              </Button>
            </div>
          </div>
        )}

        {!loading && attempt && attempt.status === 'COMPLETED' && (
          <div className="space-y-6" data-testid="diagnostic-results">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Overall Diagnostic</CardDescription>
                  <CardTitle className="text-3xl text-navy-900">{attempt.overallScore}%</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Strong Skills</CardDescription>
                  <CardContent className="p-0 pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {attempt.strongSkills.length === 0 ? (
                        <span className="text-xs text-muted-foreground">None above cutoff yet</span>
                      ) : (
                        attempt.strongSkills.map((s) => (
                          <span key={s} className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                            {s}
                          </span>
                        ))
                      )}
                    </div>
                  </CardContent>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Weak Skills (Sent to Quick Learn)</CardDescription>
                  <CardContent className="p-0 pt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {attempt.weakSkills.length === 0 ? (
                        <span className="text-xs text-teal-700">No gaps detected</span>
                      ) : (
                        attempt.weakSkills.map((w) => (
                          <span key={w} className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            {w}
                          </span>
                        ))
                      )}
                    </div>
                  </CardContent>
                </CardHeader>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle>Technology Diagnostic Scores</CardTitle>
                  <CardDescription>Diagnostic results personalize Quick Learn without double-counting final readiness.</CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="tech" interval={0} tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#0D9488" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="flex flex-col justify-between lg:col-span-5">
                <CardHeader>
                  <CardTitle>Next Automated Step</CardTitle>
                  <CardDescription>
                    The Skill Profiling Agent has automatically passed your weak topics to the Quick
                    Learn Agent.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Link to="/associate/quick-learn">
                    <Button variant="teal">
                      <BookOpen className="h-4 w-4" />
                      Open Quick Learn Modules
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={() => void handleStart(false)} disabled={working}>
                    Retake Diagnostic
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Question Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {attempt.results.map((r, i) => (
                  <div key={r.questionId} className="rounded-lg border p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-navy-900">
                        {i + 1}. [{r.technology}] {r.question}
                      </p>
                      {r.correct ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700">
                      Your answer: <strong>{r.selectedAnswer}</strong> · Correct:{' '}
                      <strong className="text-teal-700">{r.correctAnswer}</strong>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{r.explanation}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
