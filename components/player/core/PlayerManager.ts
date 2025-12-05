import { AudioManager, StatusCallback } from '../audio/AudioManager';
import { BackendSyncManager } from '../sync/BackendSyncManager';
import catalogService from '../../../services/catalogService';
import playbackService from '@/services/playbackService';

export type RepeatMode = 'none' | 'all' | 'one';

export interface PlayerMetadata {
  title: string | null;
  artist: string | null;
  coverUrl: string | null;
  artistId: string | null;
  artistIds: string[] | null;
  artistNames: string[] | null;
}

export interface PlayerState {
  isPlaying: boolean;
  isLoaded: boolean;
  positionMs: number;
  durationMs: number;
  metadata: PlayerMetadata;
  queueItems: string[];
  currentIndex: number | null;
  currentSongId: string | null;
  repeatMode: RepeatMode;
  currentSource: string | null;
  isSkippingUnavailable: boolean;
}

/**
 * PlayerManager - Core player orchestrator that coordinates audio playback, 
 * queue management, and backend synchronization.
 * 
 * This is the main entry point for all player operations and replaces the
 * monolithic PlayerStore functionality.
 */
export class PlayerManager {
  private audioManager: AudioManager;
  private backendSyncManager: BackendSyncManager | null = null;
  private userId: string | null = null;

  // Internal state
  private state: PlayerState = {
    isPlaying: false,
    isLoaded: false,
    positionMs: 0,
    durationMs: 0,
    metadata: { title: null, artist: null, coverUrl: null, artistId: null, artistIds: null, artistNames: null },
    queueItems: [],
    currentIndex: null,
    currentSongId: null,
    repeatMode: 'none',
    currentSource: null,
    isSkippingUnavailable: false,
  };

  // Position sync
  private positionSyncStopFn: (() => void) | null = null;

  // Event handlers
  private stateChangeListeners: Array<(state: PlayerState) => void> = [];
  private metadataChangeListeners: Array<(metadata: PlayerMetadata) => void> = [];

  constructor() {
    this.audioManager = new AudioManager();
    this.setupAudioHandlers();
  }

  // Setup and initialization
  initializeForUser(userId: string): void {
    this.userId = userId;
    this.backendSyncManager = new BackendSyncManager(userId);

    // Start position synchronization
    this.startPositionSync();
  }

  private setupAudioHandlers(): void {
    // Handle audio status updates
    this.audioManager.addStatusListener(this.handleAudioStatus.bind(this));

    // Handle track completion (advance to next)
    this.audioManager.setDidJustFinishHandler(this.handleTrackCompletion.bind(this));
  }

  private handleAudioStatus(status: any): void {
    if (!status) return;

    const wasPlaying = this.state.isPlaying;
    const wasLoaded = this.state.isLoaded;
    const wasPosition = this.state.positionMs;

    this.state.isPlaying = status.isPlaying || false;
    this.state.isLoaded = status.isLoaded || false;
    this.state.positionMs = status.positionMillis || 0;
    this.state.durationMs = status.durationMillis || 0;

    // Notify if any relevant state changed
    if (wasPlaying !== this.state.isPlaying ||
      wasLoaded !== this.state.isLoaded ||
      Math.abs(wasPosition - this.state.positionMs) > 100) { // Only notify position changes > 100ms to avoid spam
      this.notifyStateChange();
    }
  }

