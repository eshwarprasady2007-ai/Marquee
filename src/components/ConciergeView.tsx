import { useState } from 'react';
import { ArrowRight, Bookmark, Film, Plus, RotateCcw, Search } from 'lucide-react';
import type {
  AiConciergeResponse,
  AiDiscoveryMovie,
  Movie,
  RecommendationResult,
} from '../types/movie';
import { PosterArtwork } from './PosterArtwork';

interface ConciergeViewProps {
  catalog: Movie[];
  likedTitles: string[];
  dislikedTitles: string[];
  watchlistIds: string[];
  onOpenMovie: (result: RecommendationResult) => void;
  onToggleWatchlist: (movieId: string) => void;
  onSaveAiDiscovery: (discovery: AiDiscoveryMovie) => Movie;
}

const CURATED_PROMPTS = [
  'Rain-soaked neo-noir thriller with unforgettable cinematography under 130 minutes',
  'Quiet, melancholic romance about memory and timing like In the Mood for Love',
  'Cerebral sci-fi mystery that rewards careful attention without loud action',
  'Wry, razor-sharp social satire with a darkly comic edge',
];

const MOTIF_POOL = ['monolith', 'lens', 'prism', 'horizon', 'labyrinth', 'wave'] as const;
const ACCENT_POOL = ['#E5A93B', '#0EA5E9', '#E11D48', '#10B981', '#D97706', '#94A3B8'];

