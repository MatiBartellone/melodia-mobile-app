import { orchestratorService } from "@/services/orchestratorService";
import { recommendationsService } from "@/services/recommendationsService";
import { PlayerManager, PlayerState } from "../core/PlayerManager";
import { User } from "@/types/user";

let METRICS_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics" ||
  "http://localhost:8007";
let DESIRED_PROGRESS_PERCENTAGE = 80;

interface TrackingState {
  currentSongId: string | null;
  hasReachedPercent: boolean;
  lastPosition: number;
}

export class PlaybackProgressTracker {
  private playerManager: PlayerManager;
  private user: User;
  private trackingState: TrackingState = {
    currentSongId: null,
    hasReachedPercent: false,
    lastPosition: 0,
  };
  private removeListener: (() => void) | null = null;

  constructor(playerManager: PlayerManager, user: User) {
    this.playerManager = playerManager;
    this.user = user;
    this.startTracking();
  }

  private startTracking(): void {
    this.removeListener = this.playerManager.addStateChangeListener(
      this.handleStateChange.bind(this)
    );
  }

  private handleStateChange(state: PlayerState): void {
    const { currentSongId, positionMs, durationMs, isPlaying } = state;

    // Reset tracking when song changes
    if (currentSongId !== this.trackingState.currentSongId) {
      this.trackingState = {
        currentSongId,
        hasReachedPercent: false,
        lastPosition: 0,
      };
      return;
    }

    // Only track progress when playing
    if (!isPlaying || !currentSongId || durationMs === 0) {
      return;
    }

    const progressPercent = (positionMs / durationMs) * 100;

    // Check if we've reached the desired percentage and haven't already tracked it
    if (progressPercent >= DESIRED_PROGRESS_PERCENTAGE && !this.trackingState.hasReachedPercent) {
      console.log(`🎯 ${DESIRED_PROGRESS_PERCENTAGE}% reached! Tracking event for song: ${currentSongId}`);
      this.trackingState.hasReachedPercent = true;
      this.trackSongCompletionEvent(currentSongId);
    }

    this.trackingState.lastPosition = positionMs;
  }

  private async trackSongCompletionEvent(songId: string): Promise<void> {
    try {
      console.log(`Tracking ${DESIRED_PROGRESS_PERCENTAGE}% completion for song ${songId}`);

      const taskPayload = {
        endpoint: `${METRICS_URL}/play-song`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        payload: {
          user_id: this.user.id,
          song_id: songId,
          region: this.user.country || "AR",
        },
        max_attempts: 3,
        timeout: 10,
      };

      await orchestratorService.enqueueTask(taskPayload);
      console.log(`${DESIRED_PROGRESS_PERCENTAGE}% completion event tracked for song: ${songId}`);
      // Trigger incremental recommendations refresh (non-blocking)
      try {
        recommendationsService.refreshFromActivity({
          user_id: this.user.id,
          event_type: "play",
          item_id: songId,
        }).catch((e) => console.warn("refreshFromActivity failed:", e));
      } catch (e) {
        console.warn("refreshFromActivity error:", e);
      }
    } catch (error) {
      console.error(`Failed to track ${DESIRED_PROGRESS_PERCENTAGE}% completion event:`, error);
    }
  }

  public stopTracking(): void {
    if (this.removeListener) {
      this.removeListener();
      this.removeListener = null;
    }
  }

  public updateUser(user: User): void {
    this.user = user;
  }

  public destroy(): void {
    this.stopTracking();
  }
}
