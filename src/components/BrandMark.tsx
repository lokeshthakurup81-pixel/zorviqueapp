import { Zap } from 'lucide-react';
import Link from '@/components/Link';

export default function BrandMark({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 transition hover:opacity-90">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950 shadow-lg shadow-neon-purple/30">
        <Zap className="h-5 w-5" aria-hidden />
      </span>
      <span className="text-lg font-bold tracking-[0.2em] text-white">ZORVIQUE</span>
    </Link>
  );
}
