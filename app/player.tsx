import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import playerStore from '@/components/player/playerStore';
import { Feather } from '@expo/vector-icons';

export default function PlayerScreen() {
  const router = useRouter();
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const [artist, setArtist] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    playerStore.setStatusCallback((status: any) => {
      if (!mounted) return;
      setPosition(status.positionMillis ?? 0);
      setDuration(status.durationMillis ?? 1);
      setIsPlaying(status.isPlaying ?? false);
    });
    // read metadata from store
    setTitle(playerStore.title);
    setArtist(playerStore.artist);
    setCoverUrl(playerStore.coverUrl);
    // if missing, try to fetch (optional) - omitted here, caller can implement
    return () => { mounted = false; playerStore.setStatusCallback(null); };
  }, []);

  const togglePlay = async () => {
    const st = await playerStore.getStatusAsync();
    if (!st) return;
    const isPlaying = (st as any).isPlaying;
    if (isPlaying) await playerStore.pause(); else await playerStore.play();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.close} onPress={() => router.back()}>
        <Text style={{ color: '#fff' }}>Cerrar</Text>
      </TouchableOpacity>
      <View style={styles.content}>
  <Image source={coverUrl ? { uri: coverUrl } : require('@/assets/images/melodia-logo-white.png')} style={styles.cover} />
  <Text style={styles.title}>{title ?? 'Título'}</Text>
  <Text style={styles.artist}>{artist ?? 'Artista'}</Text>
        <View style={{ marginTop: 24 }}>
          <TouchableOpacity onPress={togglePlay} style={styles.playCircle}><Feather name={isPlaying ? 'pause' : 'play'} size={28} color="#fff" /></TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  close: { padding: 16, alignItems: 'flex-end' },
  content: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  cover: { width: 320, height: 320, borderRadius: 8 },
  title: { color: '#fff', fontSize: 22, marginTop: 16, fontWeight: '600' },
  artist: { color: '#bdbdbd', fontSize: 16 },
  playCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#1DB954', alignItems: 'center', justifyContent: 'center', marginTop: 24 }
});
