import { useEffect, useState } from 'react';
import playerStore from './playerStore';

export function useHasTrack() {
  const [has, setHas] = useState<boolean>(!!(playerStore.playbackUrl || playerStore.currentSongId));

  useEffect(() => {
    const remover = playerStore.addHasTrackListener((v) => setHas(v));
    return () => {
      try { remover(); } catch (e) {}
    };
  }, []);

  return has;
}