  private async handleTrackCompletion(): Promise<void> {
    console.log('PlayerManager: Track completed, repeat mode:', this.state.repeatMode);

    try {
      if (this.state.repeatMode === 'one') {
        // Repeat current song - just restart playback
        console.log('PlayerManager: Repeating current song');
        await this.setPosition(0);
        await this.play();
        return;
      }

      // For 'none' and 'all' modes, try to advance to next song
      try {
        await this.next();
      } catch (error) {
        // If next() fails (e.g., end of queue), handle based on repeat mode
        if (this.state.repeatMode === 'all' && this.state.queueItems.length > 0) {
          console.log('PlayerManager: End of queue reached, restarting from beginning due to repeat all');
          await this.setCurrent(0);
          await this.play(); // Auto-play after restarting
          return;
        }
        // For 'none' mode or if setCurrent fails, just stop
        console.log('PlayerManager: End of queue reached, stopping playback');
        throw error;
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to handle track completion', error);
    }
  }

  // State management and listeners
  addStateChangeListener(listener: (state: PlayerState) => void): () => void {
    this.stateChangeListeners.push(listener);
    return () => {
      const index = this.stateChangeListeners.indexOf(listener);
      if (index > -1) {
        this.stateChangeListeners.splice(index, 1);
      }
    };
  }

  addMetadataChangeListener(listener: (metadata: PlayerMetadata) => void): () => void {
    this.metadataChangeListeners.push(listener);
    return () => {
      const index = this.metadataChangeListeners.indexOf(listener);
      if (index > -1) {
        this.metadataChangeListeners.splice(index, 1);
      }
    };
  }

  private notifyStateChange(): void {
    this.stateChangeListeners.forEach(listener => {
      try {
        listener({ ...this.state });
      } catch (error) {
        console.warn('PlayerManager: State listener error', error);
      }
    });
  }

  private notifyMetadataChange(): void {
    this.metadataChangeListeners.forEach(listener => {
      try {
        listener({ ...this.state.metadata });
      } catch (error) {
        console.warn('PlayerManager: Metadata listener error', error);
      }
    });
  }

  // Public API - Playback controls
  async play(): Promise<void> {
    if (!this.audioManager.hasSound()) {
      throw new Error('PlayerManager: No audio loaded');
    }

    // Update state immediately for instant UI feedback
    this.state.isPlaying = true;
    this.notifyStateChange();

    try {
      await this.audioManager.play();
    } catch (error) {
      // Revert state if audio manager fails
      this.state.isPlaying = false;
      this.notifyStateChange();
      throw error;
    }
  }

  async pause(): Promise<void> {
    if (!this.audioManager.hasSound()) {
      throw new Error('PlayerManager: No audio loaded');
    }

    // Update state immediately for instant UI feedback
    this.state.isPlaying = false;
    this.notifyStateChange();

    try {
      await this.audioManager.pause();
    } catch (error) {
      // Revert state if audio manager fails
      this.state.isPlaying = true;
      this.notifyStateChange();
      throw error;
    }
  }

  async setPosition(positionMs: number): Promise<void> {
    if (!this.audioManager.hasSound()) {
      throw new Error('PlayerManager: No audio loaded');
    }
    await this.audioManager.setPosition(positionMs);
  }

  // Public API - Repeat mode
  setRepeatMode(mode: RepeatMode): void {
    console.log('PlayerManager: Setting repeat mode to', mode);
    this.state.repeatMode = mode;
    this.notifyStateChange();
  }

  getRepeatMode(): RepeatMode {
    return this.state.repeatMode;
  }

  toggleRepeatMode(): RepeatMode {
    const modes: RepeatMode[] = ['none', 'all', 'one'];
    const currentIndex = modes.indexOf(this.state.repeatMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    const newMode = modes[nextIndex];

    this.setRepeatMode(newMode);
    return newMode;
  }

  // Public API - Queue management
  async loadQueue(songIds: string[], index: number = 0, source?: string): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      console.log('Current songId:', this.state.currentSongId, 'Current positionMs:', this.state.positionMs);
      if (this.state.currentSongId && this.state.positionMs > 0) {
        console.log('Posting in history on loadQueue');
        await playbackService.postSongIntoHistory(
          this.state.currentSongId!,
          this.state.positionMs,
          this.state.currentSource || 'unknown_id',
          this.state.currentSource || 'Desconocido'
        );
      }

      // Provisional source assignment so UI reflects upcoming context immediately
      if (source) {
        this.state.currentSource = source;
      } else {
        this.state.currentSource = null;
      }

      // Siempre descargar audio anterior antes de cambiar la cola para evitar que quede pegado el track previo
      if (this.audioManager.hasSound()) {
        console.log('PlayerManager: Forced unload before queue switch');
        try { await this.unload(); } catch (e) { console.warn('PlayerManager: Failed forced unload', e); }
      }

      // Update backend - load queue
      const response = await this.backendSyncManager.loadQueue(songIds, index, source);

      // Update local state
      this.state.queueItems = response.items || [];
      this.state.currentIndex = response.current_index;
      this.state.currentSongId = this.state.queueItems[this.state.currentIndex] || null;

      this.notifyStateChange();

      // Ensure backend current is explicitly set to the requested index and synced
      try {
        const setResp = await this.backendSyncManager.setCurrent(index, 0, { suppressSessionAlert: true });
        this.state.queueItems = setResp.items || this.state.queueItems;
        this.state.currentIndex = setResp.current_index ?? index;
        this.state.currentSongId = this.state.queueItems[this.state.currentIndex] || null;
        this.notifyStateChange();

        // Wait until backend reports the same current index
        await this.backendSyncManager.ensureBackendSync(this.state.currentIndex);
      } catch (e) {
        console.warn('PlayerManager: setCurrent/ensureBackendSync after loadQueue failed, continuing', e);
      }

      // Load the current track if we have one
      if (this.state.currentSongId) {
        await this.loadCurrentTrackWithRetry();
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to load queue', error);
      throw error;
    }
  }

  /**
   * restoreQueue - Adopt an existing queue snapshot from the backend without mutating it.
   * Used on app cold start after we fetch the persisted queue with sources.
   * Avoids calling /load which would overwrite and drop per-item sources.
   */
  async restoreQueue(songIds: string[], index: number = 0, sources?: string[]): Promise<void> {
    // Do not touch backend; just set local state and fetch playback URL for current song.
    try {
      this.state.queueItems = songIds || [];
      this.state.currentIndex = index;
      this.state.currentSongId = this.state.queueItems[this.state.currentIndex] || null;
      this.state.currentSource = (sources && sources.length > index) ? (sources[index] || null) : null;
      this.notifyStateChange();
      if (this.state.currentSongId) {
        await this.loadCurrentTrack();
      }
    } catch (e) {
      console.warn('PlayerManager: Failed to restore queue', e);
      throw e;
    }
  }

  async addToQueue(songId: string, source?: string): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      const response = await this.backendSyncManager.enqueue([songId], source);

      // Update local state
      this.state.queueItems = response.items || [];
      this.state.currentIndex = response.current_index;

      this.notifyStateChange();
    } catch (error) {
      console.warn('PlayerManager: Failed to add to queue', error);
      throw error;
    }
  }

  async playSongById(songId: string, source?: string): Promise<boolean> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      console.log('PlayerManager: Playing song by ID:', songId);

      // Create a single-song queue and play it
      await this.loadQueue([songId], 0, source);

      // Start playback
      await this.play();

      return true;
    } catch (error) {
      console.warn('PlayerManager: Failed to play song by ID', songId, error);
      return false;
    }
  }

  async removeFromQueue(index: number): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      await this.backendSyncManager.removeFromQueue(index);

      // Re-sync state from backend
      await this.syncFromBackend();
    } catch (error) {
      console.warn('PlayerManager: Failed to remove from queue', error);
      throw error;
    }
  }

  async setCurrent(index: number, positionMs: number = 0): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      if (this.state.currentSongId && this.state.positionMs > 0 && positionMs == 0) {
        console.debug('Posting in history on setCurrent');
        await playbackService.postSongIntoHistory(
          this.state.currentSongId!,
          this.state.positionMs,
          this.state.currentSource || 'unknown_id',
          this.state.currentSource || 'Desconocido'
        );
      }
      const response = await this.backendSyncManager.setCurrent(index, positionMs);

      // Update local state
      this.state.queueItems = response.items || [];
      this.state.currentIndex = response.current_index;
      this.state.currentSongId = this.state.queueItems[this.state.currentIndex] || null;

      // Update current source based on the new index
      const sources = response.sources || [];
      this.state.currentSource = sources.length > this.state.currentIndex ? (sources[this.state.currentIndex] || null) : null;

      this.notifyStateChange();

      // Load the new current track
      if (this.state.currentSongId) {
        await this.loadCurrentTrack();
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to set current', error);
      throw error;
    }
  }

  /**
   * Reorder queue from currentIndex+1 onwards without interrupting playback
   * This method avoids using loadQueue which would restart the audio
   */
  async reorderQueueFromCurrent(newOrderFromCurrent: string[]): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      const currentIndex = this.state.currentIndex || 0;
      console.log('PlayerManager: Reordering queue from current position:', currentIndex);

      await this.backendSyncManager.reorderQueueFromCurrent(newOrderFromCurrent, currentIndex);

      // Re-sync state from backend
      await this.syncFromBackend();

      console.log('PlayerManager: Queue reordered successfully');
    } catch (error) {
      console.warn('PlayerManager: Failed to reorder queue from current', error);
      throw error;
    }
  }

  /**
   * Clear queue from currentIndex+1 onwards without interrupting playback
   * This method avoids using loadQueue which would restart the audio
   */
  async clearQueueFromCurrent(): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      const currentIndex = this.state.currentIndex || 0;
      console.log('PlayerManager: Clearing queue from current position:', currentIndex);

      await this.backendSyncManager.clearQueueFromCurrent(currentIndex);

      // Re-sync state from backend
      await this.syncFromBackend();

      console.log('PlayerManager: Queue cleared successfully');
    } catch (error) {
      console.warn('PlayerManager: Failed to clear queue from current', error);
      throw error;
    }
  }

  async next(): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      if (this.state.currentSongId && this.state.positionMs > 0) {
        console.debug('Posting in history on next');
        await playbackService.postSongIntoHistory(
          this.state.currentSongId!,
          this.state.positionMs,
          this.state.currentSource || 'unknown_id',
          this.state.currentSource || 'Desconocido'
        );
      }

      const response = await this.backendSyncManager.next();

      // Update local state directly from response
      if (response.item_id) {
        this.state.currentSongId = response.item_id;
        if (response.source) {
          this.state.currentSource = response.source;
        }
        if (typeof response.current_index === 'number') {
          this.state.currentIndex = response.current_index;
        } else if (this.state.currentIndex !== null) {
          // Fallback if backend doesn't return index (shouldn't happen with new backend)
          this.state.currentIndex++;
        }

        this.notifyStateChange();

        // Load the new track using the playback URL from response
        if (response.playback) {
          await this.loadTrack(this.state.currentSongId, response.playback, false);
          this.state.isSkippingUnavailable = false;
          console.log('PlayerManager: Auto-playing after next');
          await this.play();
          this.syncFromBackend().catch(e => console.warn('PlayerManager: Background sync failed', e));
        } else {
          // Fallback to loadCurrentTrack if playback url missing (shouldn't happen)
          await this.loadCurrentTrack();
          await this.play();
        }
      } else {
        // End of queue or error
        console.log('PlayerManager: Next returned no item');
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to advance to next', error);
      throw error;
    }
  }

  async prev(): Promise<void> {
    if (!this.backendSyncManager) {
      throw new Error('PlayerManager: Not initialized for user');
    }

    try {
      if (this.state.currentSongId && this.state.positionMs > 0) {
        console.debug('Posting in history on prev');
        await playbackService.postSongIntoHistory(
          this.state.currentSongId!,
          this.state.positionMs,
          this.state.currentSource || 'unknown_id',
          this.state.currentSource || 'Desconocido'
        );
      }

      const response = await this.backendSyncManager.prev();

      // Update local state directly from response
      if (response.item_id) {
        this.state.currentSongId = response.item_id;
        if (response.source) {
          this.state.currentSource = response.source;
        }
        if (typeof response.current_index === 'number') {
          this.state.currentIndex = response.current_index;
        } else if (this.state.currentIndex !== null) {
          this.state.currentIndex = Math.max(0, this.state.currentIndex - 1);
        }

        this.notifyStateChange();

        // Load the new track using the playback URL from response
        if (response.playback) {
          await this.loadTrack(this.state.currentSongId, response.playback, false);
          this.state.isSkippingUnavailable = false;
          console.log('PlayerManager: Auto-playing after prev');
          await this.play();
        } else {
          await this.loadCurrentTrack();
          await this.play();
        }
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to go to previous', error);
      throw error;
    }
  }

  // Public API - Audio loading
  async loadTrack(songId: string, playbackUrl: string, shouldPlay: boolean = false): Promise<void> {
    try {
      await this.audioManager.createSound(playbackUrl, shouldPlay);
      this.state.currentSongId = songId;
      this.notifyStateChange();

      // Fetch and set metadata for the loaded track
      try {
        const metadata = await catalogService.getSongById(songId);

        // Extract artist names and IDs
        const artistNames = metadata.artists_names && metadata.artists_names.length > 0
          ? metadata.artists_names
          : (metadata.artist ? [metadata.artist] : null);

        const artist = artistNames ? artistNames.join(', ') : null;

        // Extract artist IDs - try different possible field names
        let artistIds = null;
        let artistId = null;

        if (metadata.artists_ids && metadata.artists_ids.length > 0) {
          artistIds = metadata.artists_ids;
          artistId = artistIds[0];
        } else if (metadata.artist_id) {
          artistId = metadata.artist_id;
          artistIds = [artistId];
        } else if (metadata.artistId) {
          artistId = metadata.artistId;
          artistIds = [artistId];
        } else if (metadata.artists && metadata.artists.length > 0) {
          artistIds = metadata.artists.map((a: any) => a.id || a).filter(Boolean);
          artistId = artistIds.length > 0 ? artistIds[0] : null;
        }

        this.setMetadata({
          title: metadata.title || null,
          artist: artist,
          coverUrl: metadata.cover_url || null,
          artistId: artistId,
          artistIds: artistIds,
          artistNames: artistNames
        });
      } catch (metadataError) {
        console.warn('PlayerManager: Failed to load metadata for track', songId, metadataError);
        // Continue without metadata rather than failing the entire track load
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to load track', error);
      throw error;
    }
  }

  async unload(): Promise<void> {
    try {
      await this.audioManager.unloadCurrent();
      this.state.currentSongId = null;
      this.state.isLoaded = false;
      this.state.isPlaying = false;
      // Limpiar metadata para evitar que quede mostrándose la del álbum anterior
      this.setMetadata({ title: null, artist: null, coverUrl: null, artistId: null, artistIds: null, artistNames: null });
      this.notifyStateChange();
    } catch (error) {
      console.warn('PlayerManager: Failed to unload', error);
      throw error;
    }
  }

  // Public API - Metadata
  setMetadata(metadata: Partial<PlayerMetadata>): void {
    this.state.metadata = { ...this.state.metadata, ...metadata };
    this.notifyMetadataChange();
  }

  // Public API - Source/Context update
  updateSource(source: string | null): void {
    this.state.currentSource = source;
    this.notifyStateChange();
  }

  // Public API - State access
  getState(): PlayerState {
    return { ...this.state };
  }

  getMetadata(): PlayerMetadata {
    return { ...this.state.metadata };
  }

  async getAudioStatus(): Promise<any> {
    return await this.audioManager.getStatusAsync();
  }

  // Internal helper methods
  private async loadCurrentTrack(): Promise<void> {
    if (!this.state.currentSongId || !this.backendSyncManager) {
      console.warn('PlayerManager: loadCurrentTrack called but missing songId or backendSyncManager');
      return;
    }

    try {
      // Get queue state to restore position
      const { currentPositionMs } = await this.backendSyncManager.syncQueue();

      // Try to get playback URL from backend for the current item (prev/next window around current)
      const window = await this.backendSyncManager.getWindow(0, 1);
      let currentItem = window.items.find(item => item.item_id === this.state.currentSongId);

      console.debug('PlayerManager: loadCurrentTrack window:', window.items.length, 'items, currentSongId:', this.state.currentSongId);

      // Fallback: widen the window around the current item
      if (!currentItem) {
        const fallbackWindow = await this.backendSyncManager.getWindow(2, 2);
        currentItem = fallbackWindow.items.find(item => item.item_id === this.state.currentSongId);
        if (currentItem) {
          console.log('PlayerManager: Found current item in fallback window');
        } else {
          console.warn('PlayerManager: Current item not found in window(s)');
        }
      }

      if (currentItem && currentItem.playback) {
        await this.loadTrack(this.state.currentSongId, currentItem.playback, false);
        // capture source from window if available
        this.state.currentSource = (currentItem as any).source ?? null;

        // Reset skipping state if we successfully loaded
        this.state.isSkippingUnavailable = false;

        // Restore position if available
        if (currentPositionMs > 0) {
          console.log('PlayerManager: Restoring position to', currentPositionMs, 'ms');
          await this.setPosition(currentPositionMs);
        }
        this.notifyStateChange();
      } else {
        console.warn('PlayerManager: No playback URL found for current track', this.state.currentSongId);
        // Song is not available (likely blocked), try to skip to next available song
        await this.handleUnavailableSong();
      }
    } catch (error) {
      console.warn('PlayerManager: Failed to load current track', error);
    }
  }

  // Wrapper con reintentos para mitigar ventana vacía / race conditions
  private async loadCurrentTrackWithRetry(maxRetries: number = 1): Promise<void> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      await this.loadCurrentTrack();

      // If we're already handling an unavailable song, let that process handle it
      if (this.state.isSkippingUnavailable) {
        console.debug('PlayerManager: Skipping retry as unavailable song handling is in progress');
        return;
      }

      // Give a moment for audio to initialize after loadTrack
      await new Promise(r => setTimeout(r, 100));

      // Check if we successfully loaded a track (audio manager has sound)
      if (this.audioManager.hasSound()) {
        console.debug('PlayerManager: Track loaded successfully on attempt', attempt + 1);
        return; // Track loaded successfully
      }

      if (attempt < maxRetries) {
        console.log('PlayerManager: Retry loadCurrentTrack attempt', attempt + 1);
        await new Promise(r => setTimeout(r, 500)); // Wait before retry
      }
    }
    // Si sigue sin cargar, intentar forzar setCurrent nuevamente y un último intento de ventana amplia
    try {
      if (this.backendSyncManager && typeof this.state.currentIndex === 'number') {
        console.log('PlayerManager: Forcing setCurrent after retries');
        const resp = await this.backendSyncManager.setCurrent(this.state.currentIndex, 0);
        this.state.queueItems = resp.items || this.state.queueItems;
        this.state.currentIndex = resp.current_index ?? this.state.currentIndex;
        this.state.currentSongId = this.state.queueItems[this.state.currentIndex] || null;
        const fallbackWindow = await this.backendSyncManager.getWindow(3, 3);
        const item = fallbackWindow.items.find(i => i.item_id === this.state.currentSongId);
        if (item?.playback) {
          await this.loadTrack(this.state.currentSongId!, item.playback, false);
        }
      }
    } catch (e) {
      console.warn('PlayerManager: Forced setCurrent after retries failed', e);
    }
  }

  private async handleUnavailableSong(): Promise<void> {
    console.log('PlayerManager: Handling unavailable song, attempting to skip to next available');

    // Set skipping state to show loading in UI
    this.state.isSkippingUnavailable = true;
    this.notifyStateChange();

    const maxSkips = 10; // Prevent infinite loops
    let skipCount = 0;

    try {
      while (skipCount < maxSkips) {
        // Try to advance to next song
        try {
          await this.next();

          // Give a small delay for the backend to process
          await new Promise(resolve => setTimeout(resolve, 300));

          // If next() succeeded, try to load the new current track
          if (this.state.currentSongId) {
            await this.loadCurrentTrack();

            // Check if it loaded successfully
            if (this.audioManager.hasSound()) {
              console.log('PlayerManager: Successfully skipped to next available song');
              this.state.isSkippingUnavailable = false;
              this.notifyStateChange();
              return;
            }
          }
        } catch (nextError) {
          console.warn('PlayerManager: Failed to skip to next song', nextError);

          // If we're at the end of the queue and repeat is 'all', try to restart from beginning
          if (this.state.repeatMode === 'all' && this.state.queueItems.length > 0) {
            try {
              console.log('PlayerManager: Trying to restart from beginning due to repeat all');
              await this.setCurrent(0);
              return;
            } catch (restartError) {
              console.warn('PlayerManager: Failed to restart queue', restartError);
            }
          }
          break;
        }
        skipCount++;
      }

      // If we exhausted retries
      console.warn('PlayerManager: Failed to find available song after', skipCount, 'skips');
      this.state.isSkippingUnavailable = false;
      this.notifyStateChange();
    } catch (error) {
      console.warn('PlayerManager: Error in handleUnavailableSong', error);
      this.state.isSkippingUnavailable = false;
      this.notifyStateChange();
    }
  }

  async syncFromBackend(): Promise<void> {
    if (!this.backendSyncManager) return;
    try {
      const { queue, currentIndex, sources } = await this.backendSyncManager.syncQueue();
      this.state.queueItems = queue;
      this.state.currentIndex = currentIndex;
      this.state.currentSongId = queue[currentIndex] || null;
      this.state.currentSource = (sources && sources.length > currentIndex) ? (sources[currentIndex] || null) : null;
      this.notifyStateChange();
    } catch (error) {
      console.warn('PlayerManager: Failed to sync from backend', error);
    }
  }

  private startPositionSync(): void {
    if (this.positionSyncStopFn) {
      this.positionSyncStopFn();
    }

    if (this.backendSyncManager) {
      this.positionSyncStopFn = this.backendSyncManager.startPeriodicPositionSync(() => {
        if (this.state.isPlaying) {
          // Return current position from audio manager if playing
          // We can't easily get exact position synchronously from audioManager without tracking it
          // But we can return the last known position + elapsed time?
          // For now, just return null to skip sync if we can't get it, or rely on state.positionMs
          // updated by status updates.
          return this.state.positionMs;
        }
        return null;
      });
    }
  }
}