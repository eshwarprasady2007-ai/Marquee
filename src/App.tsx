import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Compass,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ALL_GENRES, ALL_MOODS, HERO_BANNER_IMAGE, MOVIES_CATALOG } from './data/movies';
import { VECTOR_LABELS, computeRecommendations } from './lib/recommender';
import type {
  AiDiscoveryMovie,
  FilterState,
  Movie,
  RecommendationResult,
  TasteVector,
  UserPreferences,
} from './types/movie';
import { MovieCard } from './components/MovieCard';
import { MovieDetailModal } from './components/MovieDetailModal';
import { ConciergeView } from './components/ConciergeView';
import { TasteProfileView } from './components/TasteProfileView';

type ActiveTab = 'discover' | 'concierge' | 'taste' | 'watchlist';

const STORAGE_KEY = 'marquee_preferences_v1';

const DEFAULT_PREFS: UserPreferences = {
  likedIds: [],
  dislikedIds: [],
  watchlistIds: [],
  watchedIds: [],
  ratings: {},
  aiSavedMovies: [],
};

const DEFAULT_FILTERS: FilterState = {
  search: '',
  genre: 'All',
  mood: 'All',
  era: 'all',
  maxRuntime: 200,
  seedMovieId: null,
  targetVector: {},
  sortBy: 'match',
};

const DIAL_AXES: (keyof TasteVector)[] = ['pacing', 'cerebral', 'tension', 'warmth'];

