import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { LoginPage } from '@/pages/LoginPage';
import { SystemStatusPage } from '@/pages/SystemStatusPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { ClientAccountsPage } from '@/pages/admin/ClientAccountsPage';
import { AssociatesPage } from '@/pages/admin/AssociatesPage';
import { AssociateDashboardPage } from '@/pages/associate/AssociateDashboardPage';
import { SkillAnalysisPage } from '@/pages/associate/SkillAnalysisPage';
import { QuickLearnPage } from '@/pages/associate/QuickLearnPage';
import { MockInterviewPage } from '@/pages/associate/MockInterviewPage';
import { AssessmentPage } from '@/pages/associate/AssessmentPage';
import { PresentationPage } from '@/pages/associate/PresentationPage';
import { ReadinessPage } from '@/pages/associate/ReadinessPage';
import { AgentActivityPage } from '@/pages/shared/AgentActivityPage';
import { ReadinessReportPage } from '@/pages/shared/ReadinessReportPage';
import type { Role } from '@/types/portal';
import type { ReactElement } from 'react';

function ProtectedRoute({ allowedRole, children }: { allowedRole: Role; children: ReactElement }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <LoadingIndicator label="Restoring session..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== allowedRole) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/associate'} replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <LoadingIndicator label="Loading Prep & Deploy..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/associate'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/status" element={<SystemStatusPage />} />

      {/* Admin / Trainer Routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/accounts" element={<ProtectedRoute allowedRole="ADMIN"><ClientAccountsPage /></ProtectedRoute>} />
      <Route path="/admin/associates" element={<ProtectedRoute allowedRole="ADMIN"><AssociatesPage /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute allowedRole="ADMIN"><ReadinessReportPage /></ProtectedRoute>} />
      <Route path="/admin/reports/:associateId" element={<ProtectedRoute allowedRole="ADMIN"><ReadinessReportPage /></ProtectedRoute>} />
      <Route path="/admin/agent-activity" element={<ProtectedRoute allowedRole="ADMIN"><AgentActivityPage /></ProtectedRoute>} />

      {/* Associate Routes */}
      <Route path="/associate" element={<ProtectedRoute allowedRole="ASSOCIATE"><AssociateDashboardPage /></ProtectedRoute>} />
      <Route path="/associate/skill-analysis" element={<ProtectedRoute allowedRole="ASSOCIATE"><SkillAnalysisPage /></ProtectedRoute>} />
      <Route path="/associate/quick-learn" element={<ProtectedRoute allowedRole="ASSOCIATE"><QuickLearnPage /></ProtectedRoute>} />
      <Route path="/associate/mock-interview" element={<ProtectedRoute allowedRole="ASSOCIATE"><MockInterviewPage /></ProtectedRoute>} />
      <Route path="/associate/assessment" element={<ProtectedRoute allowedRole="ASSOCIATE"><AssessmentPage /></ProtectedRoute>} />
      <Route path="/associate/presentation" element={<ProtectedRoute allowedRole="ASSOCIATE"><PresentationPage /></ProtectedRoute>} />
      <Route path="/associate/readiness" element={<ProtectedRoute allowedRole="ASSOCIATE"><ReadinessPage /></ProtectedRoute>} />
      <Route path="/associate/reports" element={<ProtectedRoute allowedRole="ASSOCIATE"><ReadinessReportPage /></ProtectedRoute>} />
      <Route path="/associate/agent-activity" element={<ProtectedRoute allowedRole="ASSOCIATE"><AgentActivityPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
