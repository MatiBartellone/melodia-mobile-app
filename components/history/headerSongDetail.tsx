import { View, StyleSheet, Image } from 'react-native';
import AppText from '../AppText';
import { COLORS } from '@/constants/colors';
import type { Song } from '@/types/song';

interface HeaderSongDetailProps {
  selectedSong: Song;
}

export function HeaderSongDetail({ selectedSong }: HeaderSongDetailProps) {
  return (
    <View>
      <View style={styles.modalHeader}>
        {selectedSong.cover_url && (
          <Image
            source={{ uri: selectedSong.cover_url }}
            style={styles.modalCover}
          />
        )}
        <View style={styles.modalInfo}>
          <AppText weight="bold" style={styles.modalTitle}>
            {selectedSong.title}
          </AppText>
          <AppText style={styles.modalCollection}>
            {selectedSong.collection_name || 'Sin colección'}
          </AppText>
          <AppText style={styles.modalArtist}>
            {selectedSong.artists_names.join(', ')}
          </AppText>
        </View>
      </View>
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  modalCover: {
    width: 60,
    height: 60,
    borderRadius: 4,
    marginRight: 12,
  },
  modalInfo: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalCollection: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  modalArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    marginVertical: 16,
  },
});