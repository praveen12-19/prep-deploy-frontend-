import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart2, UserCheck } from 'lucide-react';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ReadinessStatusBadge } from '@/components/common/PortalBadges';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/contexts/ToastContext';
import { adminApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { normalizeApiError } from '@/lib/apiError';
import type { AdminDashboardData, AssociateSummary, ClientAccount } from '@/types/portal';

function buildDefaultSelections(assocList: AssociateSummary[]) {
  const defaults: Record<number, number> = {};
  for (const a of assocList) {
    defaults[a.id] = a.assignedAccountId ?? 0;
  }
  return defaults;
}

export function AssociatesPage() {
  const { showToast } = useToast();
  const [associates, setAssociates] = useState<AssociateSummary[]>(
    () => dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES) ?? [],
  );
  const [accounts, setAccounts] = useState<ClientAccount[]>(
    () => dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS) ?? [],
  );
  const [selectedAccount, setSelectedAccount] = useState<Record<number, number>>(() =>
    buildDefaultSelections(
      dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES) ?? [],
    ),
  );
  const [loading, setLoading] = useState<boolean>(
    () =>
      !dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES) ||
      !dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS),
  );
  const [assigningId, setAssigningId] = useState<number | null>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [assocList, accList] = await Promise.all([
        adminApi.listAssociates(),
        adminApi.listAccounts(),
      ]);
      dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, assocList);
      dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, accList);
      setAssociates(assocList);
      setAccounts(accList);
      setSelectedAccount((prev) => ({
        ...buildDefaultSelections(assocList),
        ...prev,
      }));
    } catch (err) {
      if (!silent) showToast(normalizeApiError(err).message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const hasCache =
      dataCache.get(CACHE_KEYS.ADMIN_ASSOCIATES) !== undefined &&
      dataCache.get(CACHE_KEYS.ADMIN_ACCOUNTS) !== undefined;
    void load(hasCache);
    const unsubAssociates = dataCache.subscribe(CACHE_KEYS.ADMIN_ASSOCIATES, () => {
      const updated = dataCache.get<AssociateSummary[]>(CACHE_KEYS.ADMIN_ASSOCIATES);
      if (updated !== undefined) {
        setAssociates(updated);
        setSelectedAccount((prev) => ({
          ...buildDefaultSelections(updated),
          ...prev,
        }));
      }
    });
    const unsubAccounts = dataCache.subscribe(CACHE_KEYS.ADMIN_ACCOUNTS, () => {
      const updated = dataCache.get<ClientAccount[]>(CACHE_KEYS.ADMIN_ACCOUNTS);
      if (updated !== undefined) {
        setAccounts(updated);
      }
    });
    return () => {
      unsubAssociates();
      unsubAccounts();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAssign = async (associateId: number) => {
    const accountId = selectedAccount[associateId] ?? 0;
    const current = associates.find((a) => a.id === associateId);
    if (!accountId && !current?.assignedAccountId) {
      showToast('No project selected — associate remains unassigned.', 'info');
      return;
    }
    setAssigningId(associateId);
    try {
      const updated = accountId
        ? await adminApi.assignAssociate(associateId, accountId)
        : await adminApi.unassignAssociate(associateId);
      // Update UI and shared caches immediately without waiting for another full reload
      const nextAssociates = associates.map((a) => (a.id === updated.id ? updated : a));
      setAssociates(nextAssociates);
      setSelectedAccount((prev) => ({ ...prev, [associateId]: updated.assignedAccountId ?? 0 }));
      dataCache.set(CACHE_KEYS.ADMIN_ASSOCIATES, nextAssociates);
      const dash = dataCache.get<AdminDashboardData>(CACHE_KEYS.ADMIN_DASHBOARD);
      if (dash) {
        dataCache.set(CACHE_KEYS.ADMIN_DASHBOARD, {
          ...dash,
          associates: nextAssociates,
        });
      }
      dataCache.invalidate(CACHE_KEYS.report(String(associateId)));
      showToast(
        accountId ? 'Associate assigned successfully.' : 'Associate unassigned successfully.',
        'success',
      );
      // Refresh authoritative counts silently in background
      void Promise.all([
        adminApi.listAccounts().then((accs) => {
          dataCache.set(CACHE_KEYS.ADMIN_ACCOUNTS, accs);
          setAccounts(accs);
        }),
        adminApi.getDashboard().then((d) => dataCache.set(CACHE_KEYS.ADMIN_DASHBOARD, d)),
      ]).catch(() => undefined);
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error');
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <PortalLayout
      title="Associates & Assignment"
      subtitle="Assign employees to configured client accounts and monitor readiness"
    >
      <Card>
        <CardHeader>
          <CardTitle>Associates</CardTitle>
          <CardDescription>
            Each associate holds one active client account assignment for focused preparation.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <LoadingIndicator label="Loading associates..." />
          ) : (
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2.5 pr-4">Employee</th>
                  <th className="py-2.5 pr-4">Assigned Account</th>
                  <th className="py-2.5 pr-4">Readiness Score</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Assign Account</th>
                  <th className="py-2.5 text-right">Report</th>
                </tr>
              </thead>
              <tbody>
                {associates.map((a) => (
                  <tr key={a.id} data-testid={`associate-row-${a.employeeId}`} className="border-b last:border-b-0">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-navy-900">{a.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.employeeId} · {a.email}
                      </p>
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
                      {a.improvementCyclesUsed > 0 && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Improvement cycles: {a.improvementCyclesUsed}/2
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Select client account for ${a.fullName}`}
                          value={selectedAccount[a.id] ?? 0}
                          onChange={(e) =>
                            setSelectedAccount((prev) => ({
                              ...prev,
                              [a.id]: Number(e.target.value),
                            }))
                          }
                          className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs"
                        >
                          <option value={0}>Unassigned</option>
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                        {(() => {
                          const isUnassignAction =
                            (selectedAccount[a.id] ?? 0) === 0 && Boolean(a.assignedAccountId);
                          return (
                            <Button
                              size="sm"
                              variant={isUnassignAction ? 'outline' : 'teal'}
                              disabled={assigningId === a.id}
                              onClick={() => void handleAssign(a.id)}
                              data-testid={`assign-btn-${a.employeeId}`}
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              {assigningId === a.id
                                ? 'Saving...'
                                : isUnassignAction
                                  ? 'Unassign'
                                  : 'Assign'}
                            </Button>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <Link to={`/admin/reports/${a.id}`}>
                        <Button variant="outline" size="sm">
                          <FileBarChart2 className="h-3.5 w-3.5" />
                          Report
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </PortalLayout>
  );
}
