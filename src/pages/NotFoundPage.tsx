import Button from '@/components/Button';
import Link from '@/components/Link';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center animate-fade-up">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-neon-blue">404</p>
      <h1 className="text-2xl font-semibold text-white">This page does not exist</h1>
      <p className="max-w-sm text-sm text-ink-300">The link may be broken or the page may have moved.</p>
      <Link to="/home">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}
