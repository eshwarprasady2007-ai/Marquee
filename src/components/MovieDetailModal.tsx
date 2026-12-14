import { useEffect } from 'react';
import { Bookmark, Check, Compass, Heart, Star, ThumbsDown, X } from 'lucide-react';
import type { RecommendationResult, TasteVector } from '../types/movie';
import { VECTOR_LABELS } from '../lib/recommender';
import { PosterArtwork } from './PosterArtwork';

interface MovieDetailModalProps {
  result: RecommendationResult | null;
  isLiked: boolean;
  isDisliked: boolean;
  isWatchlisted: boolean;
  isWatched: boolean;
  userRating: number;
  isSeed: boolean;
  onClose: () => void;
  onToggleLike: () => void;
  onToggleDislike: () => void;
  onToggleWatchlist: () => void;
  onToggleWatched: () => void;
  onRate: (stars: number) => void;
  onSetSeed: () => void;
}

const VECTOR_AXES: (keyof TasteVector)[] = [
  'pacing',
  'cerebral',
  'tension',
  'warmth',
  'spectacle',
  'surrealism',
];

export function MovieDetailModal({
  result,
  isLiked,
  isDisliked,
  isWatchlisted,
  isWatched,
  userRating,
  isSeed,
  onClose,
  onToggleLike,
  onToggleDislike,
  onToggleWatchlist,
  onToggleWatched,
  onRate,
  onSetSeed,
}: MovieDetailModalProps) {
  useEffect(() => {
    if (!result) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [result, onClose]);

  if (!result) return null;

  const { movie, matchScore, reasons } = result;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-movie-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close movie details"
          className="absolute right-4 top-4 z-20 h-10 w-10 inline-flex items-center justify-center rounded-full bg-zinc-900/90 border border-zinc-700 text-zinc-200 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Poster Column */}
          <div className="md:col-span-5 relative aspect-[3/4] md:aspect-auto md:min-h-[520px] bg-zinc-950">
            <PosterArtwork movie={movie} className="h-full w-full" />
          </div>

          {/* Right Editorial Info Column */}
          <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              {/* Unboxed editorial metadata */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-tabular text-zinc-400 pr-10">
                <span className="text-[#E5A93B] font-medium">{matchScore}% match</span>
                <span aria-hidden="true">·</span>
                <span>{movie.year}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.runtime} min</span>
                <span aria-hidden="true">·</span>
                <span>{movie.country}</span>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-200">Consensus {movie.rating.toFixed(1)}/10</span>
              </div>

              <div>
                <h2
                  id="modal-movie-title"
                  className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-zinc-50 text-balance"
                >
                  {movie.title}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Directed by <span className="text-zinc-200 font-medium">{movie.director}</span>
                  <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
                  <span>{movie.genres.join(', ')}</span>
                </p>
              </div>

              <p className="text-sm leading-relaxed text-zinc-200">
                {movie.synopsis}
              </p>

              {/* Why Recommended & Curator Note */}
              <div className="pt-4 border-t border-zinc-800/80 space-y-2">
                <p className="text-xs font-medium text-zinc-400">Why Marquee recommends this</p>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {reasons.join(' — ')}
                </p>
                <p className="text-xs text-zinc-400 italic leading-relaxed">
                  “{movie.curatorNote}”
                </p>
              </div>

              {movie.cast.length > 0 && (
                <p className="text-xs text-zinc-400">
                  <span className="text-zinc-500">Featuring:</span>{' '}
                  <span className="text-zinc-300">{movie.cast.join(', ')}</span>
                </p>
              )}

              {/* 6-Axis Cinema DNA */}
              <div className="pt-4 border-t border-zinc-800/80">
                <p className="text-xs font-medium text-zinc-400 mb-3">Film Texture Profile</p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {VECTOR_AXES.map((axis) => {
                    const val = movie.vector[axis];
                    return (
                      <div key={axis} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-400">{VECTOR_LABELS[axis].label}</span>
                          <span className="font-mono-tabular text-zinc-300">{val}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E5A93B]"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Rating & Actions */}
            <div className="pt-4 border-t border-zinc-800/90 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-400">Your rating</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => onRate(star === userRating ? 0 : star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 transition-colors ${
                          star <= userRating
                            ? 'fill-[#E5A93B] text-[#E5A93B]'
                            : 'text-zinc-600 hover:text-zinc-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onToggleWatchlist}
                  className={`h-10 px-4 inline-flex items-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isWatchlisted
                      ? 'bg-[#E5A93B] text-zinc-950'
                      : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isWatchlisted ? 'fill-current' : ''}`} />
                  <span>{isWatchlisted ? 'Saved to Watchlist' : 'Add to Watchlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSetSeed();
                    onClose();
                  }}
                  className={`h-10 px-4 inline-flex items-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isSeed
                      ? 'border-[#E5A93B] text-[#E5A93B] bg-[#E5A93B]/10'
                      : 'border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>{isSeed ? 'Active Seed Film' : 'Find Similar Films'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleWatched}
                  className={`h-10 px-3.5 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isWatched
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label="Like film"
                  className={`h-10 w-10 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    isLiked
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                      : 'border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleDislike();
                    onClose();
                  }}
                  aria-label="Pass on film"
                  title="Pass on this film"
                  className={`h-10 w-10 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    isDisliked
                      ? 'border-zinc-600 bg-zinc-800 text-zinc-200'
                      : 'border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
