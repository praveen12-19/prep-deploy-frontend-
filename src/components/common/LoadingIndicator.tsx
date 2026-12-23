import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingIndicatorProps {
  label?: string;
  className?: string;
}

export function LoadingIndicator({ label = 'Checking system status...', className }: LoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="health-loading"
      className={cn(
        'flex items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm font-medium text-blue-900',
        className,
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
