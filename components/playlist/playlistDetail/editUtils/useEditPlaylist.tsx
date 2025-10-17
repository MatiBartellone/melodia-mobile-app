import * as ImagePicker from "expo-image-picker";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { useState } from "react";
import { usePlaylists } from "@/context/playlist-context";
export default function useEditPlaylist() {
  const [photoUriChanged, setPhotoUriChanged] = useState<string | null>(null);
  const [nameChanged, setNameChanged] = useState<string | null>(null);
  const {showToast} = usePlaylists();

  const handleUploadPhotoFrontpage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    setPhotoUriChanged(result.assets[0].uri);
  }

  const handleEditPlaylistName = async (newName: string) => {
    setNameChanged(newName);
  }

  const handleSaveChanges = async (playlist: Playlist) => {
    try {
      if (photoUriChanged!==null) {
        await playlistService.uploadPhoto(playlist.id, photoUriChanged);
      }
      if (nameChanged!==null) {
        console.log("aun no implementado la edición de nombre de la playlist a ", nameChanged);
        // await playlistService.changeName(playlist.id, nameChanged);
      }
    } catch (error) {
      showToast(`Error al subir la foto de la playlist ${playlist.name}. No se pudieron guardar los cambios`, "error");
      console.log("\n\nerror al subir la foto de la playlist", playlist.name,  "con id", playlist.id, "\n\n");
    }
  }
  const handleCancelChanges = () => {
    setPhotoUriChanged(null);
    setNameChanged(null);
    
  }


  return {
    photoUriChanged,
    nameChanged, 
    handleUploadPhotoFrontpage,
    handleEditPlaylistName,
    handleSaveChanges,
    handleCancelChanges,
  };

}