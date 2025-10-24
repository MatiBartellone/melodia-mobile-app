import { COLORS } from '@/constants/colors';
import { useUser } from '@/context/user-context';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import Header from "@/components/tabs/Header";

import useHistory from '@/hooks/useHistory'; // Hook de lógica
import { useEffect } from 'react'; // Para llamar al cargar
import { HistoryItem } from '@/services/playbackService'; // El tipo de dato
import { useFocusEffect } from 'expo-router';
import React from 'react';
import HistorySongItem from '@/components/history/historySong';
import SearchBar from '@/components/SearchBar';
import SearchTabs from '../search/SearchTabs';
import { SearchType } from '@/features/search';
import ConfirmationModal from '@/components/history/historyConfirmation';
import { Delete } from 'lucide-react-native';
import { DeleteHistoryIcon, DeleteIcon } from '@/utils/icons';

export default function HistoryScreen() {
  const { user } = useUser();
  const [modalVisible, setModalVisible] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState<HistoryItem | null>(null);

  const { songs, isLoading, error, loadInitialHistory, pressReproduceSongHistory, pressSongHistory, deleteHistory } = useHistory();

  useFocusEffect(
    React.useCallback(() => {
      loadInitialHistory();

    }, [loadInitialHistory]) 
  );

  const handleConfirmSong = () => {
    if (selectedItem) {
      console.log("Duracion del item seleccionado:", selectedItem.listened_for_ms);
      pressReproduceSongHistory(selectedItem.listened_for_ms);
      setModalVisible(false);
      setSelectedItem(null);  
    }
  };

  const handleCancel = () => {
    pressReproduceSongHistory(0);
    setModalVisible(false); 
    setSelectedItem(null);  
  };


  const pressSong = (item: HistoryItem) => {

    
    if (item.listened_for_ms >= item.song.duration_ms - 2000) {
      console.debug("La canción ya fue reproducida completamente, reproduciendo desde el inicio:", item.song.title);
      pressSongHistory(item);
      pressReproduceSongHistory(0);
      setSelectedItem(null);
      return;
    }
    pressSongHistory(item);
    console.log("Item seleccionado para reproducción:", item.song.title);
    setSelectedItem(item);
    setModalVisible(true);
  }

  const renderHistoryItem = ({ item }: { item: HistoryItem }) => (
    <View >
      <HistorySongItem
        item={item}
        onSongHistoryPress={() => pressSong(item)}
        onSongHistoryOptionsPress={() => console.log('Opciones para', item.song.title)}
      />
    </View>
  );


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
      return (
        <Text style={styles.emptyText}>
          Tu historial de reproducción está vacío.
        </Text>
      );
    }

    return (
      <FlatList
        data={songs}
        renderItem={renderHistoryItem}
        keyExtractor={(item) => item.played_at}
        contentContainerStyle={styles.listContainer}

      />
    );
  };

  return (
    <View style={styles.container}>
      <Header username={user.username} photo={user.profilePhoto} 
      secondRightCorner={
        <TouchableOpacity onPress={() => {
          deleteHistory()
          loadInitialHistory()
          }}>
          <DeleteHistoryIcon size={24} />
        </TouchableOpacity>
      }/>
      {/*<SearchBar placeholder="Buscar en el historial..." onChangeText={(text) => console.log('Buscar:', text)} />*/}
      {/* <SearchTabs active={'all'} onChange={(type) => console.log('Cambiar a:', type)} /> */}
      {renderContent()}
      {selectedItem && (
        <ConfirmationModal
          visible={modalVisible}
          title="Continuar reproducción"
          message={`¿Deseas reanudar la canción "${selectedItem.song.title}"?`}
          onConfirm={handleConfirmSong} 
          onCancel={handleCancel}       
          confirmText="Si"
          cancelText="No"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF', // Asumo color blanco
    marginHorizontal: 16,
    marginBottom: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100, // Para que no quede tapado por el header
  },
  errorText: {
    color: COLORS.error, // Asumo que tienes un color de error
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
    paddingBottom: 32, // Espacio al final de la lista
  },
  songItem: {
    backgroundColor: '#282828', // Un color de item oscuro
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
    color: '#B3B3B3', // Gris claro
    fontSize: 14,
    marginTop: 4,
  },
  playedAt: {
    color: '#888',
    fontSize: 12,
    marginTop: 8,
  },
});