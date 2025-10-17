import { Audio } from 'expo-av';

export type StatusCallback = (status: any) => void;

/**
 * AudioManager - Handles low-level audio operations using Expo AV
 * Responsible for creating, loading, playing, pausing and unloading audio sounds
 */
export class AudioManager {
  private sound: Audio.Sound | null = null;
  private playbackUrl: string | null = null;
  private statusCallbacks: StatusCallback[] = [];
  private lastStatus: any = null;
  private loadCounter: number = 0;
  private isTransitioning: boolean = false;

  // Event handlers
  private onDidJustFinish?: () => void;

  constructor() {
    // Initialize audio mode for playback
    this.initializeAudioMode();
  }

  private async initializeAudioMode() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
      });
    } catch (e) {
      console.warn('AudioManager: Failed to set audio mode', e);
    }
  }

  // Status and callbacks management
  addStatusListener(callback: StatusCallback): () => void {
    this.statusCallbacks.push(callback);
    return () => {
      const index = this.statusCallbacks.indexOf(callback);
      if (index > -1) {
        this.statusCallbacks.splice(index, 1);
      }
    };
  }

  getLastStatus(): any {
    return this.lastStatus;
  }

  async getStatusAsync(): Promise<any> {
    if (!this.sound) return null;
    try {
      return await this.sound.getStatusAsync();
    } catch (e) {
      console.warn('AudioManager: getStatusAsync failed', e);
      return null;
    }
  }

  // Core audio operations
  async createSound(url: string, shouldPlay: boolean = false, forceReload: boolean = false): Promise<Audio.Sound> {
    // Increment load counter to handle race conditions
    const myLoadId = ++this.loadCounter;
    this.isTransitioning = true;

    // Check if we should reuse existing sound
    if (!forceReload && this.sound && this.playbackUrl === url) {
      this.isTransitioning = false;
      return this.sound;
    }

    // Unload existing sound if any
    await this.unloadCurrent();

    if (!url) {
      this.isTransitioning = false;
      throw new Error('AudioManager: URL required');
    }

    const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay });

    // Check if another load started after us
    if (myLoadId !== this.loadCounter) {
      try {
        await sound.stopAsync();
        await sound.unloadAsync();
      } catch (e) {
        console.warn('AudioManager: discarding obsolete sound failed', e);
      }
      this.isTransitioning = false;
      throw new Error('Obsolete load operation');
    }

    this.sound = sound;
    this.playbackUrl = url;

    // Set up status update handler
    this.sound.setOnPlaybackStatusUpdate((status) => {
      try {
        this.lastStatus = status;
        
        // Dispatch to all callbacks
        this.statusCallbacks.forEach((cb) => {
          try {
            cb(status);
          } catch (e) {
            console.warn('AudioManager: status listener error', e);
          }
        });

        // Handle didJustFinish event
        if (status && (status as any).didJustFinish && this.onDidJustFinish) {
          try {
            this.onDidJustFinish();
          } catch (e) {
            console.warn('AudioManager: didJustFinish handler error', e);
          }
        }
      } catch (e) {
        console.warn('AudioManager: status dispatch error', e);
      }
    });

    this.isTransitioning = false;
    return this.sound;
  }

  async play(): Promise<void> {
    if (!this.sound) {
      throw new Error('AudioManager: No sound loaded');
    }
    try {
      await this.sound.playAsync();
    } catch (e) {
      console.warn('AudioManager: play failed', e);
      throw e;
    }
  }

  async pause(): Promise<void> {
    if (!this.sound) {
      throw new Error('AudioManager: No sound loaded');
    }
    try {
      await this.sound.pauseAsync();
    } catch (e) {
      console.warn('AudioManager: pause failed', e);
      throw e;
    }
  }

  async setPosition(positionMillis: number): Promise<void> {
    if (!this.sound) {
      throw new Error('AudioManager: No sound loaded');
    }
    try {
      await this.sound.setPositionAsync(positionMillis);
    } catch (e) {
      console.warn('AudioManager: setPosition failed', e);
      throw e;
    }
  }

  async unloadCurrent(): Promise<void> {
    if (this.sound) {
      try {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
      } catch (e) {
        console.warn('AudioManager: unload failed', e);
      } finally {
        this.sound = null;
        this.playbackUrl = null;
      }
    }
  }

  // Getters
  hasSound(): boolean {
    return !this.isTransitioning && !!this.sound;
  }

  getCurrentUrl(): string | null {
    return this.playbackUrl;
  }

  getSound(): Audio.Sound | null {
    return this.sound;
  }

  // Event handlers setup
  setDidJustFinishHandler(handler: () => void): void {
    this.onDidJustFinish = handler;
  }
}