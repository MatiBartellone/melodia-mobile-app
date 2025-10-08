import { Audio } from 'expo-av';

type StatusCallback = (status: any) => void;

class PlayerStore {
  sound: Audio.Sound | null = null;
  playbackUrl: string | null = null;
  currentSongId: string | null = null;
  statusCb: StatusCallback | null = null;
  // optional metadata for the currently loaded track
  title: string | null = null;
  artist: string | null = null;
  coverUrl: string | null = null;

  /**
   * createOrLoad supports two signatures for backward compatibility:
   *  - createOrLoad(url)
   *  - createOrLoad(songId, url)
   * If songId is provided, we prefer idempotency by songId so signed-url rotations
   * don't force reloads for the same song.
   */
  async createOrLoad(arg1: string, arg2?: string) {
    let songId: string | null = null;
    let url: string | null = null;
    if (typeof arg2 === 'undefined') {
      url = arg1;
    } else {
      songId = arg1;
      url = arg2;
    }

    console.log('playerStore.createOrLoad called', { songId, url, currentSongId: this.currentSongId });

    if (this.sound) {
      // if we have a loaded sound and the songId matches, reuse it
      if (songId && this.currentSongId === songId) {
        console.log('playerStore: reusing existing sound by songId', songId);
        return this.sound;
      }
      // fallback: if no songId provided, compare by url
      if (!songId && url && this.playbackUrl === url) {
        console.log('playerStore: reusing existing sound by url');
        return this.sound;
      }
      // otherwise unload existing sound first
      try {
        console.log('playerStore: unloading previous sound');
        await this.sound.unloadAsync();
      } catch (e) {
        console.warn('playerStore: unload failed', e);
      }
      this.sound = null;
      this.playbackUrl = null;
      this.currentSongId = null;
    }

    if (!url) throw new Error('playerStore.createOrLoad: url required');

    const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: false });
    this.sound = sound;
    this.playbackUrl = url;
    this.currentSongId = songId ?? null;
    if (this.statusCb) {
      this.sound.setOnPlaybackStatusUpdate(this.statusCb);
    }
    console.log('playerStore: loaded sound', { songId: this.currentSongId });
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
    try {
      console.log('playerStore: unloading sound for', this.currentSongId);
      await this.sound.unloadAsync();
    } catch (e) { console.warn('playerStore.unload', e); }
    this.sound = null;
    this.playbackUrl = null;
    this.currentSongId = null;
  }
}

const playerStore = new PlayerStore();
export default playerStore;
