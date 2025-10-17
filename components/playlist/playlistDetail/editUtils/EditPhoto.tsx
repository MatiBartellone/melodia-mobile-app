import { useState } from "react";
import { View, TouchableOpacity, Image, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { EditIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import  useEditPlaylist from "./useEditPlaylist";
import { Playlist } from "@/types/playlist";

export default function EditPhoto({playlist, handleUploadPhotoFrontpage, photoUriChanged}: 
{ playlist: Playlist,
  handleUploadPhotoFrontpage: () => void,
  photoUriChanged: string | null,
}) 
{
  const imageUri = photoUriChanged || playlist.frontpage_image_url;
  
  return (
    <TouchableOpacity onPress={() => handleUploadPhotoFrontpage() }>
      <View style={styles.editPhoto}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} />
        ) : (
          <EditIcon color={COLORS.textPrimary} size={40} />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  editPhoto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 140,
    width: 140,
    backgroundColor: "#717171",
    borderRadius: 20,
    opacity: 0.9,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
