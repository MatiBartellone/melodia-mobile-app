import React from 'react';
import { View, Modal, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import SearchBar from '@/components/SearchBar';
import catalogService from '@/services/catalogService';
import playerStore from '@/components/player/playerStore';
import PlayerBar from '@/components/player/PlayerBar';
import { useHasTrack } from '@/components/player/playerStoreHook';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSearch, ResultsList } from '@/features/search';
import SearchTabs from './SearchTabs';
import { COLORS } from '@/constants/colors';

export default function SearchOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { query, setQuery, activeType, setActiveType, loading, error, results } = useSearch(3000);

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

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}> 
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} style={{ backgroundColor: '#353535', borderWidth: 0, paddingVertical: -10 }} onChangeText={setQuery} placeholder="Buscar" autoFocus />
          </View>
          <TouchableOpacity onPress={onClose} style={{ paddingHorizontal: 12, justifyContent: 'center' }}>
            <Text style={{ color: COLORS.textPrimary }}>Cancel</Text>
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
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 18 }}>Recent searches</Text>
            </View>
          ) : (
            <ScrollView 
              style={{ flex: 1 }} 
              contentContainerStyle={{ padding: 16 }}
              showsVerticalScrollIndicator={false}
            >
              {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}
              <ResultsList items={results || []} onPress={handleResultPress} onPressIn={(item) => {
                const lowerType = (item.type || '').toLowerCase();
                if (lowerType.includes('canción') || lowerType.includes('cancion') || lowerType.includes('song')) {
                  // prefetch the audio to reduce startup latency
                  playerStore.prefetchSongById(item.id).catch(e => console.warn('prefetch failed', e));
                }
              }} />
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
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  content: { flex: 1 },
});
