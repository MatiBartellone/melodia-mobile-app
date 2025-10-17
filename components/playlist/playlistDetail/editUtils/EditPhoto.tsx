import { View } from "react-native";
import AppText from "@/components/AppText";
import { EditIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export default function EditPhoto() {
    return (
        <View style={styles.editPhoto}>
            <EditIcon color={COLORS.textPrimary} size={40} />
        </View>
    )
}
const styles = StyleSheet.create({
    editPhoto: {
        flexDirection: "row", 
        alignItems: "center", 
        height: 140,
        width: 140,
        justifyContent: "center", 
        backgroundColor: "#717171",
        borderRadius: 20,
        opacity: 0.5
    }
})