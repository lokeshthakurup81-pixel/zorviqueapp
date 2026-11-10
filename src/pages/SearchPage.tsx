import { Search as SearchIcon, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import ProfileRow from '@/components/profile/ProfileRow';
import { fetchFollowingIds, fetchSuggestedProfiles, hideSuggestedProfile, searchProfiles } from '@/lib/api/search';
import { getErrorMessage } from '@/lib/errors';
import { addRecentSearch, clearRecentSearches, readRecentSearches, removeRecentSearch } from '@/lib/recentSearches';
import { useAsyncData } from '@/lib/useAsyncData';
import { validateSearchTerm } from '@/lib/validation';
import type { Profile, ProfileSummary } from '@/lib/types';

type SearchPageProps = {
  viewer: Profile;
};

type SearchResults = {
  term: string;
  profiles: ProfileSummary[];
};

async function loadSuggestions(viewerId: string) {
  const profiles = await fetchSuggestedProfiles(viewerId);
  const following = await fetchFollowingIds(viewerId, profiles.map((profile) => profile.id));
  return { profiles, following: [...following] };
}

function normalizeSearchTerm(term: string): string {
  const trimmed = term.trim();
  return trimmed.toUpperCase().startsWith('ZV-') ? trimmed.toUpperCase() : trimmed.toLowerCase();
}

export default function SearchPage({ viewer }: SearchPageProps) {
  const [query, setQuery] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [following, setFollowing] = useState<Set<string>>(() => new Set());
  const [recent, setRecent] = useState<string[]>(() => readRecentSearches(viewer.id));
  const [hiddenSuggestionIds, setHiddenSuggestionIds] = useState<Set<string>>(() => new Set());
  const suggestions = useAsyncData(`suggestions:${viewer.id}`, () => loadSuggestions(viewer.id));
  const visibleSuggestions = (suggestions.data?.profiles ?? []).filter((profile) => !hiddenSuggestionIds.has(profile.id));

  useEffect(() => {
    if (!suggestions.data) return;
    const ids = suggestions.data.following;
    setFollowing((prev) => new Set([...prev, ...ids]));
  }, [suggestions.data]);

  function updateFollowing(targetId: string, next: boolean) {
    setFollowing((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(targetId);
      else copy.delete(targetId);
      return copy;
    });
  }

  async function runSearch(term: string) {
    const validation = validateSearchTerm(term);
    setInputError(validation);
    if (validation) return;

    const cleaned = term.trim();
    setSearching(true);
    setSearchError(null);
    setRecent(addRecentSearch(viewer.id, normalizeSearchTerm(cleaned)));
    try {
      const profiles = await searchProfiles(cleaned);
      const followingIds = await fetchFollowingIds(viewer.id, profiles.map((profile) => profile.id));
      setFollowing((prev) => new Set([...prev, ...followingIds]));
      setResults({ term: cleaned, profiles });
    } catch (err) {
      setResults(null);
      setSearchError(getErrorMessage(err, "Search didn't work. Please try again."));
    } finally {
      setSearching(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSearch(query);
  }

  function handleRecent(term: string) {
    setQuery(term);
    void runSearch(term);
  }

  function handleClearRecent() {
    clearRecentSearches(viewer.id);
    setRecent([]);
  }

  function handleRemoveRecent(term: string) {
    setRecent(removeRecentSearch(viewer.id, term));
  }

  function handleHideSuggestion(targetId: string) {
    setHiddenSuggestionIds((prev) => new Set([...prev, targetId]));
    hideSuggestedProfile(viewer.id, targetId).catch(() => {
      setHiddenSuggestionIds((prev) => {
        const copy = new Set(prev);
        copy.delete(targetId);
        return copy;
      });
      setSearchError("Couldn't remove that suggestion. Please try again.");
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Search</h1>
        <p className="mt-1 text-sm text-ink-300">Find people by their exact username or ZORVIQUE ID.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="space-y-3 animate-fade-up">
        <div className="flex gap-3">
          <label className="relative flex-1">
            <span className="sr-only">Username or ZORVIQUE ID</span>
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
            <input
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setInputError(null);
              }}
              placeholder="username or ZV-XXXXXXXX"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="field-input pl-11 pr-10"
              aria-invalid={inputError ? true : undefined}
              aria-describedby={inputError ? 'search-error' : undefined}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setInputError(null);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </label>
          <Button type="submit" loading={searching} disabled={query.trim().length === 0}>
            Search
          </Button>
        </div>
        {inputError && (
          <p id="search-error" className="text-sm text-rose-300">
            {inputError}
          </p>
        )}
      </form>

      {searchError && <Alert>{searchError}</Alert>}

      {results && (
        <section className="space-y-4" aria-live="polite">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-400">
            Results for &ldquo;{results.term}&rdquo;
          </h2>
          {results.profiles.length === 0 ? (
            <div className="card p-8 text-center animate-fade-up">
              <p className="font-semibold text-white">No one found</p>
              <p className="mt-2 text-sm text-ink-300">Check the spelling. Search matches exact usernames and ZORVIQUE IDs only.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {results.profiles.map((profile) => (
                <ProfileRow
                  key={profile.id}
                  profile={profile}
                  viewerId={viewer.id}
                  isFollowing={following.has(profile.id)}
                  onFollowChange={(next) => updateFollowing(profile.id, next)}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {!results && !searching && recent.length > 0 && (
        <section className="space-y-3 animate-fade-up">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-400">Recent searches</h2>
            <button
              type="button"
              onClick={handleClearRecent}
              className="text-xs font-medium text-ink-400 transition hover:text-white"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-ink-850/70 py-1.5 pl-4 pr-1.5 text-sm text-ink-200 transition duration-200 hover:border-neon-purple/50"
              >
                <button type="button" onClick={() => handleRecent(term)} className="transition duration-200 hover:text-white">
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveRecent(term)}
                  aria-label={`Remove ${term} from recent searches`}
                  className="rounded-full p-0.5 text-ink-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {!results && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-400">Suggested for you</h2>
          {suggestions.loading && !suggestions.data && <LoadingScreen label="Finding people" inline />}
          {suggestions.error && (
            <div className="space-y-3">
              <Alert>{suggestions.error}</Alert>
              <Button variant="secondary" onClick={suggestions.reload}>
                Try again
              </Button>
            </div>
          )}
          {suggestions.data?.profiles.length === 0 && (
            <div className="card p-8 text-center text-sm text-ink-300">No other members yet. Invite a friend to join ZORVIQUE.</div>
          )}
          {suggestions.data && visibleSuggestions.length > 0 && (
            <ul className="space-y-3">
              {visibleSuggestions.map((profile) => (
                <ProfileRow
                  key={profile.id}
                  profile={profile}
                  viewerId={viewer.id}
                  isFollowing={following.has(profile.id)}
                  onFollowChange={(next) => updateFollowing(profile.id, next)}
                  onDismiss={() => handleHideSuggestion(profile.id)}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
