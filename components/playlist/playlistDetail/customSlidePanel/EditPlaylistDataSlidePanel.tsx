import { View } from "react-native";
import SlidePanel from "@/components/SlidePanel";
import EditPlaylistHeader from "../editUtils/EditPlaylistHeader";
import EditPhoto from "../editUtils/EditPhoto";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";
import { useState, useEffect } from "react"
import Input from "@/components/Input";
import { Playlist } from "@/types/playlist";
import useEditPlaylist from "../editUtils/useEditPlaylist";
import AppText from "@/components/AppText";
import { LinearGradient } from "expo-linear-gradient";

interface EditPlaylistDataSlidePanelProps {
    visible: boolean;
    setSlidePanelVisible: (visible: boolean) => void;
    playlist: Playlist;
}

export default function EditPlaylistDataSlidePanel({
    visible,
    setSlidePanelVisible,
    playlist,
}: EditPlaylistDataSlidePanelProps) {
    const {handleUploadPhotoFrontpage,
      handleSaveChanges,
      handleCancelChanges,
      handleEditPlaylistName,
      photoUriChanged,
      nameChanged,
    } = useEditPlaylist();

    const [localName, setLocalName] = useState(playlist.name);

    useEffect(() => {
      setLocalName(playlist.name);
    }, [playlist.name, visible]);

    const handleLocalNameChange = (text: string) => {
      setLocalName(text);
      handleEditPlaylistName(text);
    };

    return (
        <SlidePanel
          visible={visible}
          onClose={() => {
            setSlidePanelVisible(false); 
            handleCancelChanges();
            setLocalName(playlist.name);
          }}
          direction="bottom"
        >
          <EditPlaylistHeader
            onCancel={() => {
              setSlidePanelVisible(false); 
              handleCancelChanges();
              setLocalName(playlist.name);
            }}
            onSave={() => {
              handleSaveChanges(playlist); 
              setSlidePanelVisible(false);
            }}
          />
          
          <View style={styles.container}>
            <EditPhoto 
              playlist={playlist} 
              handleUploadPhotoFrontpage={handleUploadPhotoFrontpage}
              photoUriChanged={photoUriChanged}
            />

            <View style={styles.inputSection}>
              <AppText weight="medium" style={styles.label}>
                Nombre de la playlist
              </AppText>
              <View style={styles.inputContainer}>
                <Input
                  value={localName}
                  onChangeText={handleLocalNameChange}
                  placeholder="Ingresa un nombre"
                  validationType="none"
                  textAlign="center"
                />
              </View>
            </View>

            <View style={styles.tipCard}>
              <LinearGradient
                colors={['rgba(123, 72, 210, 0.15)', 'rgba(96, 36, 192, 0.08)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tipGradient}
              >
                <View style={styles.tipContent}>
                  <AppText weight="bold" style={styles.tipTitle}>
                    ¡Cambiá esta playlist cuanto vos quieras!
                  </AppText>
                  <View style={styles.divider} />
                  <AppText weight="book" style={styles.tipDescription}>
                    Cambia el nombre de tu playlist todas las veces que quieras ¡Es tuya!. Dale vida a tu colección según tu estilo y mood del momento.
                  </AppText>
                </View>
              </LinearGradient>
            </View>

          </View>
        </SlidePanel>
    )
} 



const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 40,
    paddingHorizontal: 20,
  },
  inputSection: {
    width: "100%",
    marginTop: 40,
    alignItems: "center",
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 14,
    textAlign: "center",
  },
  inputContainer: {
    width: "100%",
  },
  tipCard: {
    width: "100%",
    marginTop: 24,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(123, 72, 210, 0.25)",
  },
  tipGradient: {
    width: "100%",
    padding: 18,
  },
  tipContent: {
    width: "100%",
    alignItems: "center",
  },
  tipTitle: {
    color: COLORS.melodiaPrimary,
    fontSize: 15,
    marginBottom: 12,
    letterSpacing: 0.3,
    textAlign: "center",
  },
  divider: {
    width: "60%",
    height: 1,
    backgroundColor: "rgba(123, 72, 210, 0.3)",
    marginBottom: 12,
  },
  tipDescription: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
})