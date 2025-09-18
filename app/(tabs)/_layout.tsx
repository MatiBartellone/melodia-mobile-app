import { Tabs } from "expo-router";
import CustomTabBar from "@/components/TabBar";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";

export default function TabsLayout() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <CustomTabBar {...props} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
});