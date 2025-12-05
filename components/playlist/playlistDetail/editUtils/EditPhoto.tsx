import { View, TouchableOpacity, Image, StyleSheet } from "react-native";
import { EditIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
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
    height: 160,
    width: 160,
    backgroundColor: "#2a2a2a",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
