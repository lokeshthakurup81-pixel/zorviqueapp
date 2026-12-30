
import Link from '@/components/Link';

export default function BrandMark({ to = '/' }: { to?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 group"
    >
      <img
        src="/zorvique-crowned-z-logo.png"
        alt="ZORVIQUE Royal Crown Z Logo"
        className="h-11 w-11 rounded-xl object-cover
        shadow-lg shadow-blue-500/30
        transition-transform duration-300
        group-hover:scale-110"
      />

      <span className="text-lg font-black tracking-[0.2em]
        bg-gradient-to-r from-white via-blue-200 to-cyan-400
        bg-clip-text text-transparent">
        ZORVIQUE
      </span>
    </Link>
  );
}
