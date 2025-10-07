import { Audio } from 'expo-av';

type StatusCallback = (status: any) => void;

class PlayerStore {
  sound: Audio.Sound | null = null;
  playbackUrl: string | null = null;
  statusCb: StatusCallback | null = null;
  // optional metadata for the currently loaded track
  title: string | null = null;
  artist: string | null = null;
  coverUrl: string | null = null;

  async createOrLoad(url: string) {
    if (this.sound && this.playbackUrl === url) {
      return this.sound;
    }
    if (this.sound) {
      try {
        await this.sound.unloadAsync();
      } catch {}
      this.sound = null;
    }
    const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: false });
    this.sound = sound;
    this.playbackUrl = url;
    if (this.statusCb) {
      this.sound.setOnPlaybackStatusUpdate(this.statusCb);
    }
    // reset metadata when loading a new URL; callers may set it after fetching
    this.title = this.title ?? null;
    this.artist = this.artist ?? null;
    this.coverUrl = this.coverUrl ?? null;
    return this.sound;
  }

  setMetadata({ title, artist, coverUrl }: { title?: string | null; artist?: string | null; coverUrl?: string | null }) {
    if (typeof title !== 'undefined') this.title = title ?? null;
    if (typeof artist !== 'undefined') this.artist = artist ?? null;
    if (typeof coverUrl !== 'undefined') this.coverUrl = coverUrl ?? null;
  }

  setStatusCallback(cb: StatusCallback | null) {
    this.statusCb = cb;
    if (this.sound) {
      this.sound.setOnPlaybackStatusUpdate(cb);
    }
  }

  async play() {
    if (!this.sound) return;
    try { await this.sound.playAsync(); } catch (e) { console.warn('playerStore.play error', e); }
  }
  async pause() {
    if (!this.sound) return;
    try { await this.sound.pauseAsync(); } catch (e) { console.warn('playerStore.pause error', e); }
  }
  async setPositionAsync(ms: number) {
    if (!this.sound) return;
    try { await this.sound.setPositionAsync(ms); } catch (e) { console.warn('playerStore.setPositionAsync', e); }
  }
  async getStatusAsync() {
    if (!this.sound) return null;
    try { return await this.sound.getStatusAsync(); } catch (e) { console.warn('playerStore.getStatusAsync', e); return null; }
  }
  async unload() {
    if (!this.sound) return;
    try { await this.sound.unloadAsync(); } catch (e) { console.warn('playerStore.unload', e); }
    this.sound = null;
    this.playbackUrl = null;
  }
}

const playerStore = new PlayerStore();
export default playerStore;
