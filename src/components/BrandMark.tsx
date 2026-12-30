
import { Crown } from 'lucide-react';
import Link from '@/components/Link';

export default function BrandMark({ to = '/' }: { to?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group transition-transform hover:scale-105"
    >
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 shadow-lg shadow-purple-500/40 ring-1 ring-white/20">
        <svg viewBox="0 0 40 40" className="h-8 w-8">
          <defs>
            <linearGradient id="z-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#e879ff" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <path
            d="M9 10 H32 L11 29 H31"
            fill="none"
            stroke="url(#z-gradient)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <Crown className="absolute -top-2 -right-1 h-4 w-4 text-yellow-300 drop-shadow-[0_0_5px_#facc15]" />
      </span>

      <span className="text-lg font-black tracking-[0.2em] bg-gradient-to-r from-white via-purple-200 to-cyan-300 bg-clip-text text-transparent">
        ZORVIQUE
      </span>
    </Link>
  );
}
