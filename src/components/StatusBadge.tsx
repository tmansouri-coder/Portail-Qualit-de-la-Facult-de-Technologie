import { CheckCircle2, Clock, Forward, Inbox } from 'lucide-react';
import type { ConcernStatus } from '../types/portal';

interface StatusBadgeProps {
  status: ConcernStatus;
}

const STATUS_STYLE: Record<
  ConcernStatus,
  { color: string; Icon: typeof Inbox }
> = {
  مستلم: {
    color: 'text-[#1D4ED8]',
    Icon: Inbox,
  },
  محوَّل: {
    color: 'text-[#6B21A8]',
    Icon: Forward,
  },
  'قيد الدراسة': {
    color: 'text-[#9A6200]',
    Icon: Clock,
  },
  معالَج: {
    color: 'text-[#17692F]',
    Icon: CheckCircle2,
  },
};

export function StatusIndicator({ status }: StatusBadgeProps) {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE['مستلم'];
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${cfg.color}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
