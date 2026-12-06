import React from 'react';
import { AlertCircle, CheckCircle2, Clock, PackageCheck } from 'lucide-react';
import { ItemStatus, ReportType } from '../types/portal';

interface StatusIndicatorProps {
  status: ItemStatus;
  type: ReportType;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, type }) => {
  if (status === 'returned') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#157347] dark:text-[#6DD58C] whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Returned</span>
      </span>
    );
  }

  if (status === 'pending_claim') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B00] dark:text-[#FBBF24] whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Pending Claim</span>
      </span>
    );
  }

  if (type === 'lost') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] whitespace-nowrap shrink-0">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Lost Item</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF] whitespace-nowrap shrink-0">
      <PackageCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Found Item</span>
    </span>
  );
};

export function formatShortDate(dateStr: string): string {
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(isoStr: string): string {
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