function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
      dislikedIds: Array.isArray(parsed.dislikedIds) ? parsed.dislikedIds : [],
      watchlistIds: Array.isArray(parsed.watchlistIds) ? parsed.watchlistIds : [],
      watchedIds: Array.isArray(parsed.watchedIds) ? parsed.watchedIds : [],
      ratings: parsed.ratings && typeof parsed.ratings === 'object' ? parsed.ratings : {},
      aiSavedMovies: Array.isArray(parsed.aiSavedMovies) ? parsed.aiSavedMovies : [],
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('discover');
  const [prefs, setPrefs] = useState<UserPreferences>(loadPreferences);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [showDials, setShowDials] = useState(false);
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [modalOverride, setModalOverride] = useState<RecommendationResult | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const fullCatalog = useMemo(() => {
    const seen = new Set(MOVIES_CATALOG.map((m) => m.id));
    const extras = prefs.aiSavedMovies.filter((m) => !seen.has(m.id));
    return [...MOVIES_CATALOG, ...extras];
  }, [prefs.aiSavedMovies]);

  const recommendations = useMemo(
    () => computeRecommendations(fullCatalog, prefs, filters),
    [fullCatalog, prefs, filters]
  );

  const allUnfilteredScores = useMemo(
    () => computeRecommendations(fullCatalog, prefs, DEFAULT_FILTERS),
    [fullCatalog, prefs]
  );

  const topHeroPick = recommendations[0] ?? allUnfilteredScores[0];
  const seedMovie = filters.seedMovieId
    ? fullCatalog.find((m) => m.id === filters.seedMovieId) ?? null
    : null;

  const selectedResult = useMemo(() => {
    if (modalOverride) return modalOverride;
    if (!selectedMovieId) return null;
    return (
      recommendations.find((r) => r.movie.id === selectedMovieId) ??
      allUnfilteredScores.find((r) => r.movie.id === selectedMovieId) ??
      null
    );
  }, [modalOverride, selectedMovieId, recommendations, allUnfilteredScores]);

  const likedSet = useMemo(() => new Set(prefs.likedIds), [prefs.likedIds]);
  const dislikedSet = useMemo(() => new Set(prefs.dislikedIds), [prefs.dislikedIds]);
  const watchlistSet = useMemo(() => new Set(prefs.watchlistIds), [prefs.watchlistIds]);
  const watchedSet = useMemo(() => new Set(prefs.watchedIds), [prefs.watchedIds]);

  function toggleLike(id: string) {
    setPrefs((prev) => {
      const exists = prev.likedIds.includes(id);
      return {
        ...prev,
        likedIds: exists ? prev.likedIds.filter((x) => x !== id) : [...prev.likedIds, id],
        dislikedIds: prev.dislikedIds.filter((x) => x !== id),
      };
    });
  }

  function toggleDislike(id: string) {
    setPrefs((prev) => {
      const exists = prev.dislikedIds.includes(id);
      return {
        ...prev,
        dislikedIds: exists
          ? prev.dislikedIds.filter((x) => x !== id)
          : [...prev.dislikedIds, id],
        likedIds: prev.likedIds.filter((x) => x !== id),
      };
    });
  }

  function toggleWatchlist(id: string) {
    setPrefs((prev) => {
      const exists = prev.watchlistIds.includes(id);
      return {
        ...prev,
        watchlistIds: exists
          ? prev.watchlistIds.filter((x) => x !== id)
          : [...prev.watchlistIds, id],
      };
    });
  }

  function toggleWatched(id: string) {
    setPrefs((prev) => {
      const exists = prev.watchedIds.includes(id);
      return {
        ...prev,
        watchedIds: exists
          ? prev.watchedIds.filter((x) => x !== id)
          : [...prev.watchedIds, id],
      };
    });
  }

  function setRating(id: string, stars: number) {
    setPrefs((prev) => {
      const nextRatings = { ...prev.ratings };
      if (stars <= 0) {
        delete nextRatings[id];
      } else {
        nextRatings[id] = stars;
      }
      return {
        ...prev,
        ratings: nextRatings,
        dislikedIds: stars >= 3 ? prev.dislikedIds.filter((x) => x !== id) : prev.dislikedIds,
      };
    });
  }

  function toggleSeed(id: string) {
    setFilters((prev) => ({
      ...prev,
      seedMovieId: prev.seedMovieId === id ? null : id,
      sortBy: 'match',
    }));
    setActiveTab('discover');
  }

  function saveAiDiscovery(discovery: AiDiscoveryMovie): Movie {
    const slug = `${discovery.title}-${discovery.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `ai-${slug}`;

    const existing = fullCatalog.find(
      (m) => m.id === id || m.title.toLowerCase() === discovery.title.toLowerCase()
    );
    if (existing) return existing;

    const newMovie: Movie = {
      id,
      title: discovery.title,
      director: discovery.director,
      year: discovery.year,
      runtime: discovery.runtime,
      genres: discovery.genres,
      moods: discovery.moods,
      country: discovery.country,
      rating: discovery.rating,
      synopsis: discovery.synopsis,
      curatorNote: discovery.reason,
      cast: discovery.cast,
      artwork: {
        accent: '#E5A93B',
        surface: '#151518',
        motif: 'prism',
      },
      vector: discovery.vector,
      isAiSuggested: true,
    };

    setPrefs((prev) => ({
      ...prev,
      aiSavedMovies: [...prev.aiSavedMovies, newMovie],
    }));

    return newMovie;
  }

  const hasActiveFilters =
    filters.search !== '' ||
    filters.genre !== 'All' ||
    filters.mood !== 'All' ||
    filters.era !== 'all' ||
    filters.maxRuntime < 200 ||
    filters.seedMovieId !== null ||
    Object.values(filters.targetVector).some((v) => typeof v === 'number');

  const watchlistResults = allUnfilteredScores.filter((r) => watchlistSet.has(r.movie.id));
  const upNextWatchlist = watchlistResults.filter((r) => !watchedSet.has(r.movie.id));
  const watchedWatchlist = watchlistResults.filter((r) => watchedSet.has(r.movie.id));

  const likedTitles = fullCatalog
    .filter((m) => likedSet.has(m.id) || (prefs.ratings[m.id] ?? 0) >= 4)
    .map((m) => `${m.title} (${m.year})`);
  const dislikedTitles = fullCatalog
    .filter((m) => dislikedSet.has(m.id))
    .map((m) => m.title);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="font-display text-xl font-bold tracking-tight text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Marquee
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'discover', label: 'Discover' },
                { id: 'concierge', label: 'Concierge' },
                { id: 'taste', label: 'Taste Profile' },
                {
                  id: 'watchlist',
                  label:
                    prefs.watchlistIds.length > 0
                      ? `Watchlist (${prefs.watchlistIds.length})`
                      : 'Watchlist',
                },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#E5A93B] text-zinc-50'
                      : 'border-transparent text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('concierge')}
              className="h-9 px-4 inline-flex items-center justify-center rounded-lg bg-[#E5A93B] text-zinc-950 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#eab654] transition-colors cursor-pointer"
            >
              Find a Film
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row (only below md) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center justify-around border-t border-zinc-800/80 px-4 py-2 text-xs font-medium"
        >
          {(
            [
              { id: 'discover', label: 'Discover' },
              { id: 'concierge', label: 'Concierge' },
              { id: 'taste', label: 'Taste' },
              { id: 'watchlist', label: `Watchlist (${prefs.watchlistIds.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === item.id ? 'text-[#E5A93B]' : 'text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        {activeTab === 'discover' && (
          <>
            {/* Editorial Split Hero */}
            <section className="mx-auto max-w-6xl px-6 pt-10 pb-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Column */}
                <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
                  <div className="space-y-5">
                    <p className="text-xs font-medium text-[#E5A93B]">
                      Hybrid Cinema Recommendation Engine
                    </p>
                    <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.5rem)] font-semibold tracking-tight leading-[1.08] text-zinc-50 text-balance">
                      Find the film your evening deserves.
                    </h1>
                    <p className="text-base text-zinc-400 leading-relaxed max-w-xl">
                      Marquee pairs a 6-axis taste-vector matcher with an AI film concierge. Anchor a movie you love, tune pacing and tension, or describe your exact mood.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('concierge')}
                      className="h-11 px-6 inline-flex items-center justify-center rounded-xl bg-[#E5A93B] text-zinc-950 text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#eab654] transition-colors cursor-pointer"
                    >
                      Open Film Concierge
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDials((s) => !s);
                        document
                          .getElementById('discovery-controls')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="h-11 px-5 inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#121215] text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-[#E5A93B]" />
                      <span>Tune Taste Dials</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Hero Screening Frame */}
                <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-zinc-800/90 min-h-[280px] lg:min-h-[360px] bg-[#121215]">
                  {!heroImgError ? (
                    <img
                      src={HERO_BANNER_IMAGE}
                      alt="Warm golden cinema projector beam inside an intimate dark screening room"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        background:
                          'radial-gradient(circle at 25% 30%, rgba(229,169,59,0.22), #121215 65%)',
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                  {topHeroPick && (
                    <button
                      type="button"
                      onClick={() => setSelectedMovieId(topHeroPick.movie.id)}
                      className="absolute inset-x-0 bottom-0 p-6 text-left group cursor-pointer focus-visible:outline-none"
                    >
                      <p className="text-xs font-mono-tabular text-[#E5A93B]">
                        Top Pick Tonight · {topHeroPick.matchScore}% match
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-2xl font-semibold text-zinc-50 group-hover:text-[#E5A93B] transition-colors">
                          {topHeroPick.movie.title}
                        </h2>
                        <span className="font-mono-tabular text-xs text-zinc-300 shrink-0">
                          {topHeroPick.movie.year} · {topHeroPick.movie.runtime}m
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-300 line-clamp-1">
                        {topHeroPick.reasons[0]}
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* 4-Column Summary Strip Below Hero Split */}
              <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 border border-zinc-800/90 rounded-xl bg-[#121215] divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/90">
                <div className="p-4 md:px-6">
                  <p className="text-xs text-zinc-400">Curated Archive</p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold text-zinc-100">
                    {fullCatalog.length} Films
                  </p>
                </div>
                <div className="p-4 md:px-6">
                  <p className="text-xs text-zinc-400">Matching Model</p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold text-zinc-100">
                    6-Axis Cosine
                  </p>
                </div>
                <div className="p-4 md:px-6">
                  <p className="text-xs text-zinc-400">Saved Watchlist</p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold text-zinc-100">
                    {prefs.watchlistIds.length} Queued
                  </p>
                </div>
                <div className="p-4 md:px-6">
                  <p className="text-xs text-zinc-400">Active Anchor</p>
                  <p className="mt-1 text-sm font-medium text-zinc-100 truncate">
                    {seedMovie ? seedMovie.title : 'Personal Taste Profile'}
                  </p>
                </div>
              </div>
            </section>

            {/* Discovery Controls & Catalog Grid */}
            <section id="discovery-controls" className="mx-auto max-w-6xl px-6 py-8 space-y-6">
              {/* Filter Bar */}
              <div className="bg-[#121215] border border-zinc-800/90 rounded-2xl p-4 md:p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  {/* Search */}
                  <div className="md:col-span-5 relative">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, search: e.target.value }))
                      }
                      aria-label="Search films, directors, or cast"
                      placeholder="Search title, director, actor, or mood..."
                      className="w-full h-10 pl-10 pr-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93B]"
                    />
                  </div>

                  {/* Seed Film Selector */}
                  <div className="md:col-span-4 relative">
                    <select
                      aria-label="Find films similar to"
                      value={filters.seedMovieId ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          seedMovieId: e.target.value || null,
                          sortBy: 'match',
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-[#E5A93B]"
                    >
                      <option value="">Similar to: Any film (Use Taste Profile)</option>
                      {fullCatalog.map((m) => (
                        <option key={m.id} value={m.id}>
                          Similar to: {m.title} ({m.year})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sort + Dials toggle */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <select
                      aria-label="Sort recommendations"
                      value={filters.sortBy}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          sortBy: e.target.value as FilterState['sortBy'],
                        }))
                      }
                      className="flex-1 h-10 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-[#E5A93B]"
                    >
                      <option value="match">Sort: Best Match</option>
                      <option value="rating">Sort: Highest Rated</option>
                      <option value="year">Sort: Newest</option>
                      <option value="runtime">Sort: Shortest</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setShowDials((s) => !s)}
                      aria-expanded={showDials}
                      className={`h-10 px-3 inline-flex items-center gap-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        showDials
                          ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Dials</span>
                    </button>
                  </div>
                </div>

                {/* Genre Buttons + Secondary Filters */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-800/70">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by genre">
                    {['All', ...ALL_GENRES].map((genre) => {
                      const active = filters.genre === genre;
                      return (
                        <button
                          key={genre}
                          type="button"
                          onClick={() => setFilters((prev) => ({ ...prev, genre }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-zinc-100 text-zinc-950'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
                          }`}
                        >
                          {genre}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter by mood"
                      value={filters.mood}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, mood: e.target.value }))
                      }
                      className="h-8 px-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-[#E5A93B]"
                    >
                      <option value="All">Mood: All</option>
                      {ALL_MOODS.map((mood) => (
                        <option key={mood} value={mood}>
                          Mood: {mood}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by era"
                      value={filters.era}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          era: e.target.value as FilterState['era'],
                        }))
                      }
                      className="h-8 px-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-[#E5A93B]"
                    >
                      <option value="all">Era: All Years</option>
                      <option value="2020s">2020s</option>
                      <option value="2010s">2010s</option>
                      <option value="2000s">2000s</option>
                      <option value="classic">Pre-2000</option>
                    </select>

                    <select
                      aria-label="Maximum runtime"
                      value={filters.maxRuntime}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          maxRuntime: Number(e.target.value),
                        }))
                      }
                      className="h-8 px-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-[#E5A93B]"
                    >
                      <option value={200}>Runtime: Any</option>
                      <option value={110}>Under 110m</option>
                      <option value={130}>Under 130m</option>
                      <option value={155}>Under 155m</option>
                    </select>
                  </div>
                </div>

                {/* Collapsible 6-Axis Taste Dials */}
                {showDials && (
                  <div className="pt-4 border-t border-zinc-800/80 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-zinc-200">
                          Interactive Vector Tuning
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Adjust any dial to re-rank the catalog in real time toward your target mood.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, targetVector: {} }))
                        }
                        className="text-xs text-zinc-400 hover:text-zinc-100 cursor-pointer"
                      >
                        Clear dials
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {DIAL_AXES.map((axis) => {
                        const meta = VECTOR_LABELS[axis];
                        const val = filters.targetVector[axis];
                        return (
                          <div key={axis} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-200 font-medium">{meta.label}</span>
                              <span className="font-mono-tabular text-[#E5A93B]">
                                {typeof val === 'number' ? val : 'Neutral'}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={typeof val === 'number' ? val : 50}
                              onChange={(e) => {
                                const next = Number(e.target.value);
                                setFilters((prev) => ({
                                  ...prev,
                                  targetVector: { ...prev.targetVector, [axis]: next },
                                }));
                              }}
                              aria-label={`${meta.label} dial`}
                              className="w-full marquee-slider"
                            />
                            <div className="flex items-center justify-between text-[11px] text-zinc-500">
                              <span>{meta.low}</span>
                              <span>{meta.high}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Seed Banner & Count */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-xl font-semibold text-zinc-100">
                    {seedMovie ? `Recommended because you selected ${seedMovie.title}` : 'Recommended For You'}
                  </h2>
                  <span className="text-xs font-mono-tabular text-zinc-500">
                    {recommendations.length} {recommendations.length === 1 ? 'film' : 'films'}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {prefs.dislikedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPrefs((prev) => ({ ...prev, dislikedIds: [] }))}
                      className="text-xs text-zinc-400 hover:text-zinc-100 underline underline-offset-4 cursor-pointer"
                    >
                      Restore {prefs.dislikedIds.length} passed
                    </button>
                  )}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reset filters</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Movie Grid */}
              {recommendations.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {recommendations.map((result) => (
                    <MovieCard
                      key={result.movie.id}
                      result={result}
                      isLiked={likedSet.has(result.movie.id)}
                      isWatchlisted={watchlistSet.has(result.movie.id)}
                      isWatched={watchedSet.has(result.movie.id)}
                      userRating={prefs.ratings[result.movie.id]}
                      isSeed={filters.seedMovieId === result.movie.id}
                      onSelect={() => {
                        setModalOverride(null);
                        setSelectedMovieId(result.movie.id);
                      }}
                      onToggleLike={() => toggleLike(result.movie.id)}
                      onToggleDislike={() => toggleDislike(result.movie.id)}
                      onToggleWatchlist={() => toggleWatchlist(result.movie.id)}
                      onSetSeed={() => toggleSeed(result.movie.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-800 p-12 text-center space-y-4">
                  <Compass className="w-8 h-8 text-zinc-600 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-base font-medium text-zinc-200">
                      No films match all active filters
                    </p>
                    <p className="text-xs text-zinc-400">
                      Loosen your runtime or era constraints, or ask the AI Concierge for custom picks outside the archive.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filters</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('concierge')}
                      className="h-9 px-4 inline-flex items-center rounded-lg bg-[#E5A93B] text-zinc-950 text-xs font-semibold hover:bg-[#eab654] cursor-pointer"
                    >
                      Ask Concierge Instead
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'concierge' && (
          <ConciergeView
            catalog={fullCatalog}
            likedTitles={likedTitles}
            dislikedTitles={dislikedTitles}
            watchlistIds={prefs.watchlistIds}
            onOpenMovie={(res) => {
              setModalOverride(res);
              setSelectedMovieId(res.movie.id);
            }}
            onToggleWatchlist={toggleWatchlist}
            onSaveAiDiscovery={saveAiDiscovery}
          />
        )}

        {activeTab === 'taste' && (
          <TasteProfileView
            catalog={fullCatalog}
            prefs={prefs}
            onToggleLike={toggleLike}
            onRate={setRating}
            onOpenMovie={(res) => {
              setModalOverride(res);
              setSelectedMovieId(res.movie.id);
            }}
            onResetProfile={() => {
              setPrefs(DEFAULT_PREFS);
              setFilters(DEFAULT_FILTERS);
            }}
          />
        )}

        {activeTab === 'watchlist' && (
          <section className="mx-auto max-w-6xl px-6 py-10 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#E5A93B]">Personal Queue</p>
                <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-zinc-50">
                  Your Watchlist
                </h2>
                <p className="text-sm text-zinc-400">
                  Films saved from Discover and the AI Concierge, tracked locally in your browser.
                </p>
              </div>
              <p className="text-xs font-mono-tabular text-zinc-400">
                {upNextWatchlist.length} up next · {watchedWatchlist.length} watched
              </p>
            </div>

            {watchlistResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-12 text-center space-y-4">
                <Bookmark className="w-8 h-8 text-zinc-600 mx-auto" />
                <div className="space-y-1">
                  <p className="text-base font-medium text-zinc-200">
                    Your watchlist is empty
                  </p>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
                    Bookmark films from the Discover archive or save tailored suggestions from the Film Concierge.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('discover')}
                    className="h-9 px-4 rounded-lg bg-[#E5A93B] text-zinc-950 text-xs font-semibold hover:bg-[#eab654] cursor-pointer"
                  >
                    Browse Discover
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('concierge')}
                    className="h-9 px-4 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-200 hover:bg-zinc-900 cursor-pointer"
                  >
                    Open Concierge
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-12">
                {upNextWatchlist.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-display text-xl font-semibold text-zinc-100">
                      Up Next
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {upNextWatchlist.map((result) => (
                        <MovieCard
                          key={result.movie.id}
                          result={result}
                          isLiked={likedSet.has(result.movie.id)}
                          isWatchlisted={true}
                          isWatched={false}
                          userRating={prefs.ratings[result.movie.id]}
                          isSeed={filters.seedMovieId === result.movie.id}
                          onSelect={() => {
                            setModalOverride(null);
                            setSelectedMovieId(result.movie.id);
                          }}
                          onToggleLike={() => toggleLike(result.movie.id)}
                          onToggleDislike={() => toggleDislike(result.movie.id)}
                          onToggleWatchlist={() => toggleWatchlist(result.movie.id)}
                          onSetSeed={() => toggleSeed(result.movie.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {watchedWatchlist.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-display text-xl font-semibold text-zinc-400">
                      Watched
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {watchedWatchlist.map((result) => (
                        <MovieCard
                          key={result.movie.id}
                          result={result}
                          isLiked={likedSet.has(result.movie.id)}
                          isWatchlisted={true}
                          isWatched={true}
                          userRating={prefs.ratings[result.movie.id]}
                          isSeed={filters.seedMovieId === result.movie.id}
                          onSelect={() => {
                            setModalOverride(null);
                            setSelectedMovieId(result.movie.id);
                          }}
                          onToggleLike={() => toggleLike(result.movie.id)}
                          onToggleDislike={() => toggleDislike(result.movie.id)}
                          onToggleWatchlist={() => toggleWatchlist(result.movie.id)}
                          onSetSeed={() => toggleSeed(result.movie.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-zinc-900 mt-16">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span className="font-display font-semibold text-zinc-300">Marquee</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              className="hover:text-zinc-300 cursor-pointer"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('concierge')}
              className="hover:text-zinc-300 cursor-pointer"
            >
              Concierge
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('taste')}
              className="hover:text-zinc-300 cursor-pointer"
            >
              Taste Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('watchlist')}
              className="hover:text-zinc-300 cursor-pointer"
            >
              Watchlist
            </button>
          </div>
        </div>
      </footer>

      {/* Film Detail Modal */}
      <MovieDetailModal
        result={selectedResult}
        isLiked={selectedResult ? likedSet.has(selectedResult.movie.id) : false}
        isDisliked={selectedResult ? dislikedSet.has(selectedResult.movie.id) : false}
        isWatchlisted={selectedResult ? watchlistSet.has(selectedResult.movie.id) : false}
        isWatched={selectedResult ? watchedSet.has(selectedResult.movie.id) : false}
        userRating={selectedResult ? prefs.ratings[selectedResult.movie.id] ?? 0 : 0}
        isSeed={selectedResult ? filters.seedMovieId === selectedResult.movie.id : false}
        onClose={() => {
          setSelectedMovieId(null);
          setModalOverride(null);
        }}
        onToggleLike={() => selectedResult && toggleLike(selectedResult.movie.id)}
        onToggleDislike={() => selectedResult && toggleDislike(selectedResult.movie.id)}
        onToggleWatchlist={() => selectedResult && toggleWatchlist(selectedResult.movie.id)}
        onToggleWatched={() => selectedResult && toggleWatched(selectedResult.movie.id)}
        onRate={(stars) => selectedResult && setRating(selectedResult.movie.id, stars)}
        onSetSeed={() => {
          if (!selectedResult) return;
          const existsInCatalog = fullCatalog.some((m) => m.id === selectedResult.movie.id);
          if (existsInCatalog) {
            toggleSeed(selectedResult.movie.id);
          }
        }}
      />
    </div>
  );
}
