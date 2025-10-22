import { Modal } from "react-native";
import AppText from "@/components/AppText";
import InputContainer from "@/components/InputContainer";
import { TouchableOpacity, View } from "react-native";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";
    
    
export default function CreatePlaylistModal({
    slidePanelVisiblePlaylistCreate,
    setSlidePanelVisiblePlaylistCreate,
    newPlaylistName,
    setNewPlaylistName,
    handleCreatePlaylist,
  }: {
    slidePanelVisiblePlaylistCreate: boolean;
    setSlidePanelVisiblePlaylistCreate: (visible: boolean) => void;
    newPlaylistName: string;
    setNewPlaylistName: (name: string) => void;
    handleCreatePlaylist: (name: string) => Promise<void>;
  }) {    
    return (<Modal
      visible={slidePanelVisiblePlaylistCreate}
      transparent
      animationType="fade"
      onRequestClose={() => setSlidePanelVisiblePlaylistCreate(false)}
    >
      <TouchableOpacity
        style={styles.centeredOverlay}
        activeOpacity={1}
        onPress={() => setSlidePanelVisiblePlaylistCreate(false)}
      >
        <View style={styles.centeredPanel}>
          <AppText style={{ color: COLORS.textPrimary, fontSize: 18, marginBottom: 12 }}>
            Nueva Playlist
          </AppText>
          
          <InputContainer
            label="Nombre"
            placeholder="Ej. Mis canciones favoritas"
            validationType="name"
            buttonText="Crear Playlist"
            value={newPlaylistName}
            onChangeText={setNewPlaylistName}
            onNext={async (val) => {
              if (!val.trim()) return;
              await handleCreatePlaylist(val);
            }}
          />
        </View>
      </TouchableOpacity>
    </Modal>
    );
}
const styles = StyleSheet.create({
  centeredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Panel blanco centrado
  centeredPanel: {
    width: '85%',
    backgroundColor: '#1a0b2e',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
});