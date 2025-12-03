/**
 * PlaybackUrlManager - Handles fetching and caching of presigned playback URLs
 * Provides efficient URL resolution through backend window queries
 */
export interface PlaybackUrlResult {
  songId: string;
  url: string | null;
  expiresIn?: number | null;
  source?: string | null;
}

export class PlaybackUrlManager {
  private playbackService: any = null;
  private urlCache: Map<string, { url: string; expiresAt: number }> = new Map();

  constructor() {
    this.loadPlaybackService();
  }

  private async loadPlaybackService() {
    try {
      const playbackMod = await import('@/services/playbackService');
      this.playbackService = playbackMod.default || playbackMod.playbackService;
    } catch (error) {
      console.warn('PlaybackUrlManager: Failed to load playback service', error);
    }
  }

  /**
   * Find playback URL for a specific song using backend window queries
   */
  async findPlaybackUrl(
    songId: string,
    userId?: string,
    options: {
      expandWindow?: boolean;
      useCache?: boolean;
    } = {}
  ): Promise<string | null> {
    const { expandWindow = false, useCache = true } = options;

    // Check cache first
    if (useCache) {
      const cached = this.getCachedUrl(songId);
      if (cached) {
        return cached;
      }
    }

    try {
      if (!this.playbackService) {
        await this.loadPlaybackService();
      }

      if (!this.playbackService) {
        console.warn('PlaybackUrlManager: Playback service not available');
        return null;
      }

      // Try small window first
      try {
        const window = await this.playbackService.current(userId, 0, 0);
        const found = window?.items?.find((item: any) => item.item_id === songId);
        if (found && found.playback) {
          this.cacheUrl(songId, found.playback, found.expires_in);
          return found.playback;
        }
      } catch (error) {
        // Continue to expanded window if small window fails
      }

      // Try expanded window if requested
      if (expandWindow) {
        try {
          const window = await this.playbackService.current(userId, 10, 10);
          const found = window?.items?.find((item: any) => item.item_id === songId);
          if (found && found.playback) {
            this.cacheUrl(songId, found.playback, found.expires_in);
            return found.playback;
          }
        } catch (error) {
          console.warn('PlaybackUrlManager: Expanded window query failed', error);
        }
      }

      return null;
    } catch (error) {
      console.warn('PlaybackUrlManager: Failed to find playback URL for', songId, error);
      return null;
    }
  }

  /**
   * Get playback URLs for multiple songs in a queue window
   */
  async getQueuePlaybackUrls(
    userId: string,
    prev: number = 0,
    next: number = 10
  ): Promise<PlaybackUrlResult[]> {
    try {
      if (!this.playbackService) {
        await this.loadPlaybackService();
      }

      if (!this.playbackService) {
        return [];
      }

      const window = await this.playbackService.current(userId, prev, next);
      const results: PlaybackUrlResult[] = [];

      if (window?.items) {
        for (const item of window.items) {
          // Cache the URL if it exists
          if (item.playback) {
            this.cacheUrl(item.item_id, item.playback, item.expires_in);
          }

          results.push({
            songId: item.item_id,
            url: item.playback || null,
            expiresIn: item.expires_in || null,
            source: item.source || null,
          });
        }
      }

      return results;
    } catch (error) {
      console.warn('PlaybackUrlManager: Failed to get queue playback URLs', error);
      return [];
    }
  }

  /**
   * Get cached URL if available and not expired
   */
  private getCachedUrl(songId: string): string | null {
    const cached = this.urlCache.get(songId);
    if (!cached) {
      return null;
    }

    // Check if expired
    if (Date.now() >= cached.expiresAt) {
      this.urlCache.delete(songId);
      return null;
    }

    return cached.url;
  }

  /**
   * Cache a playback URL with expiration
   */
  private cacheUrl(songId: string, url: string, expiresIn?: number | null): void {
    // Default to 1 hour expiration if not specified
    const defaultExpirationMs = 60 * 60 * 1000;
    const expirationMs = expiresIn ? expiresIn * 1000 : defaultExpirationMs;
    const expiresAt = Date.now() + expirationMs;

    this.urlCache.set(songId, { url, expiresAt });
  }

  /**
   * Clear expired URLs from cache
   */
  clearExpiredUrls(): void {
    const now = Date.now();
    for (const [songId, cached] of this.urlCache.entries()) {
      if (now >= cached.expiresAt) {
        this.urlCache.delete(songId);
      }
    }
  }

  /**
   * Clear all cached URLs
   */
  clearAllUrls(): void {
    this.urlCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: Array<{ songId: string; expiresAt: number }> } {
    return {
      size: this.urlCache.size,
      entries: Array.from(this.urlCache.entries()).map(([songId, cached]) => ({
        songId,
        expiresAt: cached.expiresAt,
      })),
    };
  }

  /**
   * Preload URLs for upcoming songs in queue
   */
  async preloadQueueUrls(userId: string, currentIndex: number, lookahead: number = 3): Promise<void> {
    try {
      // Get a window starting from current index
      await this.getQueuePlaybackUrls(userId, 0, lookahead);
    } catch (error) {
      console.warn('PlaybackUrlManager: Failed to preload queue URLs', error);
    }
  }
}

// Export a singleton instance for convenience
export const playbackUrlManager = new PlaybackUrlManager();

// Legacy export for compatibility
export async function findPlaybackUrlForSong(
  songId: string,
  userId?: string,
  expandWindow: boolean = false
): Promise<string | null> {
  return await playbackUrlManager.findPlaybackUrl(songId, userId, { expandWindow });
}