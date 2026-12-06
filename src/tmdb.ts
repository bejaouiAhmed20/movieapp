import { TMDB_ACCESS_TOKEN, TMDB_API_KEY } from './firebase';

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMG_URL = 'https://image.tmdb.org/t/p/w200';

export interface TmdbMovieItem {
  id: number;
  title: string;
  poster_path?: string | null;
  release_date?: string;
}

export interface TmdbListResponse {
  results: TmdbMovieItem[];
}

export interface TmdbMovieDetail {
  title?: string;
  poster_path?: string | null;
  release_date?: string;
  genres?: { id: number; name: string }[];
  credits?: { cast?: { name: string }[] };
}

// Demo movies used only as a fallback if TMDB is unreachable
export const FALLBACK_MOVIES = [
  {
    id: 'tmdb_155',
    tmdbId: 155,
    title: 'The Dark Knight',
    poster: 'https://image.tmdb.org/t/p/w200/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    year: '2008',
    genres: ['Action', 'Crime', 'Drama'],
    actors: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart', 'Michael Caine', 'Gary Oldman'],
    custom: false,
  },
  {
    id: 'tmdb_272',
    tmdbId: 272,
    title: 'Batman Begins',
    poster: 'https://image.tmdb.org/t/p/w200/4MpN4CiiZuZe6GRfZKdEX5Ufr7m.jpg',
    year: '2005',
    genres: ['Action', 'Crime', 'Drama'],
    actors: ['Christian Bale', 'Michael Caine', 'Liam Neeson', 'Katie Holmes', 'Gary Oldman'],
    custom: false,
  },
  {
    id: 'tmdb_27205',
    tmdbId: 27205,
    title: 'Inception',
    poster: 'https://image.tmdb.org/t/p/w200/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    year: '2010',
    genres: ['Action', 'Science Fiction', 'Adventure'],
    actors: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page', 'Tom Hardy', 'Ken Watanabe'],
    custom: false,
  },
];

// Build TMDB request headers with Bearer token
function getTmdbHeaders(): Record<string, string> {
  return {
    accept: 'application/json',
    Authorization: `Bearer ${TMDB_ACCESS_TOKEN}`,
  };
}

// Build full TMDB URL with language and API key parameters
function buildTmdbUrl(path: string, params: Record<string, string | number> = {}): string {
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('api_key', TMDB_API_KEY);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

// Generic TMDB GET request helper
async function fetchTmdb<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const res = await fetch(buildTmdbUrl(path, params), { headers: getTmdbHeaders() });
  if (!res.ok) {
    throw new Error(`TMDB API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

// Fetch popular movies for the home page
export function getPopularMovies(page = 1): Promise<TmdbListResponse> {
  return fetchTmdb<TmdbListResponse>('/movie/popular', { page });
}

// Search movies by title on TMDB
export function searchMovies(query: string, page = 1): Promise<TmdbListResponse> {
  return fetchTmdb<TmdbListResponse>('/search/movie', { query, page });
}

// Fetch full movie details including genres and cast
export function getMovieDetails(id: number | string): Promise<TmdbMovieDetail> {
  return fetchTmdb<TmdbMovieDetail>(`/movie/${id}`, { append_to_response: 'credits' });
}
