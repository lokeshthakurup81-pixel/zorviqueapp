import { Loader2 } from 'lucide-react';

type LoadingScreenProps = {
  label?: string;
  inline?: boolean;
};

export default function LoadingScreen({ label = 'Loading ZORVIQUE', inline = false }: LoadingScreenProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-ink-300 ${inline ? 'py-10' : 'min-h-screen'}`}>
      <Loader2 className="h-7 w-7 animate-spin text-neon-blue" aria-hidden />
      <p className="text-sm">{label}</p>
    </div>
  );
}
