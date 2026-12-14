import { useState } from 'react';
import type { Movie, PosterMotif } from '../types/movie';

interface PosterArtworkProps {
  movie: Movie;
  className?: string;
  compact?: boolean;
}

function MotifGraphic({ motif, accent }: { motif: PosterMotif; accent: string }) {
  switch (motif) {
    case 'monolith':
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          <defs>
            <linearGradient id={`grad-mono-${accent}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.85" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <rect x="74" y="34" width="52" height="170" fill={`url(#grad-mono-${accent})`} />
          <line x1="24" y1="204" x2="176" y2="204" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
          <circle cx="100" cy="64" r="14" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1" />
        </svg>
      );
    case 'lens':
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          <circle cx="100" cy="115" r="64" fill="none" stroke={accent} strokeOpacity="0.3" strokeWidth="1" />
          <circle cx="100" cy="115" r="46" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="100" cy="115" r="24" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" />
          <line x1="20" y1="115" x2="180" y2="115" stroke={accent} strokeOpacity="0.2" strokeWidth="1" />
          <line x1="100" y1="30" x2="100" y2="200" stroke={accent} strokeOpacity="0.2" strokeWidth="1" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          <polygon
            points="100,38 164,174 36,174"
            fill={accent}
            fillOpacity="0.14"
            stroke={accent}
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />
          <polygon
            points="100,68 142,160 58,160"
            fill="none"
            stroke={accent}
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <line x1="22" y1="128" x2="178" y2="96" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          <circle cx="100" cy="118" r="44" fill={accent} fillOpacity="0.25" />
          <line x1="18" y1="126" x2="182" y2="126" stroke={accent} strokeOpacity="0.7" strokeWidth="1.5" />
          <line x1="34" y1="142" x2="166" y2="142" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
          <line x1="56" y1="158" x2="144" y2="158" stroke={accent} strokeOpacity="0.2" strokeWidth="1" />
        </svg>
      );
    case 'labyrinth':
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          <rect x="40" y="48" width="120" height="120" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" />
          <rect x="58" y="66" width="84" height="84" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="76" y="84" width="48" height="48" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.2" />
          <line x1="40" y1="48" x2="76" y2="84" stroke={accent} strokeOpacity="0.25" strokeWidth="1" />
          <line x1="160" y1="48" x2="124" y2="84" stroke={accent} strokeOpacity="0.25" strokeWidth="1" />
        </svg>
      );
    case 'wave':
    default:
      return (
        <svg viewBox="0 0 200 260" className="w-full h-full opacity-80" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M 18 ${88 + i * 18} Q 65 ${66 + i * 18} 100 ${88 + i * 18} T 182 ${88 + i * 18}`}
              fill="none"
              stroke={accent}
              strokeOpacity={0.6 - i * 0.09}
              strokeWidth="1.3"
            />
          ))}
        </svg>
      );
  }
}

export function PosterArtwork({ movie, className = '', compact = false }: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(movie.posterImage) && !imgFailed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-zinc-900 ${className}`}>
        <img
          src={movie.posterImage}
          alt={`${movie.title} (${movie.year}) cinema still`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden border border-zinc-800/80 ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 34%, ${movie.artwork.accent}22 0%, ${movie.artwork.surface} 68%, #09090B 100%)`,
      }}
    >
      {/* Top editorial catalog mark */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3.5 text-[11px] font-mono-tabular tracking-wider text-zinc-400">
        <span>{movie.year}</span>
        <span>{movie.country.split('/')[0].trim()}</span>
      </div>

      {/* Geometric cinema sleeve graphic */}
      <div className="relative z-0 flex-1 flex items-center justify-center px-3">
        <MotifGraphic motif={movie.artwork.motif} accent={movie.artwork.accent} />
      </div>

      {/* Editorial typographic title lockup */}
      <div className="relative z-10 px-4 pb-4 pt-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
        <p className="text-[11px] font-medium text-zinc-400 truncate">
          {movie.director}
        </p>
        <h4
          className={`font-display font-semibold tracking-tight text-zinc-100 leading-tight mt-0.5 ${
            compact ? 'text-sm line-clamp-2' : 'text-base line-clamp-2'
          }`}
        >
          {movie.title}
        </h4>
      </div>
    </div>
  );
}
