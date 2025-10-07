import { TouchableOpacity, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "../AppText";
import { useUser } from "@/context/user-context";
import { LinearGradient } from "expo-linear-gradient";
import { HomeIcon, SearchIcon, LibraryIcon, CreateIcon } from "@/utils/icons";

function CustomTabBar({ state }: any) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const PLAYER_BAR_HEIGHT = 64;

const iconsBase: {
  icon: any;
  label: string;
  route: string;
}[] = [
  { icon: HomeIcon, label: "Inicio", route: "/(tabs)" },
  { icon: SearchIcon, label: "Buscar", route: "/(tabs)/search" },
  { icon: LibraryIcon, label: "Biblioteca", route: "/(tabs)/library" },
];

// Create icon is conditionally appended based on user role
const createIcon = { icon: CreateIcon, label: "Crear", route: "/(tabs)/create" };


  // Determine current route path for robust focus detection
  const currentRoute = state?.routes && state.routes[state.index] ? state.routes[state.index].name : undefined;
  const { user } = useUser();
  const icons = [...iconsBase];
  if (user && user.role === "artist") icons.push(createIcon);

  return (
    <LinearGradient
      colors={["#0B0B0B", "rgba(11,11,11,0.5)"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[styles.tabBar, { paddingBottom: insets.bottom + PLAYER_BAR_HEIGHT, zIndex: 1 }]}
    >
      {icons.map((tab, idx) => {
        // Match by route string so order changes don't break selection
  const routeName = state?.routes && state.routes[state.index] ? state.routes[state.index].name : "";
  const isFocused = routeName === tab.route || (typeof routeName === "string" && routeName.startsWith(tab.route));
        const color = isFocused ? "#fff" : COLORS.textSecondary;
        const Icon = tab.icon;
        return (
          <TouchableOpacity
            key={tab.label}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={() => router.push(tab.route as any)}
            style={styles.tabItem}
            activeOpacity={0.7}
          >
            <Icon color={color} />
            <AppText style={[styles.tabLabel, { color }]}>{tab.label}</AppText>
          </TouchableOpacity>
        );
      })}
    </LinearGradient>
  );
}

export default CustomTabBar;

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  tabItem: {
    alignItems: "center",
    flex: 1,
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 3,
    letterSpacing: 0.5,
  },
});
