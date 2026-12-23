import { AlertTriangle, Database, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title: string;
  description: string;
  variant?: 'backend' | 'database';
  onRetry?: () => void;
  retryDisabled?: boolean;
  className?: string;
}

export function ErrorState({
  title,
  description,
  variant = 'backend',
  onRetry,
  retryDisabled = false,
  className,
}: ErrorStateProps) {
  const Icon = variant === 'database' ? Database : AlertTriangle;

  return (
    <div
      role="alert"
      data-testid="health-error-alert"
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50/80 p-4 text-red-950 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-red-100 p-2 text-red-700">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="text-sm text-red-800">{description}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={retryDisabled}
          className="shrink-0 border-red-200 bg-white text-red-900 hover:bg-red-100"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry Check
        </Button>
      )}
    </div>
  );
}
