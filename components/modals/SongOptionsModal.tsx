import { View, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import BottomSheetModal from "./BottomSheetModal";
import AppText from "../AppText";
import { COLORS } from "@/constants/colors";
import { Song } from "@/types/song";

interface SongOptionsModalProps {
  visible: boolean;
  onClose: () => void;
  song: Song | null;
  showGoToArtist?: boolean;
  onShare?: () => void;
  onLike?: () => void;
  onAddToPlaylist?: () => void;
  onAddToQueue?: () => void;
  onGoToAlbum?: () => void;
  onGoToArtist?: () => void;
  onGoToRadio?: () => void;
  isLiked?: boolean;
  autoplayEnabled?: boolean;
  onToggleAutoplay?: () => void;
}

export default function SongOptionsModal({
  visible,
  onClose,
  song,
  showGoToArtist = true,
  onShare,
  onLike,
  onAddToPlaylist,
  onAddToQueue,
  onGoToAlbum,
  onGoToArtist,
  onGoToRadio,
  isLiked = false,
  autoplayEnabled,
  onToggleAutoplay,
}: SongOptionsModalProps) {
  if (!song) return null;

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View>
        {/* Header with song info */}
        <View style={styles.modalHeader}>
          <View style={styles.modalCover}>
            {song.cover_url ? (
              <Image source={{ uri: song.cover_url }} style={styles.coverImage} />
            ) : (
              <View style={styles.placeholderCover} />
            )}
          </View>
          <View style={styles.modalInfo}>
            <AppText weight="medium" style={styles.modalTitle} numberOfLines={1}>
              {song.title}
            </AppText>
            <AppText style={styles.modalArtist} numberOfLines={1}>
              {song.artists_names?.join(", ") || "Artista desconocido"}
            </AppText>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Options */}
        {onShare && (
          <TouchableOpacity style={styles.modalOption} onPress={onShare}>
            <Feather name="share" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Compartir canción</AppText>
          </TouchableOpacity>
        )}

        {onLike && (
          <TouchableOpacity style={styles.modalOption} onPress={onLike}>
            <Feather 
              name={isLiked ? "check-circle" : "heart"} 
              size={20} 
              color={COLORS.textPrimary} 
            />
            <AppText style={styles.modalOptionText}>
              {isLiked ? "Quitar de me gusta" : "Me gusta"}
            </AppText>
          </TouchableOpacity>
        )}

        {onAddToPlaylist && (
          <TouchableOpacity style={styles.modalOption} onPress={onAddToPlaylist}>
            <Feather name="list" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Añadir a playlist</AppText>
          </TouchableOpacity>
        )}

        {onAddToQueue && (
          <TouchableOpacity style={styles.modalOption} onPress={onAddToQueue}>
            <Feather name="plus-square" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Añadir a la cola</AppText>
          </TouchableOpacity>
        )}

        {onGoToAlbum && (
          <TouchableOpacity style={styles.modalOption} onPress={onGoToAlbum}>
            <Feather name="disc" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Ir al álbum</AppText>
          </TouchableOpacity>
        )}

        {showGoToArtist && onGoToArtist && (
          <TouchableOpacity style={styles.modalOption} onPress={onGoToArtist}>
            <Feather name="user" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Ir al artista</AppText>
          </TouchableOpacity>
        )}

        {onGoToRadio && (
          <TouchableOpacity style={styles.modalOption} onPress={onGoToRadio}>
            <Feather name="radio" size={20} color={COLORS.textPrimary} />
            <AppText style={styles.modalOptionText}>Iniciar radio de la canción</AppText>
          </TouchableOpacity>        
        )}

        {onToggleAutoplay !== undefined && (
          <TouchableOpacity style={styles.modalOption} onPress={onToggleAutoplay}>
            <Ionicons 
              name={autoplayEnabled ? "sparkles-sharp" : "sparkles-outline"}
              size={20} 
              color={COLORS.textPrimary} 
            />
            <AppText style={styles.modalOptionText}>
              {autoplayEnabled ? "Desactivar Autoplay" : "Activar Autoplay"}
            </AppText>
          </TouchableOpacity>
        )}
      </View>
    </BottomSheetModal>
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
    overflow: "hidden",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  placeholderCover: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
  },
  modalInfo: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    marginBottom: 16,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  modalOptionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
});
