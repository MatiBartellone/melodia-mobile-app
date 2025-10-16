import SlidePanel from "@/components/SlidePanel";
import { View } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";
interface EditPlaylistSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
}

export default function EditPlaylistSlidePanel({
  visible,
  setSlidePanelVisible,
}: EditPlaylistSlidePanelProps) {
  return (
    <SlidePanel
      visible={visible}
      onClose={() => {
        setSlidePanelVisible(false);
      }}
      direction="bottom"
    >
      <View>
        <AppText style={styles.title}>Editar playlist</AppText>
      </View>
    </SlidePanel>
  );
}

const styles = StyleSheet.create({
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    marginTop: 16,
    fontWeight: "600",
    textAlign: "center",
    paddingBottom: 16,
  },
});
