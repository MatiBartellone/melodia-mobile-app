import React, { useState,useEffect } from "react";
import { View, StyleSheet, ScrollView, Image,TouchableOpacity,ActivityIndicator} from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/Toast";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { MusicalNoteIcon } from "@/utils/icons";
import SlidePanel from "@/components/SlidePanel";
import InputContainer from "@/components/InputContainer";
import { useRouter } from "expo-router";

export default function SearchScreen() {
  const { user } = useUser();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading,setLoading] = useState(true);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    type: "error" as "error" | "success",
  });
  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const router = useRouter();

  const showToast = (message: string, type: "error" | "success") => {
    if (type === "success") return;
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: "", type: "error" }), 3000);
  };

  useEffect(() => {
    const fetchPlaylists = async () => {
      try {
        const data = await playlistService.getPlaylists();
        setPlaylists(data.playlists);
        showToast("Playlists obtenidas exitosamente", "success");
      } catch (error: any) {
        console.error("Error fetching playlists:", error);
        showToast(error.message || "Error al obtener playlists", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchPlaylists();
  }, []);

  const handleCreatePlaylist = async (newPlaylistName: string) => {
    try {
      setLoading(true);
      const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
      
      setPlaylists(prev => [newPlaylist, ...prev]);
  
      router.push({
        pathname: "/(tabs)/library/[playlistId]",
        params: { playlistId: newPlaylist.id }
      });
  
    } catch (error: any) {
      console.error("Error creando playlist:", error);
      showToast(error.message || "Error al crear playlist", "error");
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <View style={styles.container}>
      {/* Header del usuario */}
      <Header
        fullName={user.fullName}
        photo={user.photo}
        rightCorner={
          <TouchableOpacity
            onPress={() => {
              setSlidePanelVisible(true);
            }}
            style={styles.headerButton}
          >
            <AppText 
              weight="book"
              style={{ 
                color: COLORS.textPrimary, 
                fontSize: 35, 
                lineHeight: 20 
              }}>
              +
            </AppText>
          </TouchableOpacity>
        }
        right={
          <AppText
            weight="bold"
            style={{ color: COLORS.textPrimary, fontSize: 24 }}
          >
            Biblioteca
          </AppText>
        }

      />

      {/* Scroll View */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.textPrimary} />
          ) : (
            <>
              {/*crear playlist */}
              <TouchableOpacity
                style={styles.playlistCard}
                onPress={() => {
                  console.log("Crear nueva playlist");
                  setSlidePanelVisible(true);
                }}
              >
                <View style={[styles.playlistImage, styles.placeholderImage]}>
                  <AppText style={{ color: "#888" ,fontSize: 35}}>+</AppText>
                </View>
                <View style={styles.playlistInfo}>
                  <AppText weight="bold" style={styles.playlistName}>
                    Crear Playlist
                  </AppText>
                  <AppText style={styles.playlistDetails}>
                    Empieza a organizar tu música
                  </AppText>
                </View>
              </TouchableOpacity>

            {/* playlists existentes*/}
            {playlists.map((playlist) => (
              <TouchableOpacity
                key={playlist.id}
                style={styles.playlistCard}
                onPress={() => {
                  router.push({
                    pathname: "/(tabs)/library/[playlistId]",
                    params: { playlistId: playlist.id }
                  });
                }}
              >
                {playlist.frontpage_image_url ? (
                  <Image 
                  source={{ uri: playlist.frontpage_image_url }}
                  style={styles.playlistImage} 
                  />
                ) : (
                  <View style={[styles.playlistImage, styles.placeholderImage]}>
                      <MusicalNoteIcon color="#888" />
                  </View>
                )}
                <View style={styles.playlistInfo}>
                  <AppText weight="bold" style={styles.playlistName}>
                    {playlist.name}
                  </AppText>
                  <AppText style={styles.playlistDetails}>
                    {playlist.cant_songs} canciones {playlist.public ? "· Pública" : "· Privada"}
                  </AppText>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
      <SlidePanel
        visible={slidePanelVisible}
        onClose={() => setSlidePanelVisible(false)}
        direction="bottom"
        panelHeight={260}
      >
        <AppText style={{ color: "#fff", fontSize: 18, marginBottom: 12 }}>
          Nueva Playlist
        </AppText>

        {/* Campo de texto con botón "Crear" */}
        <InputContainer
          label="Nombre"
          placeholder="Ej. Mis canciones favoritas"
          validationType="name" // usa la validación de nombres
          buttonText="Crear Playlist"
          value={newPlaylistName}
          onChangeText={setNewPlaylistName}
          onNext={async (val) => {
            if (!val.trim()) return;
            await handleCreatePlaylist(val);
            setNewPlaylistName("");
            setSlidePanelVisible(false);
          }}
        />

</SlidePanel>


    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  emptyText: {
    color: "#777",
    textAlign: "center",
    marginTop: 40,
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 12,
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#222",
  },
  placeholderImage: {
    alignItems: "center",
    justifyContent: "center",
  },
  playlistInfo: {
    marginLeft: 12,
  },
  playlistName: {
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  playlistDetails: {
    color: "#888",
    fontSize: 13,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "transparent",
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
});