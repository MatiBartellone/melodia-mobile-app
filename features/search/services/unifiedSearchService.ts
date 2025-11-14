import fetchWithAuth from '@/utils/fetchWithAuth';
import { SearchItem, SearchType } from '../types';
import { isSongBlocked } from '@/utils/songValidation';

const SEARCH_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/search" || 'https://api.melodia.com';

interface ApiSearchItem {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  duration_ms: number | null;
  popularity: number | null;
  anticipated: boolean | null;
  state: string | null;
  regions: string[] | null;
}

interface ApiSearchResponse {
  top_result: ApiSearchItem | null;
  results: ApiSearchItem[];
  page: number;
  page_size: number;
  more: boolean;
}

const typeMapping: Record<SearchType, string> = {
  all: 'all',
  song: 'song',
  album: 'album',
  artist: 'artist',
  playlist: 'playlist',
  listener: 'listener',
  user: 'listener',
  genre: 'genre_mood',
  catalog: 'all'
};

const mapApiItemToSearchItem = (item: ApiSearchItem, userCountry: string): SearchItem => {
  // Check if song is blocked based on state and region
  let canPlay = item.type === 'song' || item.type === 'album' || item.type === 'playlist';
  
  if (item.type === 'song') {
    // Create a minimal song object for validation
    const songForValidation = {
      id: item.id,
      state: item.state,
      regions: item.regions,
      anticipated: item.anticipated,
    } as any;
    
    canPlay = !isSongBlocked(songForValidation, userCountry);
  }

  // Determine status label based on type
  let statusLabel = null;
  const isScheduled = item.state === 'Programado';
  
  if (item.type === 'song') {
    // Songs can be either "Anticipada" (if anticipated AND still scheduled) or "Programada" (if scheduled but not anticipated)
    // Once published, anticipated songs should not show any status label
    statusLabel = (item.anticipated && isScheduled) ? 'Anticipada' : (isScheduled && !item.anticipated ? 'Programada' : null);
  } else if (item.type === 'album' && isScheduled) {
    // Albums/collections can only be "Programada", never "Anticipada"
    statusLabel = 'Programada';
  }

  return {
    id: item.id,
    type: item.type as SearchType,
    title: item.title,
    subtitle: item.subtitle || undefined,
    image: item.image_url || undefined,
    cover_url: item.image_url || undefined,
    duration_ms: item.duration_ms || undefined,
    score: item.popularity || 0,
    metadata: {
      state: item.state || undefined,
      anticipated: item.anticipated || false,
      canPlay,
      isScheduled: isScheduled,
      statusLabel,

      regions: item.regions || undefined,
    },
  };
};

interface UnifiedSearchOptions {
  type?: SearchType;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
  userCountry?: string;
}

export async function unifiedSearch(
  query: string,
  options: UnifiedSearchOptions = {}
): Promise<{ topResult?: SearchItem; results: SearchItem[]; more?: boolean; page?: number }> {
  const {
    type = 'all',
    page = 1,
    pageSize = 10,
    signal,
    userCountry = '',
  } = options;

  if (!query.trim()) {
    return { results: [] };
  }

  const params = new URLSearchParams({
    q: query.trim(),
    page: page.toString(),
    page_size: pageSize.toString(),
    type: typeMapping[type],
  });

  try {
    const url = new URL('/search/search', SEARCH_URL);
    url.search = params.toString();

    const response = await fetchWithAuth(url.toString(), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      ...(signal && { signal }),
    });

    if (!response.ok) {
      throw new Error(`Search failed with status ${response.status}`);
    }

    const data: ApiSearchResponse = await response.json();

    const queryIsShort = query.trim().length < 3;
    const topResultHasLowRelevance = (data.top_result?.title?.length || 0) - query.trim().length > 3;
    
    return {
      topResult: (data.top_result && !(queryIsShort && topResultHasLowRelevance)) 
        ? mapApiItemToSearchItem(data.top_result, userCountry) 
        : undefined,
      results: data.results.map(item => mapApiItemToSearchItem(item, userCountry)),
      more: !!data.more,
      page: data.page,
    };
  } catch (error) {
    console.error('Unified search error:', error);
    throw error;
  }
}
