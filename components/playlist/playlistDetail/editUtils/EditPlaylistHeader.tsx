import { View } from "react-native";
import AppText from "@/components/AppText";
import { StyleSheet } from "react-native";

export default function EditPlaylistHeader() {
  return (
    <View style={styles.container}>
      <AppText style={{ color: "white", fontSize: 12 }}>Cancelar</AppText>
      <AppText style={{ color: "white", fontSize: 18 }}>Editar Playlist</AppText>
      <AppText style={{ color: "green", fontSize: 12 }}>Guardar</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
})
