import { Search as SearchIcon, X } from 'lucide-react';

type ConversationSearchBarProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function ConversationSearchBar({ value, onChange }: ConversationSearchBarProps) {
  return (
    <label className="relative block animate-fade-up">
      <span className="sr-only">Search conversations</span>
      <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neon-blue/80" aria-hidden />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search conversations..."
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className="field-input pl-11 pr-10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition hover:bg-white/5 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </label>
  );
}
