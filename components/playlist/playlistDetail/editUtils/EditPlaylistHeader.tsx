import { View } from "react-native";
import AppText from "@/components/AppText";
import { StyleSheet } from "react-native";
import { TouchableOpacity } from "react-native";
import { COLORS } from "@/constants/colors";

export default function EditPlaylistHeader(
  {onCancel, onSave}: {onCancel: () => void, onSave: () => void}) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => onCancel()} style={styles.button}>
        <AppText weight="medium" style={styles.cancelText}>Cancelar</AppText>
      </TouchableOpacity>

      <AppText weight="bold" style={styles.title}>Editar Playlist</AppText>
      
      <TouchableOpacity onPress={() => onSave()} style={styles.button}>
        <AppText weight="bold" style={styles.saveText}>Guardar</AppText>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: "transparent",
    borderBottomWidth: 0.5,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  button: {
    paddingVertical: 4,
    paddingHorizontal: 4,
    minWidth: 75,
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
  },
  saveText: {
    color: "#1DB954",
    fontSize: 16,
    textAlign: "right",
  },
})
