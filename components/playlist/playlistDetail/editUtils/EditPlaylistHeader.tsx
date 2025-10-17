import { View } from "react-native";
import AppText from "@/components/AppText";
import { StyleSheet } from "react-native";
import { TouchableOpacity } from "react-native";

export default function EditPlaylistHeader(
  {onCancel, onSave}: {onCancel: () => void, onSave: () => void}) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => onCancel()}>
        <AppText style={{ color: "white", fontSize: 12 }}>Cancelar</AppText>
      </TouchableOpacity>

      <AppText style={{ color: "white", fontSize: 18 }}>Editar Playlist</AppText>
      <TouchableOpacity onPress={() => onSave()}>
        <AppText style={{ color: "green", fontSize: 12 }}>Guardar</AppText>
      </TouchableOpacity>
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
