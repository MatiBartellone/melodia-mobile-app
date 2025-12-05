import { COLORS } from '@/constants/colors';
import { useUser } from '@/context/user-context';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import useHistory from '@/hooks/useHistory';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HistoryFilters, HistoryItem } from '@/services/playbackService';
import { Song } from '@/types/song';
import DateGroupHistory from '@/components/history/dateGroupHistory';
import { HistorySongDetail } from '@/components/history/historySongDetail';
import ConfirmationModal from '@/components/history/historyConfirmation';
import { DeleteHistoryIcon } from '@/utils/icons';
import { SearchViewHistory } from '@/components/history/searchViewHistory';
import AppText from '@/components/AppText';
import { ArrowLeft } from 'lucide-react-native';

export default function HistoryScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState<HistoryItem | null>(null);
  const [showSongDetail, setShowSongDetail] = React.useState(false);
  const [selectedSong, setSelectedSong] = React.useState<Song | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = React.useState(false);
  // Filtros que coinciden con el backend: search | title | artist | collection | listened_from | skip
  const [searchFilters, setSearchFilters] = React.useState<HistoryFilters>({});
  const [lastSearchType, setLastSearchType] = React.useState<'initial' | 'search'>('initial');

  const {
    songs,
    isLoading,
    error,
    loadInitialHistory,
    loadHistory,
    loadMore,
    pressReproduceSongHistory,
    deleteHistory,
    resetHistoryState,
    hasMore,
  } = useHistory();

  useFocusEffect(
    React.useCallback(() => {
      setLastSearchType('initial');
      loadInitialHistory();
      return () => {
        resetHistoryState();
      };
    }, [loadInitialHistory, resetHistoryState])
  );

  const handleConfirmSong = () => {
    if (selectedItem) {
      pressReproduceSongHistory(selectedItem, selectedItem.listened_for_ms);
      setModalVisible(false);
      setSelectedItem(null);
    }
  };

  const handleCancel = () => {
    if (!selectedItem) return;
    pressReproduceSongHistory(selectedItem, 0);
    setModalVisible(false);
    setSelectedItem(null);
  };

  const pressSong = (item: HistoryItem) => {
    if (item.listened_for_ms >= item.song.duration_ms - 2000) {
      pressReproduceSongHistory(item, 0);
      setSelectedItem(null);
      return;
    }
    setSelectedItem(item);
    setModalVisible(true);
  };

  const handleSongHistoryOptionsPress = (item: HistoryItem) => {
    const song = item.song as unknown as Song;
    song.artists = item.song.artists_ids;
    setSelectedSong(song);
    setShowSongDetail(true);
  };

  const handleSongHistoryOptionsClose = () => {
    setShowSongDetail(false);
    setSelectedSong(null);
  };

  const handleDeleteHistoryClick = () => {
    setShowDeleteConfirmation(true);
  };

  const handleConfirmDeleteHistory = () => {
    deleteHistory();
    setLastSearchType('initial');
    setSearchFilters({});
    setShowDeleteConfirmation(false);
    setTimeout(() => {
      loadInitialHistory();
    }, 100);
  };

  const handleCancelDeleteHistory = () => {
    setShowDeleteConfirmation(false);
  };

  const [isFetchingMore, setIsFetchingMore] = React.useState(false);
  const flatListRef = React.useRef<FlatList<any>>(null);
  const [lastOffsetY, setLastOffsetY] = React.useState(0);

  const handleEndReached = async (info: { distanceFromEnd: number }) => {
    if (isLoading || isFetchingMore || !hasMore) return;
    if (lastOffsetY <= 0) return;
    setIsFetchingMore(true);
    await loadMore(searchFilters);
    setIsFetchingMore(false);
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setLastOffsetY(offsetY);
  };

  const renderContent = () => {
    if (error) {
      return <Text style={styles.errorText}>Error: {error.message}</Text>;
    }
    if (isLoading && songs.length === 0) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      );
    }
    if (!isLoading && songs.length === 0) {
      if (lastSearchType === 'search') {
        return <Text style={styles.emptyText}>No se encontró coincidencia.</Text>;
      }
      return <Text style={styles.emptyText}>Tu historial de reproducción está vacío.</Text>;
    }
    return (
      <FlatList
        ref={flatListRef}
        data={[{ key: 'grouped', items: songs }]}
        renderItem={({ item }) => (
          <DateGroupHistory
            items={item.items}
            onSongHistoryPress={pressSong}
            onSongHistoryOptionsPress={handleSongHistoryOptionsPress}
          />
        )}
        keyExtractor={() => 'history-grouped'}
        contentContainerStyle={[
          styles.listContainer,
          {
            paddingBottom:
              insets.bottom +
              48 /* TAB_BAR_HEIGHT */ +
              8 /* PLAYER_BAR_OFFSET */ +
              56 /* PLAYER_BAR_HEIGHT */ +
              24 /* EXTRA_SPACE */,
          },
        ]}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        ListFooterComponent={isFetchingMore ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top, height: 56 + insets.top }]}>        
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <AppText weight="bold" style={styles.headerTitle}>Historial</AppText>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleDeleteHistoryClick}
          >
            <DeleteHistoryIcon size={24} />
          </TouchableOpacity>
        </View>
      </View>
      
      <SearchViewHistory onSearch={(filters: Record<string, string>) => {
        setLastSearchType('search');
        // Guardar filtros válidos y ejecutar búsqueda
        setSearchFilters(filters as HistoryFilters);
        loadHistory(filters as HistoryFilters);
      }} />

      {renderContent()}
      
      {selectedItem && (
        <ConfirmationModal
          visible={modalVisible}
          coverUrl={selectedItem.song.cover_url}
          songTitle={selectedItem.song.title}
          artistName={Array.isArray(selectedItem.song.artists_names) ? selectedItem.song.artists_names[0] : (selectedItem.song.artists_names || '')}
          onConfirm={handleConfirmSong}
          onCancel={handleCancel}
          onRequestClose={() => {
            setModalVisible(false);
            setSelectedItem(null);
          }}
          confirmText="Reanudar"
          cancelText="Empezar"
        />
      )}
      <ConfirmationModal
        visible={showDeleteConfirmation}
        coverUrl=""
        songTitle="¿Borrar historial?"
        artistName="Esta acción no se puede deshacer"
        onConfirm={handleConfirmDeleteHistory}
        onCancel={handleCancelDeleteHistory}
        onRequestClose={handleCancelDeleteHistory}
        confirmText="Confirmar"
        cancelText="Cancelar"
      />
      <HistorySongDetail
        showOptions={showSongDetail}
        selectedSong={selectedSong}
        handleSongHistoryOptionsClose={handleSongHistoryOptionsClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  backButton: { marginRight: 12, padding: 4 },
  headerTitle: { fontSize: 20, color: "#fff", flex: 0 },
  headerActions: { marginLeft: "auto", flexDirection: "row", alignItems: "center" },
  menuButton: { paddingHorizontal: 8, paddingVertical: 4 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  errorText: {
    color: COLORS.error,
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  songItem: {
    backgroundColor: '#282828',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
  },
  songTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  songArtist: {
    color: '#B3B3B3',
    fontSize: 14,
    marginTop: 4,
  },
  playedAt: {
    color: '#888',
    fontSize: 12,
    marginTop: 8,
  },
});
