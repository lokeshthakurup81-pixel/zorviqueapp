const PLACEHOLDER_KEYS = ['first', 'second'];

export default function FeedSkeleton() {
  return (
    <div role="status" aria-label="Loading posts">
      <span className="sr-only">Loading posts</span>
      {PLACEHOLDER_KEYS.map((key) => (
        <div key={key} className="animate-pulse border-b border-white/10 pb-3" aria-hidden>
          <div className="flex items-center gap-3 px-3 py-3">
            <div className="h-9 w-9 rounded-full bg-white/10" />
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-white/10" />
              <div className="h-2.5 w-20 rounded bg-white/5" />
            </div>
          </div>
          <div className="aspect-[4/5] w-full bg-white/5" />
          <div className="space-y-2 px-3 pt-3">
            <div className="h-3 w-24 rounded bg-white/10" />
            <div className="h-3 w-3/4 rounded bg-white/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
