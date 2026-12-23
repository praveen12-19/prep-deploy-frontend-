import { useEffect, useState, type FormEvent } from 'react';
import { Presentation, Send } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { agentActivityApi, associateApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { PresentationEvaluation } from '@/types/portal';

export function PresentationPage() {
  const { showToast } = useToast();
  const [topic, setTopic] = useState('');
  const [transcript, setTranscript] = useState('');
  const [evaluation, setEvaluation] = useState<PresentationEvaluation | null>(
    () => dataCache.get<PresentationEvaluation | null>(CACHE_KEYS.ASSOCIATE_PRESENTATION) ?? null,
  );
  const [loading, setLoading] = useState<boolean>(
    () => dataCache.get<PresentationEvaluation | null>(CACHE_KEYS.ASSOCIATE_PRESENTATION) === undefined,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hasCache = dataCache.get<PresentationEvaluation | null>(CACHE_KEYS.ASSOCIATE_PRESENTATION) !== undefined;
    associateApi
      .getLatestPresentation()
      .then((res) => {
        dataCache.set(CACHE_KEYS.ASSOCIATE_PRESENTATION, res);
        if (active) setEvaluation(res);
      })
      .catch((err) => {
        if (active && !hasCache) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (active && !hasCache) setLoading(false);
      });
    const unsub = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_PRESENTATION, () => {
      const updated = dataCache.get<PresentationEvaluation | null>(CACHE_KEYS.ASSOCIATE_PRESENTATION);
      if (updated !== undefined && active) setEvaluation(updated);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const submit = async (offline: boolean) => {
    setError(null);
    if (!topic.trim() || transcript.trim().length < 30) {
      setError('Please enter a presentation topic and at least 30 characters of transcript content.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await associateApi.submitPresentation(topic.trim(), transcript.trim(), offline);
      dataCache.set(CACHE_KEYS.ASSOCIATE_PRESENTATION, res);
      setEvaluation(res);
      showToast('Transcript evaluated and handed off to Readiness Agent!', 'success');
      void Promise.all([
        associateApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d)),
        associateApi.getReadinessHistory().then((h) => dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, h)),
        associateApi.listLearning().then((m) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, m)),
        agentActivityApi.list().then((ev) => dataCache.set(CACHE_KEYS.agentActivity(''), ev)),
        reportsApi.getMyReport().then((r) => dataCache.set(CACHE_KEYS.report('me'), r)),
      ]).catch(() => undefined);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(false);
  };

  const categories = evaluation
    ? [
        { label: 'Content Accuracy', score: evaluation.contentAccuracyScore },
        { label: 'Technical Understanding', score: evaluation.technicalUnderstandingScore },
        { label: 'Clarity', score: evaluation.clarityScore },
        { label: 'Structure', score: evaluation.structureScore },
        { label: 'Relevance', score: evaluation.relevanceScore },
      ]
    : [];

  return (
    <PortalLayout
      title="Presentation Evaluation"
      subtitle="Presentation Agent — transcript-based written evaluation (voice and body language not evaluated)"
      actions={evaluation ? <SourceBadge source={evaluation.source} /> : undefined}
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-950">
          <strong>Transcript-Based Evaluation Only:</strong> This module evaluates your written
          presentation explanation for content accuracy, technical understanding, clarity, structure,
          and relevance. It does <strong>not</strong> evaluate voice tone, pronunciation, body
          language, or spoken delivery.
        </div>

        {loading && <LoadingIndicator label="Loading presentation history..." />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Presentation className="h-5 w-5 text-teal-600" />
                Submit Presentation Transcript
              </CardTitle>
              <CardDescription>
                Explain an architecture or technical solution aligned to your client account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="pres-topic" className="text-sm font-medium text-navy-900">
                    Presentation Topic
                  </label>
                  <input
                    id="pres-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Resilient Fund Transfer Architecture with Spring Boot & SQL"
                    className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pres-transcript" className="text-sm font-medium text-navy-900">
                    Transcript / Explanation
                  </label>
                  <textarea
                    id="pres-transcript"
                    rows={8}
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder="First, outline the problem and banking requirements. Second, explain how Java, Spring Boot, SQL, and Microservices fit together with failure handling and conclusion..."
                    className="w-full rounded-lg border border-input bg-white p-3 text-sm"
                    required
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => void submit(true)}
                  >
                    Evaluate (Offline Mode)
                  </Button>
                  <Button
                    type="submit"
                    variant="teal"
                    disabled={submitting}
                    data-testid="submit-presentation-btn"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Evaluating...' : 'Submit for AI Evaluation'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">Latest Evaluation Result</CardTitle>
              <CardDescription>
                {evaluation ? evaluation.topic : 'No transcript evaluated yet.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!evaluation ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  Submit a presentation transcript to see your 5-category rubric score.
                </p>
              ) : (
                <div className="space-y-4" data-testid="presentation-results">
                  <div className="rounded-xl bg-navy-900 p-4 text-white">
                    <p className="text-xs uppercase text-teal-200">Overall Transcript Score</p>
                    <p className="mt-1 text-3xl font-bold">{evaluation.overallScore} / 100</p>
                  </div>

                  <div className="space-y-2.5">
                    {categories.map((cat) => (
                      <div key={cat.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-navy-900">{cat.label}</span>
                          <span>{cat.score}/100</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-teal-600"
                            style={{ width: `${cat.score}%` }}
                          />
                        </div>
                        {evaluation.categoryFeedback[cat.label] && (
                          <p className="text-[11px] text-muted-foreground">
                            {evaluation.categoryFeedback[cat.label]}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-teal-800">Strengths</h4>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {evaluation.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-amber-800">Suggestions</h4>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {evaluation.suggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PortalLayout>
  );
}
