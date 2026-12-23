import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { SourceBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { associateApi } from '@/services/portalApi';
import { normalizeApiError } from '@/lib/apiError';
import type { AssociateDashboardData, LearningMaterial } from '@/types/portal';

type ActiveTab = 'notes' | 'flashcards' | 'interview';

export function QuickLearnPage() {
  const { showToast } = useToast();
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [dashboard, setDashboard] = useState<AssociateDashboardData | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('notes');
  const [manualTech, setManualTech] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [mats, dash] = await Promise.all([
        associateApi.listLearning(),
        associateApi.getDashboard(),
      ]);
      setMaterials(mats);
      setDashboard(dash);
      if (mats.length > 0 && !selectedId) {
        setSelectedId(mats[0].id);
      }
      if (dash.assignedAccount?.technologies.length && !manualTech) {
        setManualTech(dash.weakAreas[0] ?? dash.assignedAccount.technologies[0].name);
      }
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = materials.find((m) => m.id === selectedId) ?? materials[0] ?? null;

  const handleGenerate = async (offline = false) => {
    if (!manualTech) return;
    setWorking(true);
    try {
      const created = await associateApi.generateLearning(manualTech, '', false, offline);
      showToast(`Learning material ready for ${created.technology}.`, 'success');
      const mats = await associateApi.listLearning();
      setMaterials(mats);
      setSelectedId(created.id);
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleMarkComplete = async (id: number) => {
    setWorking(true);
    try {
      const updated = await associateApi.completeLearning(id);
      setMaterials((prev) => prev.map((m) => (m.id === id ? updated : m)));
      showToast('Topic marked as completed.', 'success');
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error');
    } finally {
      setWorking(false);
    }
  };

  return (
    <PortalLayout
      title="Quick Learn"
      subtitle="Quick Learn Agent — cached personalized notes, flashcards, and interview prep"
    >
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="manual-tech" className="text-sm font-medium text-navy-900">
                Topic:
              </label>
              <select
                id="manual-tech"
                value={manualTech}
                onChange={(e) => setManualTech(e.target.value)}
                className="h-9 rounded-lg border border-input bg-white px-3 text-sm"
              >
                {(dashboard?.assignedAccount?.technologies ?? []).map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="accent"
                size="sm"
                disabled={working || !manualTech}
                onClick={() => void handleGenerate(false)}
                data-testid="generate-learning-btn"
              >
                <Sparkles className="h-4 w-4" />
                {working ? 'Generating...' : 'Generate Learning Material'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={working || !manualTech}
                onClick={() => void handleGenerate(true)}
              >
                Offline Practice Module
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <LoadingIndicator label="Loading personalized learning modules..." />
        ) : materials.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-12 text-center">
              <BookOpen className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-semibold text-navy-900">No learning modules yet</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Complete Skill Analysis to auto-generate weak-topic modules, or click Generate
                Learning Material above.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <aside className="space-y-2.5 lg:col-span-4">
              {materials.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  data-testid={`learning-item-${m.id}`}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selected?.id === m.id
                      ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                      : 'border-border bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-navy-900">{m.technology}</p>
                    {m.completed && <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{m.topicTitle}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      {m.improvementCycle > 0 ? `Cycle ${m.improvementCycle}` : m.triggerSource}
                    </span>
                    <SourceBadge source={m.source} />
                  </div>
                </button>
              ))}
            </aside>

            {selected && (
              <Card className="lg:col-span-8">
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle>{selected.topicTitle}</CardTitle>
                      <CardDescription>
                        {selected.technology} · Triggered by {selected.triggerSource}
                        {selected.improvementCycle > 0 ? ` (Improvement Cycle ${selected.improvementCycle})` : ''}
                      </CardDescription>
                    </div>
                    <Button
                      variant={selected.completed ? 'outline' : 'teal'}
                      size="sm"
                      disabled={selected.completed || working}
                      onClick={() => void handleMarkComplete(selected.id)}
                      data-testid="mark-learning-complete-btn"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {selected.completed ? 'Completed' : 'Mark Topic Completed'}
                    </Button>
                  </div>

                  <div className="flex gap-2 border-b pt-4">
                    {(['notes', 'flashcards', 'interview'] as ActiveTab[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`border-b-2 px-3 py-2 text-sm font-medium transition ${
                          activeTab === tab
                            ? 'border-blue-600 text-blue-700'
                            : 'border-transparent text-muted-foreground hover:text-navy-900'
                        }`}
                      >
                        {tab === 'notes'
                          ? 'Notes'
                          : tab === 'flashcards'
                            ? 'Flashcards'
                            : 'Interview Preparation'}
                      </button>
                    ))}
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  {activeTab === 'notes' && (
                    <>
                      <div className="space-y-1.5">
                        <h4 className="text-sm font-semibold text-navy-900">Concept Overview</h4>
                        <p className="text-sm leading-relaxed text-slate-700">
                          {selected.conceptExplanation}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-sm font-semibold text-navy-900">Key Points</h4>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                          {selected.keyPoints.map((kp, i) => (
                            <li key={i}>{kp}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Practical Example
                        </h4>
                        <p className="mt-1 text-sm text-slate-800">{selected.practicalExample}</p>
                      </div>
                      {selected.codeExample && (
                        <div className="space-y-1.5">
                          <h4 className="text-sm font-semibold text-navy-900">Code Example</h4>
                          <pre className="overflow-x-auto rounded-xl bg-navy-950 p-4 text-xs leading-relaxed text-slate-100">
                            <code>{selected.codeExample}</code>
                          </pre>
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'flashcards' && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {selected.flashcards.map((fc, i) => (
                        <div key={i} className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                          <p className="text-xs font-semibold uppercase text-teal-700">Card {i + 1}</p>
                          <p className="mt-2 text-sm font-semibold text-navy-900">{fc.front}</p>
                          <p className="mt-2 border-t border-teal-200 pt-2 text-xs text-slate-700">
                            {fc.back}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'interview' && (
                    <div className="space-y-2.5">
                      {selected.interviewQuestions.map((q, i) => (
                        <div key={i} className="rounded-lg border bg-slate-50 p-3.5 text-sm text-navy-900">
                          <span className="font-semibold text-blue-700">Q{i + 1}. </span>
                          {q}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
