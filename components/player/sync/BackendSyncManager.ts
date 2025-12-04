import { playbackService, QueueResponse, QueueWindowResponse } from '../../../services/playbackService';

/**
 * BackendSyncManager - Handles all synchronization with the backend playback service
 * Manages queue state updates, position updates, and backend state reconciliation
 */
export class BackendSyncManager {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  // Backend synchronization methods
  async syncQueue(): Promise<{ queue: string[]; currentIndex: number; currentPositionMs: number; sources: string[] }> {
    try {
      const queueResponse = await playbackService.getQueue(this.userId);

      return {
        queue: queueResponse?.items || [],
        currentIndex: queueResponse?.current_index ?? 0,
        currentPositionMs: queueResponse?.current_position_ms ?? 0,
        sources: queueResponse?.sources || []
      };
    } catch (error) {
      console.warn('BackendSyncManager: Failed to sync queue from backend', error);
      throw error;
    }
  }

  async getWindow(prev: number = 0, next: number = 0): Promise<QueueWindowResponse> {
    try {
      return await playbackService.current(this.userId, prev, next);
    } catch (error) {
      console.warn('BackendSyncManager: Failed to get window from backend', error);
      throw error;
    }
  }

  async enqueue(songIds: string[], source?: string): Promise<QueueResponse> {
    try {
      return await playbackService.enqueue(this.userId, { items: songIds, source });
    } catch (error) {
      console.warn('BackendSyncManager: Failed to enqueue items', error);
      throw error;
    }
  }

  async enqueueFront(songIds: string[], source?: string): Promise<QueueResponse> {
    try {
      return await playbackService.enqueueFront(this.userId, { items: songIds, source });
    } catch (error) {
      console.warn('BackendSyncManager: Failed to enqueue front', error);
      throw error;
    }
  }

  async removeFromQueue(index: number): Promise<{ status: string }> {
    try {
      return await playbackService.remove(this.userId, { index });
    } catch (error) {
      console.warn('BackendSyncManager: Failed to remove from queue', error);
      throw error;
    }
  }

  async loadQueue(songIds: string[], index?: number, source?: string): Promise<QueueResponse> {
    try {
      return await playbackService.load(this.userId, { items: songIds, index, source });
    } catch (error) {
      console.warn('BackendSyncManager: Failed to load queue', error);
      throw error;
    }
  }

  async setCurrent(index?: number, positionMs?: number, opts?: { suppressSessionAlert?: boolean }): Promise<QueueResponse> {
    try {
      return await playbackService.setCurrent(this.userId, { index, position_ms: positionMs }, opts);
    } catch (error) {
      console.warn('BackendSyncManager: Failed to set current', error);
      throw error;
    }
  }

  async next(behavior?: string): Promise<{ item_id: string; playback?: string | null; source?: string | null; current_index?: number }> {
    try {
      return await playbackService.next(this.userId, behavior);
    } catch (error) {
      console.warn('BackendSyncManager: Failed to advance to next', error);
      throw error;
    }
  }

  async prev(): Promise<{ item_id: string; playback?: string | null; source?: string | null; current_index?: number }> {
    try {
      return await playbackService.prev(this.userId);
    } catch (error) {
      console.warn('BackendSyncManager: Failed to go to previous', error);
      throw error;
    }
  }

  /**
   * Reorder queue from currentIndex+1 onwards without interrupting playback
   * Uses new reorder endpoint for instant atomic operation
   */
  async reorderQueueFromCurrent(newOrderFromCurrent: string[], currentIndex: number): Promise<void> {
    try {
      console.log('BackendSyncManager: Reordering queue from index', currentIndex + 1, '(instant reorder)');
      console.log('BackendSyncManager: New order:', newOrderFromCurrent);

      // Use the new reorder endpoint for instant atomic operation
      await playbackService.reorder(this.userId, { items: newOrderFromCurrent });

      console.log('BackendSyncManager: Queue reordered successfully (instant)');
    } catch (error) {
      console.warn('BackendSyncManager: Failed to reorder queue', error);
      throw error;
    }
  }

  /**
   * Clear queue from currentIndex+1 onwards without interrupting playback
   * Uses new clear endpoint for instant operation
   */
  async clearQueueFromCurrent(currentIndex: number): Promise<void> {
    try {
      console.log('BackendSyncManager: Clearing queue from index', currentIndex + 1, '(instant clear)');

      // Use the new clear endpoint for instant operation
      await playbackService.clear(this.userId);

      console.log('BackendSyncManager: Queue cleared successfully (instant)');
    } catch (error) {
      console.warn('BackendSyncManager: Failed to clear queue', error);
      throw error;
    }
  }

  // Position management through setCurrent (no separate updatePosition method exists)
  async updatePosition(positionMs: number): Promise<QueueResponse> {
    try {
      return await this.setCurrent(undefined, positionMs, { suppressSessionAlert: true });
    } catch (error) {
      console.warn('BackendSyncManager: Failed to update position', error);
      throw error;
    }
  }

  // Utility methods for managing backend state
  async ensureBackendSync(expectedIndex: number | null, maxRetries: number = 3): Promise<void> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const { currentIndex } = await this.syncQueue();

        if (currentIndex === expectedIndex) {
          return; // Successfully synced
        }

        // If not synced and we have retries left, wait a bit
        if (attempt < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, 200 * (attempt + 1)));
        }
      } catch (error) {
        if (attempt === maxRetries - 1) {
          throw error;
        }
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }

    throw new Error(`Failed to sync backend after ${maxRetries} attempts`);
  }

  // Periodic sync utilities
  startPeriodicPositionSync(getCurrentPositionMs: () => number | null, intervalMs: number = 5000): () => void {
    const intervalId = setInterval(async () => {
      const position = getCurrentPositionMs();
      if (position !== null && position > 0) {
        try {
          await this.updatePosition(position);
        } catch (error) {
          // If unauthorized, stop periodic sync to avoid spamming and allow login flow
          const msg = (error as any)?.message || String(error);
          if (msg.toLowerCase().includes('expirada') || msg.toLowerCase().includes('unauthorized')) {
            console.debug('BackendSyncManager: Stopping position sync due to unauthorized');
            clearInterval(intervalId);
            return;
          }
          // Position sync failures are not critical
          console.debug('BackendSyncManager: Position sync failed', error);
        }
      }
    }, intervalMs);

    return () => clearInterval(intervalId);
  }
}