import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        connected: 'border-teal-500/30 bg-teal-50 text-teal-700',
        disconnected: 'border-red-500/30 bg-red-50 text-red-700',
        warning: 'border-amber-500/30 bg-amber-50 text-amber-800',
        checking: 'border-blue-500/30 bg-blue-50 text-blue-700',
        neutral: 'border-slate-300 bg-slate-100 text-slate-700',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

const dotColors: Record<NonNullable<VariantProps<typeof badgeVariants>['variant']>, string> = {
  connected: 'bg-teal-600',
  disconnected: 'bg-red-600',
  warning: 'bg-amber-600',
  checking: 'bg-blue-600 animate-pulse',
  neutral: 'bg-slate-500',
};

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  label: string;
  showDot?: boolean;
}

export function StatusBadge({
  className,
  variant = 'neutral',
  label,
  showDot = true,
  ...props
}: StatusBadgeProps) {
  const resolvedVariant = variant ?? 'neutral';
  return (
    <span className={cn(badgeVariants({ variant: resolvedVariant }), className)} {...props}>
      {showDot && <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', dotColors[resolvedVariant])} />}
      {label}
    </span>
  );
}
