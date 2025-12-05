import { TouchableOpacity, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "../AppText";
import { useUser } from "@/context/user-context";
import { LinearGradient } from "expo-linear-gradient";
import { HomeIcon, SearchIcon, LibraryIcon, CreateIcon } from "@/utils/icons";

function CustomTabBar({ state }: any = {}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  const iconsBase: {
    icon: any;
    label: string;
    route: string;
  }[] = [
      { icon: HomeIcon, label: "Inicio", route: "/(tabs)" },
      { icon: SearchIcon, label: "Buscar", route: "/(tabs)/search" },
      { icon: LibraryIcon, label: "Biblioteca", route: "/(tabs)/library" },
    ];

  const createIcon = { icon: CreateIcon, label: "Crear", route: "/(tabs)/create" };

  const { user } = useUser();
  const icons = [...iconsBase];
  if (user && user.role === "artist") icons.push(createIcon);

  // Obtener la ruta actual - usar pathname si state no está disponible
  const currentRoute = state?.routes?.[state.index]?.name;

  return (
    <LinearGradient
      colors={["rgba(0,0,0,0.5)", "rgba(0,0,0,0.9)"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[styles.tabBar, { paddingBottom: insets.bottom, zIndex: 1 }]}
    >
      {icons.map((tab, _) => {
        // Lógica para detectar el tab activo
        let isFocused = false;

        if (currentRoute) {
          // Si tenemos state (viene de <Tabs>), usar la lógica original
          if (tab.route === "/(tabs)") {
            isFocused = currentRoute === "index" || currentRoute === "(tabs)";
          } else if (tab.route === "/(tabs)/search") {
            isFocused = currentRoute === "search" || currentRoute?.includes("search");
          } else if (tab.route === "/(tabs)/library") {
            isFocused = currentRoute === "library" || currentRoute?.includes("library");
          } else if (tab.route === "/(tabs)/create") {
            isFocused = currentRoute === "create" || currentRoute?.includes("create");
          }
        } else {
          // Si no tenemos state (fuera de <Tabs>), usar pathname
          if (tab.route === "/(tabs)") {
            isFocused = pathname === "/" || pathname === "/(tabs)";
          } else if (tab.route === "/(tabs)/search") {
            isFocused = pathname.includes("/search");
          } else if (tab.route === "/(tabs)/library") {
            isFocused = pathname.includes("/library");
          } else if (tab.route === "/(tabs)/create") {
            isFocused = pathname.includes("/create");
          }
        }

        const color = isFocused ? "#fff" : COLORS.textSecondary;
        const Icon = tab.icon;

        return (
          <TouchableOpacity
            key={tab.label}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={() => {
              if (!isFocused) {
                router.push(tab.route as any);
              }
            }}
            style={styles.tabItem}
            activeOpacity={0.7}
          >
            <Icon color={color} active={isFocused} />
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
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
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