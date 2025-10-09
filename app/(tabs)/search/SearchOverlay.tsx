import React from 'react';
import { View, Modal, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import SearchBar from '@/components/SearchBar';
import catalogService from '@/services/catalogService';
import playerStore from '@/components/player/playerStore';
import PlayerBar from '@/components/player/PlayerBar';
import { useHasTrack } from '@/components/player/playerStoreHook';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useSearch, ResultsList, TopResultCard, SearchBar } from '@/features/search';
import SearchTabs from './SearchTabs';
import { COLORS } from '@/constants/colors';

export default function SearchOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { query, setQuery, activeType, setActiveType, loading, error, results, topResult } = useSearch(3000);

  const handleResultPress = async (item: any) => {
    const lowerType = (item.type || '').toLowerCase();

    if (lowerType.includes('perfil') || lowerType.includes('artista')) {
      console.debug(`Clicked on ${item.type} with ID ${item.id}`);
      // router.push(`lunaaaaaaaa/${item.id}`);
      return;
    }

    if (lowerType.includes('canción') || lowerType.includes('cancion') || lowerType.includes('song')) {
      console.debug(`Playing song: ${item.title}`, item.id);
      try {
        await playerStore.playSongById(item.id);
      } catch (err) {
        console.warn('playerStore.playSongById failed', err);
      }
      return;
    }

    if (lowerType.includes('playlist')) {
      console.debug(`Opening playlist: ${item.title}`);
      return;
    }
  };

  const rest = React.useMemo(
    () => (topResult ? (results || []).filter((r: any) => r.id !== topResult.id) : (results || [])),
    [results, topResult]
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}> 
        <StatusBar style="light" translucent backgroundColor="#353535" />
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} onChangeText={setQuery} autoFocus />
          </View>
          <TouchableOpacity onPress={onClose} style={{ marginHorizontal: 10, justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>Cancelar</Text>
          </TouchableOpacity>
        </View>

        {query?.trim() ? (
            <View style={styles.header}>
                <SearchTabs active={activeType} onChange={setActiveType} />
            </View>
        ) : null}

        <View style={styles.content}>
          {!query ? (
            <View style={{ padding: 16 }}>
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 18 }}>Búsquedas recientes</Text>
            </View>
          ) : (
            <ScrollView 
              style={{ flex: 1 }} 
              contentContainerStyle={{ padding: 16 }}
              showsVerticalScrollIndicator={false}
            >
              {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}
              {/* <ResultsList items={results || []} onPress={handleResultPress} onPressIn={(item) => {
                const lowerType = (item.type || '').toLowerCase();
                if (lowerType.includes('canción') || lowerType.includes('cancion') || lowerType.includes('song')) {
                  // prefetch the audio to reduce startup latency
                  playerStore.prefetchSongById(item.id).catch(e => console.warn('prefetch failed', e));
                }
              }} /> */}
              <ResultsList items={results || []} onPress={handleResultPress} />
            </ScrollView>
          )}
        </View>
        {/* Ensure player controls are visible while the modal is open (only if a track exists) */}
        {useHasTrack() ? <PlayerBar /> : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  header: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  headerRow: { paddingHorizontal: 12, paddingTop: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  content: { flex: 1 },
});
