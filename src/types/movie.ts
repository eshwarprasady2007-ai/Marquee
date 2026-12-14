export type PosterMotif =
  | 'monolith'
  | 'lens'
  | 'prism'
  | 'horizon'
  | 'labyrinth'
  | 'wave';

export interface TasteVector {
  pacing: number; // 0 (meditative slow-burn) -> 100 (kinetic/relentless)
  cerebral: number; // 0 (pure visceral/instinctual) -> 100 (layered/intellectual)
  tension: number; // 0 (serene/comforting) -> 100 (white-knuckle suspense)
  warmth: number; // 0 (bleak/clinical) -> 100 (tender/humanist)
  spectacle: number; // 0 (chamber/intimate) -> 100 (epic/world-building)
  surrealism: number; // 0 (grounded realism) -> 100 (dreamlike/abstract)
}

export interface Movie {
  id: string;
  title: string;
  director: string;
  year: number;
  runtime: number;
  genres: string[];
  moods: string[];
  country: string;
  rating: number;
  synopsis: string;
  curatorNote: string;
  cast: string[];
  posterImage?: string;
  artwork: {
    accent: string;
    surface: string;
    motif: PosterMotif;
  };
  vector: TasteVector;
  isAiSuggested?: boolean;
}

export interface FilterState {
  search: string;
  genre: string;
  mood: string;
  era: 'all' | 'classic' | '2000s' | '2010s' | '2020s';
  maxRuntime: number;
  seedMovieId: string | null;
  targetVector: Partial<TasteVector>;
  sortBy: 'match' | 'rating' | 'year' | 'runtime';
}

export interface RecommendationResult {
  movie: Movie;
  matchScore: number;
  reasons: string[];
}

export interface UserPreferences {
  likedIds: string[];
  dislikedIds: string[];
  watchlistIds: string[];
  watchedIds: string[];
  ratings: Record<string, number>;
  aiSavedMovies: Movie[];
}

export interface AiCatalogMatch {
  id: string;
  matchScore: number;
  reason: string;
}

export interface AiDiscoveryMovie {
  title: string;
  director: string;
  year: number;
  runtime: number;
  genres: string[];
  moods: string[];
  country: string;
  rating: number;
  synopsis: string;
  reason: string;
  cast: string[];
  vector: TasteVector;
}

export interface AiConciergeResponse {
  curatorSummary: string;
  catalogMatches: AiCatalogMatch[];
  newDiscoveries: AiDiscoveryMovie[];
}
