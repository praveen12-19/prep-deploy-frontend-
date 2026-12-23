import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { DifficultyBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { adminApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AdminDashboardData, ClientAccount, DifficultyLevel } from '@/types/portal';

interface TechnologyFormItem {
  name: string;
  weightage: string;
}

const EMPTY_TECHS: TechnologyFormItem[] = [
  { name: 'Java', weightage: '30' },
  { name: 'Spring Boot', weightage: '30' },
  { name: 'SQL', weightage: '20' },
  { name: 'Microservices', weightage: '20' },
];

export function ClientAccountsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<ClientAccount[]>(
    () => dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS) ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => !dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS),
  );
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [passingScore, setPassingScore] = useState('75');
  const [technologies, setTechnologies] = useState<TechnologyFormItem[]>(EMPTY_TECHS);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAccounts = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const fresh = await adminApi.listAccounts();
      dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, fresh);
      setAccounts(fresh);
    } catch (err) {
      if (!silent) showToast(normalizeApiError(err).message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const hasCache = Boolean(dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS));
    void loadAccounts(hasCache);
    const unsub = dataCache.subscribe(CACHE_KEYS.ADMIN_ACCOUNTS, () => {
      const updated = dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS);
      if (updated) setAccounts(updated);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalWeightage = technologies.reduce((sum, t) => sum + (Number(t.weightage) || 0), 0);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setDifficulty('MEDIUM');
    setPassingScore('75');
    setTechnologies(EMPTY_TECHS.map((t) => ({ ...t })));
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (acc: ClientAccount) => {
    setEditingId(acc.id);
    setName(acc.name);
    setDescription(acc.description);
    setDifficulty(acc.difficulty);
    setPassingScore(String(acc.passingScore));
    setTechnologies(acc.technologies.map((t) => ({ name: t.name, weightage: String(t.weightage) })));
    setFormError(null);
    setShowForm(true);
  };

  const updateTech = (index: number, field: keyof TechnologyFormItem, value: string) => {
    const cleaned =
      field === 'weightage' ? value.replace(/^0+(?=\d)/, '') : value;
    setTechnologies((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: cleaned } : item)),
    );
  };

  const addTech = () => {
    setTechnologies((prev) => [...prev, { name: '', weightage: '' }]);
  };

  const removeTech = (index: number) => {
    setTechnologies((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !description.trim()) {
      setFormError('Client account name and description are required.');
      return;
    }
    if (technologies.length === 0 || technologies.some((t) => !t.name.trim())) {
      setFormError('Please provide a valid name for every technology.');
      return;
    }
    const parsedPassing = Number(passingScore);
    if (!passingScore.trim() || Number.isNaN(parsedPassing) || parsedPassing < 1 || parsedPassing > 100) {
      setFormError('Passing score must be between 1 and 100.');
      return;
    }
    if (technologies.some((t) => !t.weightage.trim() || Number(t.weightage) < 1 || Number(t.weightage) > 100)) {
      setFormError('Each technology weightage must be between 1 and 100%.');
      return;
    }
    if (Math.abs(totalWeightage - 100) > 0.01) {
      setFormError(`Total technology weightage must equal 100% (currently ${totalWeightage}%).`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        difficulty,
        passingScore: parsedPassing,
        technologies: technologies.map((t) => ({
          name: t.name.trim(),
          weightage: Number(t.weightage),
        })),
      };
      if (editingId) {
        const updated = await adminApi.updateAccount(editingId, payload);
        const nextList = accounts.map((a) => (a.id === updated.id ? updated : a));
        dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, nextList);
        setAccounts(nextList);
        showToast('Client account updated successfully.', 'success');
      } else {
        const created = await adminApi.createAccount(payload);
        const nextList = [...accounts, created].sort((a, b) => a.name.localeCompare(b.name));
        dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, nextList);
        setAccounts(nextList);
        const dash = dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD);
        if (dash) {
          dataCache.set(CACHE_KEYS.ADMIN_DASHBOARD, {
            ...dash,
            totalClientAccounts: nextList.length,
          });
        }
        showToast('Client account created successfully.', 'success');
      }
      setShowForm(false);
      // Sync Admin Dashboard and Associates silently in the background
      void Promise.all([
        adminApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ADMIN_DASHBOARD, d)),
        adminApi.listAssociates().then((list) => dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, list)),
      ]).catch(() => undefined);
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout
      title="Client Accounts"
      subtitle="Account Configuration Agent — define tech stacks, weightages, difficulty, and passing criteria"
      actions={
        <Button variant="accent" size="sm" onClick={openCreate} data-testid="new-account-btn">
          <Plus className="h-4 w-4" />
          New Client Account
        </Button>
      }
    >
      <div className="space-y-6">
        {showForm && (
          <Card className="border-blue-200 shadow-elevated">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Client Account' : 'Create Client Account'}</CardTitle>
              <CardDescription>
                Required technology weightages must sum to exactly 100%.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                {formError && (
                  <div
                    role="alert"
                    data-testid="account-form-error"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                  >
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="account-name" className="text-sm font-medium text-navy-900">
                      Client Account Name
                    </label>
                    <input
                      id="account-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Global Retail Platform"
                      className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="account-difficulty" className="text-sm font-medium text-navy-900">
                        Difficulty Level
                      </label>
                      <select
                        id="account-difficulty"
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                        className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                      >
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HARD">Hard</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="account-cutoff" className="text-sm font-medium text-navy-900">
                        Passing Score (%)
                      </label>
                      <input
                        id="account-cutoff"
                        type="number"
                        min={1}
                        max={100}
                        value={passingScore}
                        onChange={(e) => setPassingScore(e.target.value.replace(/^0+(?=\d)/, ''))}
                        placeholder="75"
                        className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="account-desc" className="text-sm font-medium text-navy-900">
                    Description
                  </label>
                  <textarea
                    id="account-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe client domain expectations and architecture goals..."
                    className="w-full rounded-lg border border-input bg-white p-3 text-sm"
                    required
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-navy-900">
                      Required Technologies &amp; Weightages
                    </span>
                    <span
                      data-testid="weightage-total"
                      className={`text-xs font-semibold ${
                        Math.abs(totalWeightage - 100) < 0.01 ? 'text-teal-700' : 'text-red-700'
                      }`}
                    >
                      Total: {totalWeightage}%
                    </span>
                  </div>
                  {technologies.map((tech, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        aria-label={`Technology ${idx + 1} name`}
                        value={tech.name}
                        onChange={(e) => updateTech(idx, 'name', e.target.value)}
                        placeholder="Technology name"
                        className="h-9 flex-1 rounded-lg border border-input bg-white px-3 text-sm"
                      />
                      <input
                        aria-label={`Technology ${idx + 1} weightage`}
                        type="number"
                        min={1}
                        max={100}
                        value={tech.weightage}
                        onChange={(e) => updateTech(idx, 'weightage', e.target.value)}
                        placeholder="e.g. 80"
                        className="h-9 w-24 rounded-lg border border-input bg-white px-3 text-sm"
                      />
                      <span className="text-xs text-muted-foreground">%</span>
                      {technologies.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTech(idx)}
                          aria-label={`Remove technology ${idx + 1}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={addTech}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Technology
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="teal" disabled={saving} data-testid="save-account-btn">
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Account'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <LoadingIndicator label="Loading client accounts..." />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {accounts.map((acc) => (
              <Card key={acc.id} data-testid={`account-card-${acc.id}`} className="border-t-4 border-t-navy-900">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{acc.name}</CardTitle>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <DifficultyBadge difficulty={acc.difficulty} />
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          Passing Cutoff: {acc.passingScore}%
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                          <Users className="h-3 w-3" /> {acc.assignedAssociatesCount} assigned
                        </span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => openEdit(acc)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </div>
                  <CardDescription className="pt-2">{acc.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    {acc.technologies.map((tech) => (
                      <div key={tech.name} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-navy-900">{tech.name}</span>
                          <span className="text-muted-foreground">{tech.weightage}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-500"
                            style={{ width: `${Math.min(100, tech.weightage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="border-t pt-2.5 text-xs text-muted-foreground">
                    Scoring Weights: Assessment {acc.assessmentWeight}% · Interview{' '}
                    {acc.interviewWeight}% · Presentation {acc.presentationWeight}%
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
