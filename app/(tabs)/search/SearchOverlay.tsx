import React from 'react';
import { View, Modal, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import playerStore from '@/components/player/playerStore';
import PlayerBar from '@/components/player/PlayerBar';
import { useHasTrack } from '@/components/player/playerStoreHook';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useSearch, ResultsList, TopResultCard, SearchBar } from '@/features/search';
import SearchTabs from './SearchTabs';
import { COLORS } from '@/constants/colors';
import { router } from 'expo-router';

export default function SearchOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { query, setQuery, activeType, setActiveType, loading, error, results, topResult } = useSearch();

  const handleResultPress = async (item: any) => {
    switch (item.type) {
      case 'profile':
      case 'artist':
        console.debug(`Clicked on ${item.type} with ID ${item.id}`);
        router.push(`/(tabs-alt)/${item.id}`);
        break;
      case 'song':
        console.debug(`Playing song: ${item.title}`);
        try {
          await playerStore.playSongById(item.id);
        } catch (err) {
          console.warn('playerStore.playSongById failed', err);
        }
        break;
      case 'playlist':
        console.debug(`Opening playlist: ${item.title}`);
        break;
      default:
        console.debug('Unhandled search item type', item.type);
    }
  };

  const rest = React.useMemo(
    () => (topResult ? (results || []).filter((r: any) => r.id !== topResult.id) : (results || [])),
    [results, topResult]
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}> 
        <StatusBar style="light" translucent backgroundColor="#353535" />
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} onChangeText={setQuery} autoFocus />
          </View>
          <TouchableOpacity onPress={() => { setQuery(''); onClose(); }} style={{ marginHorizontal: 10, justifyContent: 'center' }}>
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
              {topResult ? (
                <TopResultCard item={topResult} onPress={handleResultPress} />
              ) : null}
              <ResultsList
                items={rest}
                onPress={handleResultPress}
                onAdd={async (item) => {
                  try {
                    await playerStore.enqueueSong(item.id);
                    console.log('Enqueued', item.id);
                  } catch (e) {
                    console.warn('enqueue failed', e);
                  }
                }}
              />
            </ScrollView>
          )}
        </View>
        {/* Ensure player controls are visible while the modal is open (only if a track exists) */}
        {useHasTrack() ? <PlayerBar /> : null}
      </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  header: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  headerRow: { paddingHorizontal: 12, paddingTop: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  content: { flex: 1 },
});