function discoveryToMovie(d: AiDiscoveryMovie, index: number): Movie {
  const slug = `${d.title}-${d.year}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return {
    id: `ai-${slug}`,
    title: d.title,
    director: d.director,
    year: d.year,
    runtime: d.runtime,
    genres: d.genres,
    moods: d.moods,
    country: d.country,
    rating: d.rating,
    synopsis: d.synopsis,
    curatorNote: d.reason,
    cast: d.cast,
    artwork: {
      accent: ACCENT_POOL[index % ACCENT_POOL.length],
      surface: '#141418',
      motif: MOTIF_POOL[index % MOTIF_POOL.length],
    },
    vector: d.vector,
    isAiSuggested: true,
  };
}

export function ConciergeView({
  catalog,
  likedTitles,
  dislikedTitles,
  watchlistIds,
  onOpenMovie,
  onToggleWatchlist,
  onSaveAiDiscovery,
}: ConciergeViewProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiConciergeResponse | null>(null);

  async function runQuery(queryText: string) {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setPrompt(trimmed);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          likedMovies: likedTitles,
          dislikedMovies: dislikedTitles,
          catalogSummary: catalog.map((m) => ({
            id: m.id,
            title: m.title,
            director: m.director,
            year: m.year,
            genres: m.genres,
            moods: m.moods,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not retrieve recommendations.');
      }
      setResult(data as AiConciergeResponse);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach curator service.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const watchlistSet = new Set(watchlistIds);

  const matchedCatalogItems = (result?.catalogMatches ?? [])
    .map((match) => {
      const found = catalog.find((m) => m.id === match.id);
      if (!found) return null;
      return {
        movie: found,
        matchScore: match.matchScore,
        reasons: [match.reason],
      } as RecommendationResult;
    })
    .filter((item): item is RecommendationResult => item !== null);

  return (
    <section className="mx-auto max-w-6xl px-6 py-10 space-y-10">
      {/* Header & Prompt Console */}
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-medium text-[#E5A93B]">Film Concierge</p>
        <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-zinc-50 text-balance">
          Describe the evening, tone, or double-feature you have in mind.
        </h2>
        <p className="text-sm md:text-base text-zinc-400 leading-relaxed">
          Our curator cross-references your rated taste history against the archive and broader cinema history to assemble a tailored screening list.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runQuery(prompt);
        }}
        className="bg-[#121215] border border-zinc-800 rounded-2xl p-4 md:p-6 space-y-4"
      >
        <label htmlFor="concierge-prompt" className="sr-only">
          Describe what you want to watch
        </label>
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="concierge-prompt"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A tense coastal mystery with sparse dialogue and rich atmosphere..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93B]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="h-11 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5A93B] text-zinc-950 text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#eab654] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>{loading ? 'Curating...' : 'Curate Recommendations'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Preset prompts */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-zinc-500 mr-1">Try:</span>
          {CURATED_PROMPTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runQuery(preset)}
              disabled={loading}
              className="text-left text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 hover:border-zinc-700 transition-colors cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </form>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/20 px-5 py-4"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-rose-200">Curator request failed</p>
            <p className="text-xs text-rose-300/90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => runQuery(prompt)}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 text-xs font-medium text-rose-100 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-6" aria-live="polite">
          <div className="h-16 rounded-xl bg-zinc-900/80 border border-zinc-800 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-80 rounded-xl bg-zinc-900/70 border border-zinc-800 animate-pulse"
              />
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && result && (
        <div className="space-y-10">
          {/* Curator Note */}
          <div className="border-y border-zinc-800 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <p className="text-xs font-medium text-[#E5A93B]">Curator Notes</p>
              <p className="text-base text-zinc-100 leading-relaxed">
                {result.curatorSummary}
              </p>
            </div>
            <p className="text-xs font-mono-tabular text-zinc-500 shrink-0">
              {matchedCatalogItems.length} archive · {result.newDiscoveries.length} new discoveries
            </p>
          </div>

          {/* Archive Matches */}
          {matchedCatalogItems.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-semibold tracking-tight text-zinc-100">
                Best Archive Matches
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {matchedCatalogItems.map((item) => {
                  const inWatchlist = watchlistSet.has(item.movie.id);
                  return (
                    <div
                      key={item.movie.id}
                      className="flex flex-col bg-[#121215] border border-zinc-800 rounded-xl overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenMovie(item)}
                        className="relative aspect-[4/3] w-full text-left overflow-hidden cursor-pointer group"
                      >
                        <PosterArtwork movie={item.movie} className="h-full w-full" compact />
                        <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-between text-xs font-mono-tabular">
                          <span className="text-[#E5A93B] font-medium">{item.matchScore}% match</span>
                          <span className="text-zinc-300">{item.movie.runtime}m</span>
                        </div>
                      </button>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenMovie(item)}
                            className="text-left font-display text-base font-semibold text-zinc-100 hover:text-[#E5A93B] transition-colors cursor-pointer"
                          >
                            {item.movie.title}
                          </button>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            {item.movie.director} · {item.movie.year}
                          </p>
                          <p className="text-xs text-zinc-300 leading-relaxed mt-2.5">
                            {item.reasons[0]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleWatchlist(item.movie.id)}
                          className={`h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            inWatchlist
                              ? 'bg-[#E5A93B] text-zinc-950'
                              : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${inWatchlist ? 'fill-current' : ''}`} />
                          <span>{inWatchlist ? 'In Watchlist' : 'Save to Watchlist'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* New External Discoveries */}
          {result.newDiscoveries.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-semibold tracking-tight text-zinc-100">
                Expanded Cinema Discoveries
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {result.newDiscoveries.map((discovery, idx) => {
                  const previewMovie = discoveryToMovie(discovery, idx);
                  const alreadyInCatalog = catalog.some(
                    (m) => m.title.toLowerCase() === discovery.title.toLowerCase()
                  );
                  const savedMatch = catalog.find(
                    (m) => m.title.toLowerCase() === discovery.title.toLowerCase()
                  );
                  const inWatchlist = savedMatch ? watchlistSet.has(savedMatch.id) : false;

                  return (
                    <div
                      key={`${discovery.title}-${discovery.year}`}
                      className="flex flex-col bg-[#121215] border border-zinc-800 rounded-xl overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMovie({
                            movie: savedMatch ?? previewMovie,
                            matchScore: 93 - idx * 2,
                            reasons: [discovery.reason],
                          })
                        }
                        className="relative aspect-[4/3] w-full text-left overflow-hidden cursor-pointer group"
                      >
                        <PosterArtwork movie={previewMovie} className="h-full w-full" compact />
                        <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-between text-xs font-mono-tabular">
                          <span className="text-[#E5A93B] font-medium">
                            {discovery.rating.toFixed(1)} rating
                          </span>
                          <span className="text-zinc-300">{discovery.runtime}m</span>
                        </div>
                      </button>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <h4 className="font-display text-base font-semibold text-zinc-100">
                            {discovery.title}
                          </h4>
                          <p className="text-xs text-zinc-400 mt-0.5 font-mono-tabular">
                            {discovery.year} · {discovery.director} ·{' '}
                            <span className="font-sans">{discovery.genres.slice(0, 2).join(', ')}</span>
                          </p>
                          <p className="text-xs text-zinc-300 leading-relaxed mt-2.5">
                            {discovery.reason}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (savedMatch) {
                              onToggleWatchlist(savedMatch.id);
                            } else {
                              const added = onSaveAiDiscovery(discovery);
                              onToggleWatchlist(added.id);
                            }
                          }}
                          className={`h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            inWatchlist
                              ? 'bg-[#E5A93B] text-zinc-950'
                              : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          }`}
                        >
                          {inWatchlist ? (
                            <>
                              <Bookmark className="w-3.5 h-3.5 fill-current" />
                              <span>Saved in Watchlist</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {alreadyInCatalog ? 'Add to Watchlist' : 'Add to Library & Watchlist'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Initial Empty State */}
      {!loading && !result && !error && (
        <div className="rounded-2xl border border-dashed border-zinc-800 p-10 text-center space-y-3">
          <Film className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">
            Ready to curate your screening list
          </p>
          <p className="text-xs text-zinc-500 max-w-md mx-auto leading-relaxed">
            Type any mood, director comparison, visual style, or runtime constraint above—or click one of the example prompts to get started.
          </p>
        </div>
      )}
    </section>
  );
}
