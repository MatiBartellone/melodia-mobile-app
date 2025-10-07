import React, { useState,useEffect } from "react";
import { View, StyleSheet, FlatList, Image,TouchableOpacity,ActivityIndicator} from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/Toast";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { MusicalNoteIcon, SearchIcon } from "@/utils/icons";
import SlidePanel from "@/components/SlidePanel";
import InputContainer from "@/components/InputContainer";
import { useRouter } from "expo-router";

export default function SearchScreen() {
  const { user } = useUser();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading,setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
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

  const fetchPlaylists = async(pageNumber =1)=>{
    try{
      if (pageNumber==1) setLoading(true);
      else setLoadingMore(true)

      const data = await playlistService.getPlaylists(pageNumber,10,true);
      if (data.playlists.length===0) setHasMore(false);
      if(pageNumber ===1) setPlaylists(data.playlists);
      else setPlaylists(prev=>[...prev,...data.playlists]);
    }catch(error: any){
      console.error("Error fetching playlists:", error);
      showToast(error.message || "Error al obtener playlists", "error");
    }finally{
      setLoading(false);
      setLoadingMore(false);
    }
  
  };

  useEffect(() => {
    fetchPlaylists(1);
  }, []);

  const handleLoadMore =()=>{
    console.log("trata de cargar más")
    if (!loadingMore && hasMore){
      console.log("está cargando más, la pagina anterior era ",page)
      const nextPage = page +1;
      fetchPlaylists(nextPage);
      setPage(nextPage);
    }
  }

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
        firstRightCorner={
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
                lineHeight: 20,
              }}
            >
              +
            </AppText>
          </TouchableOpacity>
        }
        secondRightCorner={
          <TouchableOpacity
            onPress={() => {
              console.log("Aqui se debe mostrar la pagina de bpusqueda, muy parecida a la que hizo fran")
            }}
            style={styles.headerButton}
          >
            <SearchIcon
              color={COLORS.textPrimary}
              size={21}
            />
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
  
      {/* 🔽 Reemplaza el ScrollView por este bloque */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.textPrimary}
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={playlists}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.scrollContent}
          ListHeaderComponent={
            <TouchableOpacity
              style={styles.playlistCard}
              onPress={() => {
                console.log("Crear nueva playlist");
                setSlidePanelVisible(true);
              }}
            >
              <View style={[styles.playlistImage, styles.placeholderImage]}>
                <AppText style={{ color: COLORS.textPrimary, fontSize: 30 }}>+</AppText>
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
          }

          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.playlistCard}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/library/[playlistId]",
                  params: { playlistId: item.id },
                })
              }
            >
              {item.frontpage_image_url ? (
                <Image
                  source={{ uri: item.frontpage_image_url }}
                  style={styles.playlistImage}
                />
              ) : (
                <View style={[styles.playlistImage, styles.placeholderImage]}>
                  <MusicalNoteIcon color={COLORS.textPrimary} />
                </View>
              )}
              <View style={styles.playlistInfo}>
                <AppText weight="bold" style={styles.playlistName}>
                  {item.name}
                </AppText>
                <AppText style={styles.playlistDetails}>
                  {item.cant_songs} canciones{" "}
                  {item.public ? "· Pública" : "· Privada"}
                </AppText>
              </View>
            </TouchableOpacity>
          )}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.7}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={COLORS.textPrimary}
                style={{ margin: 10 }}
              />
            ) : null
          }
        />
      )}
  

      <Toast visible={toast.visible} message={toast.message} type={toast.type} />
  
      <SlidePanel
        visible={slidePanelVisible}
        onClose={() => setSlidePanelVisible(false)}
        direction="bottom"
        panelHeight={260}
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