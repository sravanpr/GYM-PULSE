import React from 'react';
import { MemberStatus } from '../types/database';

export const StatusBadge: React.FC<{ status: MemberStatus; daysLeft: number | null }> = ({
  status,
  daysLeft,
}) => {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Active {daysLeft !== null ? `(${daysLeft}d)` : ''}
      </span>
    );
  }
  if (status === 'EXPIRING_SOON') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
        {daysLeft === 0 ? 'Expires Today' : `Expiring (${daysLeft}d)`}
      </span>
    );
  }
  if (status === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        Expired {daysLeft !== null ? `(${Math.abs(daysLeft)}d ago)` : ''}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
      No Plan
    </span>
  );
};
