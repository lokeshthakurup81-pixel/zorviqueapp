type AvatarProps = {
  name: string;
  src: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
};

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-20 w-20 text-xl',
  xl: 'h-28 w-28 text-3xl',
} as const;

function getInitials(name: string): string {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return initials || '?';
}

export default function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-white/10`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neon-purple/80 to-neon-blue/80 font-semibold text-ink-950 ring-1 ring-white/10`}
    >
      {getInitials(name)}
    </div>
  );
}
