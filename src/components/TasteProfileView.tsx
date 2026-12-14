import { Heart, RotateCcw, Star } from 'lucide-react';
import type { Movie, RecommendationResult, TasteVector, UserPreferences } from '../types/movie';
import {
  VECTOR_LABELS,
  computeUserTasteCentroid,
  getGenreAffinities,
} from '../lib/recommender';
import { PosterArtwork } from './PosterArtwork';

interface TasteProfileViewProps {
  catalog: Movie[];
  prefs: UserPreferences;
  onToggleLike: (id: string) => void;
  onRate: (id: string, stars: number) => void;
  onOpenMovie: (result: RecommendationResult) => void;
  onResetProfile: () => void;
}

const AXES: (keyof TasteVector)[] = [
  'pacing',
  'cerebral',
  'tension',
  'warmth',
  'spectacle',
  'surrealism',
];

export function TasteProfileView({
  catalog,
  prefs,
  onToggleLike,
  onRate,
  onOpenMovie,
  onResetProfile,
}: TasteProfileViewProps) {
  const centroid = computeUserTasteCentroid(catalog, prefs);
  const genreAffinities = getGenreAffinities(catalog, prefs);
  const maxGenre = genreAffinities[0]?.score || 1;

  const likedSet = new Set(prefs.likedIds);
  const ratedCount = Object.keys(prefs.ratings).length;

  // Favorite directors
  const directorCounts = new Map<string, number>();
  for (const movie of catalog) {
    if (likedSet.has(movie.id) || (prefs.ratings[movie.id] ?? 0) >= 4) {
      directorCounts.set(movie.director, (directorCounts.get(movie.director) ?? 0) + 1);
    }
  }
  const topDirectors = Array.from(directorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Quick-calibration films (prioritize unrated/unliked films)
  const calibrationQueue = [...catalog]
    .sort((a, b) => {
      const aInteracted = likedSet.has(a.id) || prefs.ratings[a.id] ? 1 : 0;
      const bInteracted = likedSet.has(b.id) || prefs.ratings[b.id] ? 1 : 0;
      return aInteracted - bInteracted;
    })
    .slice(0, 8);

  return (
    <section className="mx-auto max-w-6xl px-6 py-10 space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#E5A93B]">Taste Calibration</p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-zinc-50">
            Your Cinema DNA
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Every film you like, rate, or save updates your 6-axis taste centroid and shifts recommendation scores across the entire archive.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetProfile}
          className="h-9 px-3.5 inline-flex items-center gap-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Taste Data</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121215] border border-zinc-800/90 p-5">
          <p className="text-xs text-zinc-400">Liked Films</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-zinc-100">
            {prefs.likedIds.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#121215] border border-zinc-800/90 p-5">
          <p className="text-xs text-zinc-400">Rated Films</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-zinc-100">
            {ratedCount}
          </p>
        </div>
        <div className="rounded-xl bg-[#121215] border border-zinc-800/90 p-5">
          <p className="text-xs text-zinc-400">Watchlist Queue</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-zinc-100">
            {prefs.watchlistIds.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#121215] border border-zinc-800/90 p-5">
          <p className="text-xs text-zinc-400">Watched Archive</p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold text-zinc-100">
            {prefs.watchedIds.length}
          </p>
        </div>
      </div>

      {/* Learned Vector + Genre Affinity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-zinc-100">
              Learned Texture Profile
            </h3>
            <span className="text-xs font-mono-tabular text-zinc-400">
              {centroid ? 'Calibrated' : 'Awaiting likes or ratings'}
            </span>
          </div>

          {centroid ? (
            <div className="space-y-4">
              {AXES.map((axis) => {
                const value = centroid[axis];
                const meta = VECTOR_LABELS[axis];
                return (
                  <div key={axis} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{meta.label}</span>
                      <span className="font-mono-tabular text-[#E5A93B]">{value} / 100</span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E5A93B] transition-all duration-300"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>{meta.low}</span>
                      <span>{meta.high}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-400 leading-relaxed py-8">
              Like or rate at least one film below to build your personalized 6-axis taste vector.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-6">
          <h3 className="font-display text-lg font-semibold text-zinc-100">
            Genre & Director Affinities
          </h3>

          {genreAffinities.length > 0 ? (
            <div className="space-y-4">
              {genreAffinities.slice(0, 6).map((item) => {
                const pct = Math.round((item.score / maxGenre) * 100);
                return (
                  <div key={item.genre} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-200 font-medium">{item.genre}</span>
                      <span className="font-mono-tabular text-zinc-400">
                        {item.count} {item.count === 1 ? 'film' : 'films'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-zinc-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">
              No genre affinities recorded yet.
            </p>
          )}

          {topDirectors.length > 0 && (
            <div className="pt-4 border-t border-zinc-800 space-y-2.5">
              <p className="text-xs font-medium text-zinc-400">Directors You Gravitate Toward</p>
              <div className="space-y-1.5">
                {topDirectors.map(([director, count]) => (
                  <div
                    key={director}
                    className="flex items-center justify-between text-sm text-zinc-200"
                  >
                    <span>{director}</span>
                    <span className="font-mono-tabular text-xs text-zinc-500">
                      {count} {count === 1 ? 'pick' : 'picks'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Calibration Shelf */}
      <div className="space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-zinc-100">
            Quick Taste Calibration
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Rate or heart films you have already seen to sharpen your recommendations immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {calibrationQueue.map((movie) => {
            const isLiked = likedSet.has(movie.id);
            const stars = prefs.ratings[movie.id] ?? 0;
            return (
              <div
                key={movie.id}
                className="flex items-center gap-3.5 p-3 rounded-xl bg-[#121215] border border-zinc-800/90"
              >
                <button
                  type="button"
                  onClick={() =>
                    onOpenMovie({
                      movie,
                      matchScore: 90,
                      reasons: [movie.curatorNote],
                    })
                  }
                  className="w-14 aspect-[3/4] rounded-lg overflow-hidden shrink-0 cursor-pointer"
                >
                  <PosterArtwork movie={movie} className="w-full h-full" compact />
                </button>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-100 truncate">{movie.title}</p>
                    <p className="text-[11px] font-mono-tabular text-zinc-400">
                      {movie.year} · {movie.director.split(' ').slice(-1)[0]}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onRate(movie.id, s === stars ? 0 : s)}
                          aria-label={`Rate ${movie.title} ${s} stars`}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              s <= stars ? 'fill-[#E5A93B] text-[#E5A93B]' : 'text-zinc-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleLike(movie.id)}
                      aria-label={`Like ${movie.title}`}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        isLiked ? 'text-rose-400 bg-rose-500/15' : 'text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
