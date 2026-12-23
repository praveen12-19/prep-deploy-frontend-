import { apiClient } from '@/services/apiClient';
import type {
  AdminDashboardData,
  AgentActivityItem,
  AssessmentAttempt,
  AssociateDashboardData,
  AssociateSummary,
  ClientAccount,
  DiagnosticAttempt,
  DifficultyLevel,
  InterviewSession,
  LearningMaterial,
  LoginResponse,
  PresentationEvaluation,
  ReadinessRecord,
  ReadinessReport,
  TechnologyItem,
  User,
} from '@/types/portal';

export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { email, password });
    return data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/auth/me');
    return data;
  },
  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },
};

export interface UpsertAccountPayload {
  name: string;
  description: string;
  difficulty: DifficultyLevel;
  passingScore: number;
  technologies: TechnologyItem[];
}

export const adminApi = {
  getDashboard: async (): Promise<AdminDashboardData> => {
    const { data } = await apiClient.get<AdminDashboardData>('/admin/dashboard');
    return data;
  },
  listAccounts: async (): Promise<ClientAccount[]> => {
    const { data } = await apiClient.get<ClientAccount[]>('/admin/accounts');
    return data;
  },
  createAccount: async (payload: UpsertAccountPayload): Promise<ClientAccount> => {
    const { data } = await apiClient.post<ClientAccount>('/admin/accounts', payload);
    return data;
  },
  updateAccount: async (id: number, payload: UpsertAccountPayload): Promise<ClientAccount> => {
    const { data } = await apiClient.put<ClientAccount>(`/admin/accounts/${id}`, payload);
    return data;
  },
  listAssociates: async (): Promise<AssociateSummary[]> => {
    const { data } = await apiClient.get<AssociateSummary[]>('/admin/associates');
    return data;
  },
  assignAssociate: async (associateId: number, clientAccountId: number): Promise<AssociateSummary> => {
    const { data } = await apiClient.post<AssociateSummary>('/admin/assignments', {
      associateId,
      clientAccountId,
    });
    return data;
  },
  unassignAssociate: async (associateId: number): Promise<AssociateSummary> => {
    const { data } = await apiClient.delete<AssociateSummary>(`/admin/assignments/${associateId}`);
    return data;
  },
};

export const associateApi = {
  getDashboard: async (): Promise<AssociateDashboardData> => {
    const { data } = await apiClient.get<AssociateDashboardData>('/associate/dashboard');
    return data;
  },
  getLatestDiagnostic: async (): Promise<DiagnosticAttempt | null> => {
    const { data } = await apiClient.get<DiagnosticAttempt | ''>('/associate/diagnostic/latest');
    return data || null;
  },
  startDiagnostic: async (useOfflineFallback = false): Promise<DiagnosticAttempt> => {
    const { data } = await apiClient.post<DiagnosticAttempt>('/associate/diagnostic/start', {
      useOfflineFallback,
    });
    return data;
  },
  submitDiagnostic: async (
    attemptId: number,
    answers: Record<string, string>,
  ): Promise<DiagnosticAttempt> => {
    const { data } = await apiClient.post<DiagnosticAttempt>(
      `/associate/diagnostic/${attemptId}/submit`,
      { answers },
    );
    return data;
  },
  listLearning: async (): Promise<LearningMaterial[]> => {
    const { data } = await apiClient.get<LearningMaterial[]>('/associate/learning');
    return data;
  },
  generateLearning: async (
    technology: string,
    topicHint = '',
    forceRegenerate = false,
    useOfflineFallback = false,
  ): Promise<LearningMaterial> => {
    const { data } = await apiClient.post<LearningMaterial>('/associate/learning/generate', {
      technology,
      topicHint,
      forceRegenerate,
      useOfflineFallback,
    });
    return data;
  },
  completeLearning: async (materialId: number): Promise<LearningMaterial> => {
    const { data } = await apiClient.post<LearningMaterial>(
      `/associate/learning/${materialId}/complete`,
    );
    return data;
  },
  getLatestInterview: async (): Promise<InterviewSession | null> => {
    const { data } = await apiClient.get<InterviewSession | ''>('/associate/interview/latest');
    return data || null;
  },
  startInterview: async (useOfflineFallback = false): Promise<InterviewSession> => {
    const { data } = await apiClient.post<InterviewSession>('/associate/interview/start', {
      useOfflineFallback,
    });
    return data;
  },
  replyInterview: async (
    sessionId: number,
    answer: string,
    useOfflineFallback = false,
  ): Promise<InterviewSession> => {
    const { data } = await apiClient.post<InterviewSession>(
      `/associate/interview/${sessionId}/reply`,
      { answer, useOfflineFallback },
    );
    return data;
  },
  getLatestAssessment: async (): Promise<AssessmentAttempt | null> => {
    const { data } = await apiClient.get<AssessmentAttempt | ''>('/associate/assessment/latest');
    return data || null;
  },
  startAssessment: async (
    attemptType: 'INITIAL' | 'REASSESSMENT',
    useOfflineFallback = false,
  ): Promise<AssessmentAttempt> => {
    const { data } = await apiClient.post<AssessmentAttempt>('/associate/assessment/start', {
      attemptType,
      useOfflineFallback,
    });
    return data;
  },
  answerAssessment: async (
    attemptId: number,
    questionId: string,
    selectedAnswer: string,
  ): Promise<AssessmentAttempt> => {
    const { data } = await apiClient.post<AssessmentAttempt>(
      `/associate/assessment/${attemptId}/answer`,
      { questionId, selectedAnswer },
    );
    return data;
  },
  getLatestPresentation: async (): Promise<PresentationEvaluation | null> => {
    const { data } = await apiClient.get<PresentationEvaluation | ''>(
      '/associate/presentation/latest',
    );
    return data || null;
  },
  submitPresentation: async (
    topic: string,
    transcript: string,
    useOfflineFallback = false,
  ): Promise<PresentationEvaluation> => {
    const { data } = await apiClient.post<PresentationEvaluation>(
      '/associate/presentation/submit',
      { topic, transcript, useOfflineFallback },
    );
    return data;
  },
  getReadinessHistory: async (): Promise<ReadinessRecord[]> => {
    const { data } = await apiClient.get<ReadinessRecord[]>('/associate/readiness/history');
    return data;
  },
  calculateReadiness: async (useOfflineFallback = false): Promise<ReadinessRecord> => {
    const { data } = await apiClient.post<ReadinessRecord>('/associate/readiness/calculate', {
      useOfflineFallback,
    });
    return data;
  },
};

export const reportsApi = {
  getMyReport: async (): Promise<ReadinessReport> => {
    const { data } = await apiClient.get<ReadinessReport>('/reports/me');
    return data;
  },
  getAssociateReport: async (associateId: number): Promise<ReadinessReport> => {
    const { data } = await apiClient.get<ReadinessReport>(`/reports/associates/${associateId}`);
    return data;
  },
};

export const agentActivityApi = {
  list: async (associateId?: number): Promise<AgentActivityItem[]> => {
    const { data } = await apiClient.get<AgentActivityItem[]>('/agent-activity', {
      params: associateId ? { associateId } : undefined,
    });
    return data;
  },
};
