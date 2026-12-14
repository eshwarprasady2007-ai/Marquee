import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface CatalogSummaryItem {
  id: string;
  title: string;
  director: string;
  year: number;
  genres: string[];
  moods: string[];
}

interface RecommendRequestBody {
  prompt: string;
  likedMovies?: string[];
  dislikedMovies?: string[];
  catalogSummary?: CatalogSummaryItem[];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/recommend', async (req, res) => {
    try {
      const body = (req.body ?? {}) as RecommendRequestBody;
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

      if (!prompt) {
        res.status(400).json({ error: 'Please describe the kind of film or mood you are looking for.' });
        return;
      }

      const likedMovies = Array.isArray(body.likedMovies) ? body.likedMovies.slice(0, 15) : [];
      const dislikedMovies = Array.isArray(body.dislikedMovies) ? body.dislikedMovies.slice(0, 15) : [];
      const catalogSummary = Array.isArray(body.catalogSummary) ? body.catalogSummary.slice(0, 40) : [];

      const ai = getAiClient();

      const userContext = [
        `User Request: "${prompt}"`,
        likedMovies.length > 0 ? `Films the user already loves: ${likedMovies.join(', ')}` : '',
        dislikedMovies.length > 0 ? `Films to steer away from: ${dislikedMovies.join(', ')}` : '',
        catalogSummary.length > 0
          ? `Available Catalog IDs:\n${catalogSummary
              .map((c) => `- ${c.id}: "${c.title}" (${c.year}, dir. ${c.director}) [${c.genres.join(', ')} | ${c.moods.join(', ')}]`)
              .join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContext,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: [
            'You are a world-class film programmer and cinema curator for Marquee.',
            'Given the user request, taste history, and catalog list:',
            '1. Write a concise 1-2 sentence curatorSummary explaining the thematic thread of your picks.',
            '2. Select 2 to 3 strongest matches from the Available Catalog IDs (only use exact IDs from the provided list; avoid films the user dislikes). Give each a realistic matchScore (80-99) and a crisp 1-sentence reason.',
            '3. Recommend 3 real, critically acclaimed films NOT in the Available Catalog IDs that fit the request brilliantly. Provide accurate release year, director, runtime in minutes, genres, moods, country, critical rating (out of 10), 2-sentence synopsis, lead cast (2-3 actors), 1-sentence match reason, and a 6-axis taste vector (0-100 integers).',
            'Never invent fictional movies. Keep tone authoritative, insightful, and concise.',
          ].join(' '),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              curatorSummary: { type: Type.STRING },
              catalogMatches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    matchScore: { type: Type.INTEGER },
                    reason: { type: Type.STRING },
                  },
                  required: ['id', 'matchScore', 'reason'],
                },
              },
              newDiscoveries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    director: { type: Type.STRING },
                    year: { type: Type.INTEGER },
                    runtime: { type: Type.INTEGER },
                    genres: { type: Type.ARRAY, items: { type: Type.STRING } },
                    moods: { type: Type.ARRAY, items: { type: Type.STRING } },
                    country: { type: Type.STRING },
                    rating: { type: Type.NUMBER },
                    synopsis: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    cast: { type: Type.ARRAY, items: { type: Type.STRING } },
                    vector: {
                      type: Type.OBJECT,
                      properties: {
                        pacing: { type: Type.INTEGER },
                        cerebral: { type: Type.INTEGER },
                        tension: { type: Type.INTEGER },
                        warmth: { type: Type.INTEGER },
                        spectacle: { type: Type.INTEGER },
                        surrealism: { type: Type.INTEGER },
                      },
                      required: ['pacing', 'cerebral', 'tension', 'warmth', 'spectacle', 'surrealism'],
                    },
                  },
                  required: [
                    'title',
                    'director',
                    'year',
                    'runtime',
                    'genres',
                    'moods',
                    'country',
                    'rating',
                    'synopsis',
                    'reason',
                    'cast',
                    'vector',
                  ],
                },
              },
            },
            required: ['curatorSummary', 'catalogMatches', 'newDiscoveries'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'The curator returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
      const message =
        errObj?.message || 'Unable to generate film recommendations right now.';
      console.error('[api/recommend] error:', message);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Marquee server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Marquee server:', err);
  process.exit(1);
});
