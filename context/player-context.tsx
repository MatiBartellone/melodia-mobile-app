import React, { createContext, useContext, useEffect } from 'react';
import { Audio } from 'expo-av';
import playerStore from '@/components/player/playerStore';

const PlayerContext = createContext({
  store: playerStore,
});

export const PlayerProvider = ({ children } : { children: React.ReactNode }) => {
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // ensure audio continues while navigating and when app goes to background
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          playThroughEarpieceAndroid: false,
        });
        console.log('PlayerProvider: audio mode configured for background playback');
      } catch (e) {
        console.warn('PlayerProvider: setAudioModeAsync failed', e);
      }
    })();

    return () => { mounted = false; };
  }, []);

  return (
    <PlayerContext.Provider value={{ store: playerStore }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => useContext(PlayerContext);

export default PlayerContext;
