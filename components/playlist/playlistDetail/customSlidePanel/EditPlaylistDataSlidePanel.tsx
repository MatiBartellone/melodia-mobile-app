import { View } from "react-native";
import SlidePanel from "@/components/SlidePanel";
import EditPlaylistHeader from "../editUtils/EditPlaylistHeader";
import EditPhoto from "../editUtils/EditPhoto";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";
import { useState } from "react"
import Input from "@/components/Input";
interface EditPlaylistDataSlidePanelProps {
    visible: boolean;
    setSlidePanelVisible: (visible: boolean) => void;
}

export default function EditPlaylistDataSlidePanel({
    visible,
    setSlidePanelVisible,
}: EditPlaylistDataSlidePanelProps) {
    const [name, setName] = useState("");
    return (
        <SlidePanel
          visible={visible}
          onClose={() => setSlidePanelVisible(false)}
          direction="bottom"
        >
          <EditPlaylistHeader/>
          <View style={styles.container}>
            <EditPhoto />

            <View style={styles.smallInputContainer}>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Introduce un nombre"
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
    marginTop: 20,
  },
})