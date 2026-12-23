import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardCheck, Play, Sparkles, XCircle } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { DifficultyBadge, SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { agentActivityApi, associateApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AssessmentAttempt, AssociateDashboardData } from '@/types/portal';

export function AssessmentPage() {
  const { showToast } = useToast();
  const [attempt, setAttempt] = useState<AssessmentAttempt | null>(
    () => dataCache.get<AssessmentAttempt | null>(CACHE_KEYS.ASSOCIATE_ASSESSMENT) ?? null,
  );
  const [dashboard, setDashboard] = useState<AssociateDashboardData | null>(
    () => dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) ?? null,
  );
  const [selectedOption, setSelectedOption] = useState('');
  const [loading, setLoading] = useState<boolean>(
    () =>
      dataCache.get<AssessmentAttempt | null>(CACHE_KEYS.ASSOCIATE_ASSESSMENT) === undefined ||
      dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD) === undefined,
  );
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mutationSeqRef = useRef(0);

  const load = async (silent = false) => {
    const seqAtStart = mutationSeqRef.current;
    if (!silent) setLoading(true);
    try {
      const [latest, dash] = await Promise.all([
        associateApi.getLatestAssessment(),
        associateApi.getDashboard(),
      ]);
      if (seqAtStart !== mutationSeqRef.current) {
        return;
      }
      dataCache.set(CACHE_KEYS.ASSOCIATE_ASSESSMENT, latest);
      dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, dash);
      setAttempt(latest);
      setDashboard(dash);
    } catch (err) {
      if (!silent && seqAtStart === mutationSeqRef.current) {
        setError(normalizeApiError(err).message);
      }
    } finally {
      if (!silent && seqAtStart === mutationSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const hasCache =
      dataCache.get(CACHE_KEYS.ASSOCIATE_ASSESSMENT) !== undefined &&
      dataCache.get(CACHE_KEYS.ASSOCIATE_DASHBOARD) !== undefined;
    void load(hasCache);
    const unsubAttempt = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_ASSESSMENT, () => {
      const updated = dataCache.get<AssessmentAttempt | null>(CACHE_KEYS.ASSOCIATE_ASSESSMENT);
      if (updated !== undefined) setAttempt(updated);
    });
    const unsubDash = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_DASHBOARD, () => {
      const updated = dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD);
      if (updated !== undefined) setDashboard(updated);
    });
    return () => {
      unsubAttempt();
      unsubDash();
    };
  }, []);

  const handleStart = async (type: 'INITIAL' | 'REASSESSMENT', offline = false) => {
    mutationSeqRef.current += 1;
    setWorking(true);
    setError(null);
    try {
      const started = await associateApi.startAssessment(type, offline);
      dataCache.set(CACHE_KEYS.ASSOCIATE_ASSESSMENT, started);
      setAttempt(started);
      setSelectedOption('');
      showToast(
        type === 'REASSESSMENT'
          ? 'Targeted reassessment started for weak technologies.'
          : 'Adaptive MCQ assessment started.',
        'success',
      );
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setWorking(false);
    }
  };

  const handleNext = async () => {
    if (!attempt || !attempt.currentQuestion || !selectedOption) return;
    mutationSeqRef.current += 1;
    setWorking(true);
    setError(null);
    try {
      const updated = await associateApi.answerAssessment(
        attempt.id,
        attempt.currentQuestion.id,
        selectedOption,
      );
      dataCache.set(CACHE_KEYS.ASSOCIATE_ASSESSMENT, updated);
      setAttempt(updated);
      setSelectedOption('');
      if (updated.status === 'COMPLETED') {
        showToast('Assessment evaluated and readiness recalculated!', 'success');
        void Promise.all([
          associateApi.getDashboard().then((d) => {
            dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d);
            setDashboard(d);
          }),
          associateApi.getReadinessHistory().then((h) => dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, h)),
          associateApi.listLearning().then((m) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, m)),
          agentActivityApi.list().then((ev) => dataCache.set(CACHE_KEYS.agentActivity(''), ev)),
          reportsApi.getMyReport().then((r) => dataCache.set(CACHE_KEYS.report('me'), r)),
        ]).catch(() => undefined);
      }
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <PortalLayout
      title="Adaptive Assessment"
      subtitle="Assessment Agent — MCQ evaluation with dynamic Easy / Medium / Hard difficulty scaling"
      actions={attempt ? <SourceBadge source={attempt.source} /> : undefined}
    >
      <div className="space-y-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p>{error}</p>
            {(!attempt || attempt.status === 'COMPLETED') && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 bg-white"
                onClick={() =>
                  void handleStart(dashboard?.readyForReassessment ? 'REASSESSMENT' : 'INITIAL', true)
                }
              >
                Use Offline Practice Mode
              </Button>
            )}
          </div>
        )}

        {dashboard?.readyForReassessment && (!attempt || attempt.status === 'COMPLETED') && (
          <Card className="border-amber-300 bg-amber-50/70">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-amber-950">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Targeted Reassessment Unlocked (Cycle {dashboard.improvementCyclesUsed})
              </CardTitle>
              <CardDescription className="text-amber-900">
                You completed the targeted Quick Learn modules for{' '}
                <strong>{dashboard.pendingWeakTechnologies.join(', ')}</strong>. Start your fresh
                4–6 question reassessment below; unaffected technology scores are preserved.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                variant="teal"
                disabled={working}
                onClick={() => void handleStart('REASSESSMENT', false)}
                data-testid="start-reassessment-btn"
              >
                <Play className="h-4 w-4" />
                Start Targeted Reassessment
              </Button>
              <Button
                variant="outline"
                disabled={working}
                onClick={() => void handleStart('REASSESSMENT', true)}
                className="bg-white"
              >
                Offline Reassessment Mode
              </Button>
            </CardContent>
          </Card>
        )}

        {loading && <LoadingIndicator label="Loading assessment..." />}

        {!loading && !attempt && (
          <Card className="border-t-4 border-t-blue-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-blue-600" /> Adaptive MCQ Assessment
              </CardTitle>
              <CardDescription>
                8 MCQ questions covering your assigned stack. Difficulty steps up after correct
                answers and steps down after incorrect answers (Easy ↔ Medium ↔ Hard).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                variant="accent"
                disabled={working}
                onClick={() => void handleStart('INITIAL', false)}
                data-testid="start-assessment-btn"
              >
                <Play className="h-4 w-4" />
                {working ? 'Preparing Pool...' : 'Start Adaptive Assessment'}
              </Button>
              <Button
                variant="outline"
                disabled={working}
                onClick={() => void handleStart('INITIAL', true)}
              >
                Start Offline Practice Mode
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && attempt && attempt.status === 'IN_PROGRESS' && attempt.currentQuestion && (
          <Card data-testid="assessment-active-card">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  {attempt.attemptType === 'REASSESSMENT'
                    ? `Targeted Reassessment (Cycle ${attempt.improvementCycle})`
                    : 'Initial Adaptive Assessment'}{' '}
                  · Question {attempt.answeredCount + 1} of {attempt.totalQuestions}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {attempt.currentQuestion.technology}
                  </span>
                  <DifficultyBadge difficulty={attempt.currentQuestion.difficulty} />
                </div>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{ width: `${(attempt.answeredCount / attempt.totalQuestions) * 100}%` }}
                />
              </div>
              <CardTitle className="pt-4 text-lg leading-snug">
                {attempt.currentQuestion.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {attempt.currentQuestion.options.map((opt) => (
                <label
                  key={`${attempt.currentQuestion!.id}-${opt}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    selectedOption === opt
                      ? 'border-blue-600 bg-blue-50 text-navy-900'
                      : 'border-border bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={attempt.currentQuestion!.id}
                    value={opt}
                    disabled={working}
                    checked={selectedOption === opt}
                    onChange={() => setSelectedOption(opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
              <div className="flex justify-end pt-3">
                <Button
                  variant="teal"
                  disabled={!selectedOption || working}
                  onClick={() => void handleNext()}
                  data-testid="next-question-btn"
                >
                  {working
                    ? 'Submitting...'
                    : attempt.answeredCount + 1 === attempt.totalQuestions
                      ? 'Submit & Evaluate'
                      : 'Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && attempt && attempt.status === 'COMPLETED' && (
          <div className="space-y-6" data-testid="assessment-results">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Overall Score</CardDescription>
                  <CardTitle className="text-3xl">{attempt.overallPercentage}%</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Total Questions</CardDescription>
                  <CardTitle className="text-3xl">{attempt.totalQuestions}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Correct</CardDescription>
                  <CardTitle className="text-3xl text-teal-700">{attempt.correctCount}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase">Incorrect</CardDescription>
                  <CardTitle className="text-3xl text-red-700">{attempt.incorrectCount}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Technology Percentages</CardTitle>
                    <CardDescription>
                      Type: {attempt.attemptType}
                      {attempt.improvementCycle > 0 ? ` (Cycle ${attempt.improvementCycle})` : ''}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Link to="/associate/readiness">
                      <Button variant="teal" size="sm">View Readiness Score</Button>
                    </Link>
                    {!dashboard?.readyForReassessment && (
                      <Button variant="outline" size="sm" onClick={() => void handleStart('INITIAL', false)} disabled={working}>
                        Retake Assessment
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(attempt.technologyScores).map(([tech, pct]) => (
                  <div key={tech} className="rounded-lg border bg-slate-50 p-3">
                    <p className="text-xs font-medium text-muted-foreground">{tech}</p>
                    <p className="mt-1 text-2xl font-bold text-navy-900">{pct}%</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Explanations &amp; Adaptive Progression</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {attempt.results.map((r, i) => (
                  <div key={r.questionId} className="rounded-lg border p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <span className="text-xs font-semibold text-blue-700">
                            Q{i + 1} · {r.technology}
                          </span>
                          <DifficultyBadge difficulty={r.difficulty} />
                        </div>
                        <p className="font-medium text-navy-900">{r.question}</p>
                      </div>
                      {r.correct ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700">
                      Selected: <strong>{r.selectedAnswer}</strong> · Correct:{' '}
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
