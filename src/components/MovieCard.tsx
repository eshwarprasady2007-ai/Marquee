import { Bookmark, Check, Compass, Heart, Star, ThumbsDown } from 'lucide-react';
import type { RecommendationResult } from '../types/movie';
import { PosterArtwork } from './PosterArtwork';

interface MovieCardProps {
  result: RecommendationResult;
  isLiked: boolean;
  isWatchlisted: boolean;
  isWatched: boolean;
  userRating?: number;
  isSeed?: boolean;
  onSelect: () => void;
  onToggleLike: () => void;
  onToggleDislike: () => void;
  onToggleWatchlist: () => void;
  onSetSeed: () => void;
}

export function MovieCard({
  result,
  isLiked,
  isWatchlisted,
  isWatched,
  userRating,
  isSeed = false,
  onSelect,
  onToggleLike,
  onToggleDislike,
  onToggleWatchlist,
  onSetSeed,
}: MovieCardProps) {
  const { movie, matchScore, reasons } = result;

  return (
    <article className="group flex flex-col bg-[#121215] border border-zinc-800/90 rounded-xl overflow-hidden transition-colors duration-200 hover:border-zinc-700">
      {/* Clickable 3:4 Poster Frame */}
      <button
        type="button"
        onClick={onSelect}
        className="relative aspect-[3/4] w-full text-left focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:outline-offset-[-2px] cursor-pointer"
        aria-label={`Open details for ${movie.title}`}
      >
        <PosterArtwork movie={movie} className="h-full w-full" />

        {/* Subtle bottom-left unboxed match score & rating */}
        <div className="absolute inset-x-0 bottom-0 p-3.5 flex items-end justify-between gap-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent">
          <div className="flex items-center gap-2 text-xs font-mono-tabular">
            <span className="text-[#E5A93B] font-medium">{matchScore}% match</span>
            <span className="text-zinc-500" aria-hidden="true">·</span>
            <span className="text-zinc-200 flex items-center gap-1">
              <Star className="w-3 h-3 fill-[#E5A93B] text-[#E5A93B]" aria-hidden="true" />
              {movie.rating.toFixed(1)}
            </span>
          </div>
          {isWatched && (
            <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
              <Check className="w-3 h-3" aria-hidden="true" />
              Watched
            </span>
          )}
        </div>
      </button>

      {/* Content & Unboxed Metadata */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <button
            type="button"
            onClick={onSelect}
            className="text-left w-full group/title focus-visible:outline-none focus-visible:underline cursor-pointer"
          >
            <h3 className="font-display text-base font-semibold tracking-tight text-zinc-100 group-hover/title:text-[#E5A93B] transition-colors line-clamp-1">
              {movie.title}
            </h3>
          </button>

          {/* Zero-pill metadata line */}
          <p className="mt-1 text-xs text-zinc-400 font-mono-tabular truncate">
            {movie.year}
            <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
            {movie.runtime}m
            <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
            <span className="font-sans">{movie.genres.slice(0, 2).join(', ')}</span>
          </p>

          <p className="mt-2.5 text-xs leading-relaxed text-zinc-300 line-clamp-2">
            {reasons[0] || movie.curatorNote}
          </p>
        </div>

        {/* Clean Action Row */}
        <div className="pt-2.5 border-t border-zinc-800/80 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleLike}
              aria-label={isLiked ? `Remove like from ${movie.title}` : `Like ${movie.title}`}
              aria-pressed={isLiked}
              title={isLiked ? 'Liked' : 'Like film'}
              className={`h-9 w-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isLiked
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onToggleDislike}
              aria-label={`Not interested in ${movie.title}`}
              title="Not for me"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 transition-colors cursor-pointer"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleWatchlist}
              aria-label={isWatchlisted ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`}
              aria-pressed={isWatchlisted}
              title={isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}
              className={`h-9 w-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isWatchlisted
                  ? 'bg-[#E5A93B]/15 text-[#E5A93B]'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isWatchlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={onSetSeed}
            aria-pressed={isSeed}
            className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isSeed
                ? 'bg-[#E5A93B] text-zinc-950'
                : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80'
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSeed ? 'Anchor' : 'Similar'}</span>
          </button>
        </div>

        {userRating ? (
          <p className="text-[11px] font-mono-tabular text-zinc-400">
            Your rating: {userRating}/5
          </p>
        ) : null}
      </div>
    </article>
  );
}
