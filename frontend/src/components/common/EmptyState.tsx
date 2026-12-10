import { CalendarX } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-xl py-12 px-6 text-center">
      <div className="w-11 h-11 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center mx-auto mb-3">
        <CalendarX className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-headline text-lg font-bold text-on-surface">
        {title}
      </h3>
      <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
