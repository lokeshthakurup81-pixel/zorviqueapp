import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  fullWidth?: boolean;
};

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-gradient-to-r from-neon-purple to-neon-blue font-semibold text-ink-950 shadow-lg shadow-neon-purple/20 hover:shadow-neon-blue/35 hover:brightness-110',
  secondary:
    'border border-white/15 bg-ink-800/70 font-medium text-ink-100 hover:border-neon-purple/60 hover:bg-ink-700',
  ghost: 'font-medium text-ink-200 hover:bg-white/5 hover:text-white',
  danger: 'border border-rose-400/40 font-medium text-rose-200 hover:bg-rose-500/10',
};

export default function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
