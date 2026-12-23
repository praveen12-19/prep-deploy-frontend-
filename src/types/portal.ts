export type Role = 'ADMIN' | 'ASSOCIATE';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';
export type ContentSource = 'GEMINI' | 'GROQ' | 'OFFLINE_PRACTICE';

export interface User {
  id: number;
  email: string;
  fullName: string;
  employeeId: string | null;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface TechnologyItem {
  name: string;
  weightage: number;
}

export interface ClientAccount {
  id: number;
  name: string;
  description: string;
  difficulty: DifficultyLevel;
  passingScore: number;
  assessmentWeight: number;
  interviewWeight: number;
  presentationWeight: number;
  technologies: TechnologyItem[];
  assignedAssociatesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssociateSummary {
  id: number;
  fullName: string;
  email: string;
  employeeId: string | null;
  assignedAccountId: number | null;
  assignedAccountName: string | null;
  latestReadinessScore: number | null;
  passingScore: number | null;
  readinessStatus: string;
  improvementCyclesUsed: number;
  trainerEscalationRequired: boolean;
  assignedAt: string | null;
}

export interface AdminDashboardData {
  totalAssociates: number;
  totalClientAccounts: number;
  readyForDeploymentCount: number;
  needsImprovementCount: number;
  escalationCount: number;
  readinessDistribution: Array<{ label: string; count: number }>;
  associates: AssociateSummary[];
}

export interface JourneyStep {
  key: string;
  label: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  path: string;
}

export interface AssociateDashboardData {
  employeeName: string;
  employeeId: string | null;
  assignedAccount: ClientAccount | null;
  currentReadinessScore: number | null;
  passingScore: number | null;
  readinessStatus: string;
  preparationProgressPercent: number;
  improvementCyclesUsed: number;
  maxImprovementCycles: number;
  improvementPlanActive: boolean;
  trainerEscalationRequired: boolean;
  readyForReassessment: boolean;
  pendingWeakTechnologies: string[];
  weakAreas: string[];
  recommendedNextAction: string;
  recommendedNextPath: string;
  journeySteps: JourneyStep[];
  aiMode: ContentSource;
}

export interface McqPublicQuestion {
  id: string;
  technology: string;
  difficulty: DifficultyLevel;
  question: string;
  options: string[];
}

export interface McqResultItem {
  questionId: string;
  technology: string;
  difficulty: DifficultyLevel;
  question: string;
  options: string[];
  selectedAnswer: string;
  correctAnswer: string;
  correct: boolean;
  explanation: string;
}

export interface DiagnosticAttempt {
  id: number;
  status: 'IN_PROGRESS' | 'COMPLETED';
  source: ContentSource;
  overallScore: number | null;
  technologyScores: Record<string, number>;
  strongSkills: string[];
  weakSkills: string[];
  questions: McqPublicQuestion[];
  results: McqResultItem[];
  startedAt: string;
  completedAt: string | null;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface LearningMaterial {
  id: number;
  technology: string;
  topicTitle: string;
  triggerSource: string;
  improvementCycle: number;
  source: ContentSource;
  conceptExplanation: string;
  keyPoints: string[];
  practicalExample: string;
  codeExample: string | null;
  flashcards: Flashcard[];
  interviewQuestions: string[];
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface InterviewMessage {
  role: 'INTERVIEWER' | 'ASSOCIATE';
  content: string;
  technology: string;
  questionNumber: number;
  timestamp: string;
}

export interface InterviewSession {
  id: number;
  status: 'IN_PROGRESS' | 'COMPLETED';
  source: ContentSource;
  maxQuestions: number;
  currentQuestionNumber: number;
  targetWeakTopics: string[];
  messages: InterviewMessage[];
  overallScore: number | null;
  technologyFeedback: Record<string, string>;
  strengths: string[];
  weakTopics: string[];
  suggestedImprovements: string[];
  recommendedLearningTopics: string[];
  startedAt: string;
  completedAt: string | null;
}

export interface AssessmentAttempt {
  id: number;
  attemptType: 'INITIAL' | 'REASSESSMENT';
  improvementCycle: number;
  status: 'IN_PROGRESS' | 'COMPLETED';
  source: ContentSource;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  currentDifficulty: DifficultyLevel;
  targetTechnologies: string[];
  currentQuestion: McqPublicQuestion | null;
  results: McqResultItem[];
  technologyScores: Record<string, number>;
  weakAreas: string[];
  overallPercentage: number | null;
  startedAt: string;
  completedAt: string | null;
}

export interface PresentationEvaluation {
  id: number;
  topic: string;
  transcript: string;
  source: ContentSource;
  evaluationModeNote: string;
  overallScore: number;
  contentAccuracyScore: number;
  technicalUnderstandingScore: number;
  clarityScore: number;
  structureScore: number;
  relevanceScore: number;
  categoryFeedback: Record<string, string>;
  strengths: string[];
  suggestions: string[];
  createdAt: string;
}

export interface ReadinessRecord {
  id: number;
  versionNumber: number;
  improvementCycle: number;
  weightedAssessmentScore: number | null;
  interviewScore: number | null;
  presentationScore: number | null;
  finalReadinessScore: number | null;
  passingScore: number;
  status: string;
  trainerEscalationRequired: boolean;
  technologyScores: Record<string, number>;
  strongSkills: string[];
  weakSkills: string[];
  recommendation: string;
  calculationBreakdown: Record<string, unknown>;
  createdAt: string;
}

export interface ReadinessReport {
  associateId: number;
  associateName: string;
  employeeId: string | null;
  clientAccount: ClientAccount | null;
  latestReadiness: ReadinessRecord | null;
  readinessHistory: ReadinessRecord[];
  latestInterview: InterviewSession | null;
  latestPresentation: PresentationEvaluation | null;
  latestDiagnostic: DiagnosticAttempt | null;
  strengths: string[];
  weakAreas: string[];
  recommendedImprovements: string[];
  improvementCyclesUsed: number;
  trainerEscalationRequired: boolean;
  summaryText: string;
}

export interface AgentActivityItem {
  id: number;
  associateId: number | null;
  associateName: string | null;
  clientAccountId: number | null;
  clientAccountName: string | null;
  agentName: string;
  sourceAgent: string | null;
  targetAgent: string | null;
  actionPerformed: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  outputSummary: string;
  createdAt: string;
  updatedAt: string;
}
