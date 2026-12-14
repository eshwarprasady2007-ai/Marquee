import type {
  FilterState,
  Movie,
  RecommendationResult,
  TasteVector,
  UserPreferences,
} from '../types/movie';

const VECTOR_KEYS: (keyof TasteVector)[] = [
  'pacing',
  'cerebral',
  'tension',
  'warmth',
  'spectacle',
  'surrealism',
];

export const VECTOR_LABELS: Record<keyof TasteVector, { label: string; low: string; high: string }> = {
  pacing: { label: 'Pacing', low: 'Meditative', high: 'Kinetic' },
  cerebral: { label: 'Depth', low: 'Instinctual', high: 'Cerebral' },
  tension: { label: 'Tension', low: 'Serene', high: 'White-Knuckle' },
  warmth: { label: 'Warmth', low: 'Clinical', high: 'Humanist' },
  spectacle: { label: 'Scale', low: 'Intimate', high: 'Monumental' },
  surrealism: { label: 'Reality', low: 'Grounded', high: 'Dreamlike' },
};

function cosineSimilarity(a: TasteVector, b: TasteVector): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const key of VECTOR_KEYS) {
    const va = a[key];
    const vb = b[key];
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  if (magA === 0 || magB === 0) return 0.5;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function euclideanProximity(a: TasteVector, b: Partial<TasteVector>): number {
  const activeKeys = VECTOR_KEYS.filter((k) => typeof b[k] === 'number');
  if (activeKeys.length === 0) return 1;
  let sqSum = 0;
  for (const key of activeKeys) {
    const diff = a[key] - (b[key] as number);
    sqSum += diff * diff;
  }
  const rms = Math.sqrt(sqSum / activeKeys.length); // 0 to 100
  return Math.max(0, 1 - rms / 85);
}

export function computeUserTasteCentroid(
  catalog: Movie[],
  prefs: UserPreferences
): TasteVector | null {
  const positiveWeights = new Map<string, number>();

  for (const id of prefs.likedIds) {
    positiveWeights.set(id, (positiveWeights.get(id) ?? 0) + 1.2);
  }
  for (const id of prefs.watchlistIds) {
    positiveWeights.set(id, (positiveWeights.get(id) ?? 0) + 0.5);
  }
  for (const [id, stars] of Object.entries(prefs.ratings)) {
    if (stars >= 4) {
      positiveWeights.set(id, (positiveWeights.get(id) ?? 0) + (stars - 2) * 0.8);
    }
  }

  if (positiveWeights.size === 0) return null;

  const accum: TasteVector = {
    pacing: 0,
    cerebral: 0,
    tension: 0,
    warmth: 0,
    spectacle: 0,
    surrealism: 0,
  };
  let totalWeight = 0;

  for (const movie of catalog) {
    const w = positiveWeights.get(movie.id);
    if (!w) continue;
    totalWeight += w;
    for (const key of VECTOR_KEYS) {
      accum[key] += movie.vector[key] * w;
    }
  }

  if (totalWeight === 0) return null;

  for (const key of VECTOR_KEYS) {
    accum[key] = Math.round(accum[key] / totalWeight);
  }

  return accum;
}

export function getGenreAffinities(
  catalog: Movie[],
  prefs: UserPreferences
): { genre: string; score: number; count: number }[] {
  const scores = new Map<string, { score: number; count: number }>();
  const likedSet = new Set(prefs.likedIds);
  const watchlistSet = new Set(prefs.watchlistIds);

  for (const movie of catalog) {
    const rating = prefs.ratings[movie.id];
    let weight = 0;
    if (likedSet.has(movie.id)) weight += 2;
    if (watchlistSet.has(movie.id)) weight += 0.8;
    if (rating && rating >= 4) weight += rating - 2.5;
    if (weight <= 0) continue;

    for (const g of movie.genres) {
      const current = scores.get(g) ?? { score: 0, count: 0 };
      scores.set(g, { score: current.score + weight, count: current.count + 1 });
    }
  }

  const list = Array.from(scores.entries()).map(([genre, data]) => ({
    genre,
    score: data.score,
    count: data.count,
  }));
  list.sort((a, b) => b.score - a.score);
  return list;
}

export function computeRecommendations(
  catalog: Movie[],
  prefs: UserPreferences,
  filters: FilterState
): RecommendationResult[] {
  const dislikedSet = new Set(prefs.dislikedIds);
  const likedSet = new Set(prefs.likedIds);
  const seedMovie = filters.seedMovieId
    ? catalog.find((m) => m.id === filters.seedMovieId) ?? null
    : null;
  const userCentroid = computeUserTasteCentroid(catalog, prefs);
  const genreAffinities = getGenreAffinities(catalog, prefs);
  const topGenreMap = new Map(genreAffinities.map((g) => [g.genre, g.score]));
  const maxGenreScore = genreAffinities[0]?.score || 1;

  // Favorite directors based on likes / high ratings
  const favoriteDirectors = new Set<string>();
  for (const m of catalog) {
    if (likedSet.has(m.id) || (prefs.ratings[m.id] ?? 0) >= 4) {
      favoriteDirectors.add(m.director);
    }
  }

  const filtered = catalog.filter((movie) => {
    if (dislikedSet.has(movie.id) && filters.seedMovieId !== movie.id) {
      return false;
    }
    if (filters.search.trim()) {
      const q = filters.search.toLowerCase();
      const hay = `${movie.title} ${movie.director} ${movie.genres.join(' ')} ${movie.moods.join(' ')} ${movie.cast.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.genre !== 'All' && !movie.genres.includes(filters.genre)) {
      return false;
    }
    if (filters.mood !== 'All' && !movie.moods.includes(filters.mood)) {
      return false;
    }
    if (filters.era === 'classic' && movie.year >= 2000) return false;
    if (filters.era === '2000s' && (movie.year < 2000 || movie.year > 2009)) return false;
    if (filters.era === '2010s' && (movie.year < 2010 || movie.year > 2019)) return false;
    if (filters.era === '2020s' && movie.year < 2020) return false;
    if (movie.runtime > filters.maxRuntime) return false;
    return true;
  });

  const hasCustomSliders = Object.values(filters.targetVector).some(
    (v) => typeof v === 'number'
  );

  const scored: RecommendationResult[] = filtered.map((movie) => {
    const reasons: string[] = [];

    // 1. Base critical acclaim signal (0..1)
    let score = ((movie.rating - 7.5) / 1.5) * 0.22 + 0.55;

    // 2. Seed film similarity (strongest anchor if selected)
    if (seedMovie) {
      if (seedMovie.id === movie.id) {
        return {
          movie,
          matchScore: 99,
          reasons: ['Selected anchor film for your current discovery session'],
        };
      }
      const vecSim = cosineSimilarity(seedMovie.vector, movie.vector);
      const sharedGenres = movie.genres.filter((g) => seedMovie.genres.includes(g));
      const sharedMoods = movie.moods.filter((m) => seedMovie.moods.includes(m));
      const sameDirector = movie.director === seedMovie.director;

      const seedScore =
        vecSim * 0.58 +
        (sharedGenres.length / Math.max(seedMovie.genres.length, 1)) * 0.22 +
        (sharedMoods.length / Math.max(seedMovie.moods.length, 1)) * 0.14 +
        (sameDirector ? 0.08 : 0);

      score = seedScore * 0.78 + score * 0.22;

      if (sameDirector) {
        reasons.push(`Directed by ${movie.director}, matching ${seedMovie.title}`);
      }
      if (sharedMoods.length > 0) {
        reasons.push(`Shares ${sharedMoods.slice(0, 2).join(' & ').toLowerCase()} tone with ${seedMovie.title}`);
      } else if (sharedGenres.length > 0) {
        reasons.push(`Overlaps in ${sharedGenres.join(', ')} with ${seedMovie.title}`);
      }
    }

    // 3. Learned User Taste Centroid
    if (userCentroid && !likedSet.has(movie.id)) {
      const tasteSim = cosineSimilarity(userCentroid, movie.vector);
      const genreOverlap = movie.genres.reduce(
        (acc, g) => acc + (topGenreMap.get(g) ?? 0) / maxGenreScore,
        0
      );
      const normalizedGenreBoost = Math.min(1, genreOverlap / Math.max(movie.genres.length, 1));
      const learnedScore = tasteSim * 0.68 + normalizedGenreBoost * 0.32;

      score = seedMovie ? score * 0.72 + learnedScore * 0.28 : learnedScore * 0.72 + score * 0.28;

      if (favoriteDirectors.has(movie.director) && reasons.length < 2) {
        reasons.push(`From ${movie.director}, a director in your favorites`);
      }
      const bestGenre = movie.genres.find((g) => (topGenreMap.get(g) ?? 0) > 0);
      if (bestGenre && reasons.length < 2) {
        reasons.push(`Aligned with your ${bestGenre} affinity`);
      }
    }

    // 4. Interactive Taste Dials
    if (hasCustomSliders) {
      const sliderFit = euclideanProximity(movie.vector, filters.targetVector);
      score = score * 0.45 + sliderFit * 0.55;
      if (sliderFit > 0.75) {
        reasons.push('Matches your tuned pacing, depth & tension profile');
      }
    }

    // 5. Filter & fallback curator reasoning so every card is transparent
    if (filters.mood !== 'All' && movie.moods.includes(filters.mood) && reasons.length < 2) {
      reasons.push(`Curated for a ${filters.mood.toLowerCase()} screening mood`);
    }
    if (reasons.length === 0) {
      const dominantAxis = VECTOR_KEYS.reduce((best, k) =>
        movie.vector[k] > movie.vector[best] ? k : best
      );
      reasons.push(
        `Standout ${VECTOR_LABELS[dominantAxis].high.toLowerCase()} craft (${movie.rating.toFixed(1)} consensus)`
      );
    }

    const matchScore = Math.max(58, Math.min(99, Math.round(score * 99)));
    return {
      movie,
      matchScore,
      reasons: reasons.slice(0, 2),
    };
  });

  scored.sort((a, b) => {
    if (filters.sortBy === 'rating') return b.movie.rating - a.movie.rating;
    if (filters.sortBy === 'year') return b.movie.year - a.movie.year;
    if (filters.sortBy === 'runtime') return a.movie.runtime - b.movie.runtime;
    return b.matchScore - a.matchScore;
  });

  return scored;
}
