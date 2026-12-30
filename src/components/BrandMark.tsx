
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

   <img
  src="/zorvique-crowned-z-logo.png"
  alt="ZORVIQUE Royal Crown Z Logo"
  className="h-11 w-11 object-contain"
/>
        ZORVIQUE
      </span>
    </Link>
  );
}
