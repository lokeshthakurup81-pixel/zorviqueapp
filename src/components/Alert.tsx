import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

type AlertProps = {
  tone?: 'error' | 'success' | 'info';
  children: ReactNode;
};

const TONES = {
  error: { box: 'border-rose-400/30 bg-rose-500/10 text-rose-100', Icon: AlertTriangle },
  success: { box: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100', Icon: CheckCircle2 },
  info: { box: 'border-neon-blue/30 bg-neon-blue/10 text-ink-100', Icon: Info },
} as const;

export default function Alert({ tone = 'error', children }: AlertProps) {
  const { box, Icon } = TONES[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${box}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 leading-relaxed">{children}</div>
    </div>
  );
}
