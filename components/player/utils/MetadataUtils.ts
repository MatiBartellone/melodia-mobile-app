/**
 * MetadataUtils - Handles song metadata fetching, normalization, and caching
 * Provides clean interfaces for retrieving song information from catalog service
 */
export interface SongMetadata {
  title: string | null;
  artist: string | null;
  coverUrl: string | null;
  duration?: number | null;
  albumName?: string | null;
}

export class MetadataManager {
  private metadataCache: Map<string, SongMetadata> = new Map();
  private catalogService: any = null;

  constructor() {
    this.loadCatalogService();
  }

  private async loadCatalogService() {
    try {
      const catalogMod = await import('@/services/catalogService');
      this.catalogService = catalogMod.default || catalogMod.catalogService;
    } catch (error) {
      console.warn('MetadataManager: Failed to load catalog service', error);
    }
  }

  /**
   * Fetch and normalize metadata for a song
   */
  async fetchMetadata(songId: string, useCache: boolean = true): Promise<SongMetadata | null> {
    // Check cache first
    if (useCache && this.metadataCache.has(songId)) {
      return this.metadataCache.get(songId)!;
    }

    try {
      if (!this.catalogService) {
        await this.loadCatalogService();
      }

      if (!this.catalogService) {
        console.warn('MetadataManager: Catalog service not available');
        return null;
      }

      const rawMetadata = await this.catalogService.getSongById(songId);
      if (!rawMetadata) {
        return null;
      }

      // Normalize the metadata
      const metadata = this.normalizeMetadata(rawMetadata);
      
      // Cache the result
      this.metadataCache.set(songId, metadata);
      
      return metadata;
    } catch (error) {
      console.warn('MetadataManager: Failed to fetch metadata for', songId, error);
      return null;
    }
  }

  /**
   * Normalize raw metadata from catalog service into consistent format
   */
  private normalizeMetadata(rawMetadata: any): SongMetadata {
    const title = rawMetadata?.title ?? rawMetadata?.name ?? null;
    
    // Handle artists - could be array of names or objects
    let artist: string | null = null;
    const artistNames = rawMetadata?.artists_names ?? rawMetadata?.artists ?? [];
    
    if (Array.isArray(artistNames)) {
      artist = artistNames.length > 0 ? artistNames.join(', ') : null;
    } else if (typeof artistNames === 'string') {
      artist = artistNames;
    } else if (artistNames && typeof artistNames === 'object' && artistNames.name) {
      artist = artistNames.name;
    }

    const coverUrl = rawMetadata?.cover_url ?? rawMetadata?.image_url ?? null;
    const duration = rawMetadata?.duration ?? rawMetadata?.duration_ms ?? null;
    const albumName = rawMetadata?.album?.name ?? rawMetadata?.album_name ?? null;

    return {
      title,
      artist,
      coverUrl,
      duration,
      albumName,
    };
  }

  /**
   * Batch fetch metadata for multiple songs
   */
  async fetchBatchMetadata(songIds: string[], useCache: boolean = true): Promise<Map<string, SongMetadata | null>> {
    const results = new Map<string, SongMetadata | null>();
    
    // Process in parallel but limit concurrency to avoid overwhelming the service
    const chunkSize = 5;
    for (let i = 0; i < songIds.length; i += chunkSize) {
      const chunk = songIds.slice(i, i + chunkSize);
      const chunkPromises = chunk.map(async (songId) => {
        const metadata = await this.fetchMetadata(songId, useCache);
        return { songId, metadata };
      });
      
      const chunkResults = await Promise.all(chunkPromises);
      chunkResults.forEach(({ songId, metadata }) => {
        results.set(songId, metadata);
      });
    }
    
    return results;
  }

  /**
   * Get cached metadata if available
   */
  getCachedMetadata(songId: string): SongMetadata | null {
    return this.metadataCache.get(songId) || null;
  }

  /**
   * Clear metadata cache
   */
  clearCache(): void {
    this.metadataCache.clear();
  }

  /**
   * Clear specific metadata from cache
   */
  clearCachedMetadata(songId: string): void {
    this.metadataCache.delete(songId);
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.metadataCache.size,
      keys: Array.from(this.metadataCache.keys()),
    };
  }
}

// Export a singleton instance for convenience
export const metadataManager = new MetadataManager();

// Legacy export for compatibility with existing code
export default async function fetchSongMetadata(songId: string): Promise<SongMetadata | null> {
  return await metadataManager.fetchMetadata(songId);
}