import { DatabaseZap } from 'lucide-react';
import BrandMark from '@/components/BrandMark';

export default function SetupRequired() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="card w-full max-w-lg p-6 sm:p-8 animate-fade-up">
        <div className="mb-6 flex items-center justify-between">
          <BrandMark />
          <DatabaseZap className="h-6 w-6 text-neon-blue" aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold text-white">Connect your Supabase project</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-300">
          ZORVIQUE needs your Supabase connection details before accounts, posts and profiles can work.
        </p>
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-200 marker:text-neon-purple">
          <li>Add the project URL as VITE_SUPABASE_URL and the public anon key as VITE_SUPABASE_ANON_KEY.</li>
          <li>Restart the app so the new values load.</li>
          <li>Never place the service role key in frontend code. It must stay on the server only.</li>
        </ol>
      </div>
    </div>
  );
}
