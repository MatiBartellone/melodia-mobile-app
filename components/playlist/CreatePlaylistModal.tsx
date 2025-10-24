import { Modal } from "react-native";
import AppText from "@/components/AppText";
import InputContainer from "@/components/InputContainer";
import { TouchableOpacity, View ,ImageBackground } from "react-native";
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
          <ImageBackground 
            source={require("@/assets/images/dark-background.png")} 
            resizeMode="cover"
            imageStyle={{ borderRadius: 16 }}
            style={styles.imageBackground}
          >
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
          </ImageBackground>
        </View>
      </TouchableOpacity>
    </Modal>
    );
}

const styles = StyleSheet.create({
  centeredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centeredPanel: {
    width: '85%',
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 280,
  },
  imageBackground: {
    flex: 1,
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});