import { useEffect } from 'react';
import { navigate } from '@/lib/navigation';
import LoadingScreen from '@/components/LoadingScreen';

export default function Redirect({ to }: { to: string }) {
  useEffect(() => {
    navigate(to, { replace: true });
  }, [to]);

  return <LoadingScreen label="Redirecting" />;
}
