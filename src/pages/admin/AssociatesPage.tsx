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
import { normalizeApiError } from '@/lib/apiError';
import type { AssociateSummary, ClientAccount } from '@/types/portal';

export function AssociatesPage() {
  const { showToast } = useToast();
  const [associates, setAssociates] = useState<AssociateSummary[]>([]);
  const [accounts, setAccounts] = useState<ClientAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [assocList, accList] = await Promise.all([
        adminApi.listAssociates(),
        adminApi.listAccounts(),
      ]);
      setAssociates(assocList);
      setAccounts(accList);
      const defaults: Record<number, number> = {};
      for (const a of assocList) {
        defaults[a.id] = a.assignedAccountId ?? accList[0]?.id ?? 0;
      }
      setSelectedAccount(defaults);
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

  const handleAssign = async (associateId: number) => {
    const accountId = selectedAccount[associateId];
    if (!accountId) {
      showToast('Please select a client account first.', 'error');
      return;
    }
    setAssigningId(associateId);
    try {
      await adminApi.assignAssociate(associateId, accountId);
      showToast('Associate assigned successfully.', 'success');
      await load();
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
                          value={selectedAccount[a.id] ?? ''}
                          onChange={(e) =>
                            setSelectedAccount((prev) => ({
                              ...prev,
                              [a.id]: Number(e.target.value),
                            }))
                          }
                          className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs"
                        >
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </select>
                        <Button
                          size="sm"
                          variant="teal"
                          disabled={assigningId === a.id || accounts.length === 0}
                          onClick={() => void handleAssign(a.id)}
                          data-testid={`assign-btn-${a.employeeId}`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {assigningId === a.id ? 'Saving...' : 'Assign'}
                        </Button>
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
