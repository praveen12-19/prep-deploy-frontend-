import { useEffect, useState, type FormEvent } from 'react';
import { Bot, MessageSquareText, Play, Send, User } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { agentActivityApi, associateApi, reportsApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { InterviewSession } from '@/types/portal';

export function MockInterviewPage() {
  const { showToast } = useToast();
  const [session, setSession] = useState<InterviewSession | null>(
    () => dataCache.get<InterviewSession | null>(CACHE_KEYS.ASSOCIATE_INTERVIEW) ?? null,
  );
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState<boolean>(
    () => dataCache.get<InterviewSession | null>(CACHE_KEYS.ASSOCIATE_INTERVIEW) === undefined,
  );
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hasCache = dataCache.get<InterviewSession | null>(CACHE_KEYS.ASSOCIATE_INTERVIEW) !== undefined;
    associateApi
      .getLatestInterview()
      .then((res) => {
        dataCache.set(CACHE_KEYS.ASSOCIATE_INTERVIEW, res);
        if (active) setSession(res);
      })
      .catch((err) => {
        if (active && !hasCache) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (active && !hasCache) setLoading(false);
      });
    const unsub = dataCache.subscribe(CACHE_KEYS.ASSOCIATE_INTERVIEW, () => {
      const updated = dataCache.get<InterviewSession | null>(CACHE_KEYS.ASSOCIATE_INTERVIEW);
      if (updated !== undefined && active) setSession(updated);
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
      const s = await associateApi.startInterview(useOfflineFallback);
      dataCache.set(CACHE_KEYS.ASSOCIATE_INTERVIEW, s);
      setSession(s);
      setAnswer('');
      showToast('Mock interview started.', 'success');
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setWorking(false);
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!session || !answer.trim()) return;
    setWorking(true);
    setError(null);
    try {
      const offline = session.source === 'OFFLINE_PRACTICE';
      const updated = await associateApi.replyInterview(session.id, answer.trim(), offline);
      dataCache.set(CACHE_KEYS.ASSOCIATE_INTERVIEW, updated);
      setSession(updated);
      setAnswer('');
      if (updated.status === 'COMPLETED') {
        showToast('Interview evaluated and handed off to Quick Learn & Assessment agents!', 'success');
        void Promise.all([
          associateApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, d)),
          associateApi.listLearning().then((m) => dataCache.set(CACHE_KEYS.ASSOCIATE_LEARNING, m)),
          associateApi.getReadinessHistory().then((h) => dataCache.set(CACHE_KEYS.ASSOCIATE_READINESS, h)),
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
      title="AI Mock Interview"
      subtitle="Mock Interview Agent — text-based technical interview with dynamic follow-up questions"
      actions={session ? <SourceBadge source={session.source} /> : undefined}
    >
      <div className="space-y-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p>{error}</p>
            {!session && (
              <Button variant="outline" size="sm" className="mt-3 bg-white" onClick={() => void handleStart(true)}>
                Start Offline Practice Mode
              </Button>
            )}
          </div>
        )}

        {loading && <LoadingIndicator label="Loading interview session..." />}

        {!loading && !session && (
          <Card className="border-t-4 border-t-navy-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareText className="h-5 w-5 text-navy-900" />
                Text-Based Technical Mock Interview
              </CardTitle>
              <CardDescription>
                4 adaptive questions tailored to your assigned client account, previous answers,
                and identified weak topics. Weak topics are automatically handed off to Quick Learn
                and Assessment agents.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="accent" onClick={() => void handleStart(false)} disabled={working} data-testid="start-interview-btn">
                <Play className="h-4 w-4" />
                {working ? 'Starting...' : 'Start Mock Interview'}
              </Button>
              <Button variant="outline" onClick={() => void handleStart(true)} disabled={working}>
                Start Offline Practice Mode
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && session && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="border-b pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Interview Transcript</CardTitle>
                    <CardDescription>
                      Question {session.currentQuestionNumber} of {session.maxQuestions}
                    </CardDescription>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {session.status === 'COMPLETED' ? 'Completed' : 'In Progress'}
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${Math.min(100, (session.currentQuestionNumber / session.maxQuestions) * 100)}%`,
                    }}
                  />
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1" data-testid="interview-messages">
                  {session.messages.map((m, idx) => {
                    const isAi = m.role === 'INTERVIEWER';
                    return (
                      <div
                        key={idx}
                        className={`flex gap-3 ${isAi ? 'justify-start' : 'justify-end'}`}
                      >
                        {isAi && (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
                            <Bot className="h-4 w-4" />
                          </div>
                        )}
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            isAi
                              ? 'border border-border bg-slate-50 text-navy-900'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          <p className={`mb-1 text-[11px] font-semibold ${isAi ? 'text-blue-700' : 'text-blue-100'}`}>
                            {isAi ? `AI Interviewer · Q${m.questionNumber} (${m.technology})` : 'You'}
                          </p>
                          <p>{m.content}</p>
                        </div>
                        {!isAi && (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {session.status === 'IN_PROGRESS' ? (
                  <form onSubmit={(e) => void handleReply(e)} className="space-y-3 border-t pt-4">
                    <textarea
                      aria-label="Your interview answer"
                      rows={3}
                      value={answer}
                      disabled={working}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Write a clear, structured technical answer with examples..."
                      className="w-full rounded-xl border border-input bg-white p-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      required
                    />
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="teal"
                        disabled={working || !answer.trim()}
                        data-testid="submit-interview-answer-btn"
                      >
                        <Send className="h-4 w-4" />
                        {working
                          ? 'Processing...'
                          : session.currentQuestionNumber === session.maxQuestions
                            ? 'Submit Final Answer & Evaluate'
                            : 'Submit Answer'}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex justify-end border-t pt-4">
                    <Button variant="outline" size="sm" onClick={() => void handleStart(false)} disabled={working}>
                      Start New Mock Interview
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-base">Interview Evaluation</CardTitle>
                <CardDescription>Rubric-based qualitative evaluation.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                {session.status === 'IN_PROGRESS' ? (
                  <p className="text-xs text-muted-foreground">
                    Answer all {session.maxQuestions} questions to receive your scored evaluation,
                    strengths, and weak-topic handoff.
                  </p>
                ) : (
                  <div className="space-y-4" data-testid="interview-results">
                    <div className="rounded-xl bg-navy-900 p-4 text-white">
                      <p className="text-xs uppercase text-teal-200">Overall Interview Score</p>
                      <p className="mt-1 text-3xl font-bold">{session.overallScore}%</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground">Strengths</h4>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                        {session.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground">Weak Topics</h4>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {session.weakTopics.length === 0 ? (
                          <span className="text-xs text-teal-700">None flagged</span>
                        ) : (
                          session.weakTopics.map((w) => (
                            <span key={w} className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                              {w}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground">Technology Feedback</h4>
                      <div className="mt-1 space-y-1.5">
                        {Object.entries(session.technologyFeedback).map(([tech, fb]) => (
                          <div key={tech} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                            <p className="font-semibold text-navy-900">{tech}</p>
                            <p className="text-slate-600">{fb}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
