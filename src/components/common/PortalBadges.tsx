import { StatusBadge } from '@/components/ui/status-badge';
import type { ContentSource } from '@/types/portal';

export function ReadinessStatusBadge({ status, escalated }: { status: string; escalated?: boolean }) {
  if (escalated) {
    return <StatusBadge variant="disconnected" label="Human Trainer Review Required" />;
  }
  switch (status) {
    case 'READY_FOR_DEPLOYMENT':
      return <StatusBadge variant="connected" label="Ready for Deployment" />;
    case 'NEEDS_IMPROVEMENT':
      return <StatusBadge variant="warning" label="Needs Improvement" />;
    case 'IN_PROGRESS':
      return <StatusBadge variant="checking" label="In Progress" />;
    case 'NOT_EVALUATED':
    default:
      return <StatusBadge variant="neutral" label="Not Evaluated" />;
  }
}

export function SourceBadge({ source }: { source: ContentSource | string }) {
  if (source === 'GEMINI') {
    return <StatusBadge variant="connected" label="Live Gemini AI" />;
  }
  return <StatusBadge variant="warning" label="Offline Practice Mode" />;
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const upper = difficulty.toUpperCase();
  if (upper === 'HARD') {
    return <StatusBadge variant="disconnected" label="Hard" showDot={false} />;
  }
  if (upper === 'EASY') {
    return <StatusBadge variant="connected" label="Easy" showDot={false} />;
  }
  return <StatusBadge variant="checking" label="Medium" showDot={false} />;
}

export function AgentStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'COMPLETED':
      return <StatusBadge variant="connected" label="Completed" />;
    case 'RUNNING':
      return <StatusBadge variant="checking" label="Running" />;
    case 'FAILED':
      return <StatusBadge variant="disconnected" label="Failed" />;
    default:
      return <StatusBadge variant="neutral" label="Pending" />;
  }
}
