import { View } from "react-native";
import SlidePanel from "@/components/SlidePanel";
import EditPlaylistHeader from "../editUtils/EditPlaylistHeader";
import EditPhoto from "../editUtils/EditPhoto";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";
import { useState } from "react"
import Input from "@/components/Input";
import { Playlist } from "@/types/playlist";
import useEditPlaylist from "../editUtils/useEditPlaylist";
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
    } = useEditPlaylist();

    return (
        <SlidePanel
          visible={visible}
          onClose={() => {
            setSlidePanelVisible(false); 
            handleCancelChanges();
          }}
          direction="bottom"
        >
          <EditPlaylistHeader
            onCancel={() => {
              setSlidePanelVisible(false); 
              handleCancelChanges();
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

            <View style={styles.smallInputContainer}>
              <Input
                value={playlist.name}
                onChangeText={handleEditPlaylistName}
                placeholder={playlist.name}
                validationType="none"
              />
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
    marginTop: 30,
      
  },
  smallInputContainer: {
    width: "90%",
    alignSelf: "center",
    marginTop: 30,
  },
})