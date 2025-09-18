import { Tabs, useSegments } from "expo-router";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import Svg, { Path } from "react-native-svg";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "./AppText";
import { LinearGradient } from "expo-linear-gradient";

// SVGs de los iconos de Spotify
function HomeIcon({ color }: { color: string }) {
  return (
    <Svg width="26" height="28" viewBox="0 0 28 30" fill="none">
      <Path
        d="M13.8266 1.03101L1.04828 8.75244C1.01831 8.77055 1 8.80301 1 8.83802V28.9001C1 28.9553 1.04477 29.0001 1.1 29.0001H10.2627C10.3179 29.0001 10.3627 28.9553 10.3627 28.9001V18.8126C10.3627 18.7574 10.4074 18.7126 10.4627 18.7126H17.5479C17.6031 18.7126 17.6479 18.7574 17.6479 18.8126V28.9001C17.6479 28.9553 17.6927 29.0001 17.7479 29.0001H26.9C26.9552 29.0001 27 28.9553 27 28.9001V8.83857C27 8.80326 26.9814 8.77056 26.951 8.75255L13.9293 1.03058C13.8976 1.01178 13.8581 1.01195 13.8266 1.03101Z"
        fill={color}
        stroke={color}
        strokeWidth={2}
      />
    </Svg>
  );
}

function SearchIcon({ color }: { color: string }) {
  return (
    <Svg width="28" height="28" viewBox="0 0 30 30" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M22.5266 20.6346C24.1078 18.5736 25.0494 15.9851 25.0494 13.1733C25.0494 6.45034 19.6659 1 13.0247 1C6.3835 1 1 6.45034 1 13.1733C1 19.8963 6.3835 25.3466 13.0247 25.3466C15.9765 25.3466 18.6799 24.2705 20.7726 22.4835L26.8393 28.6246C27.3334 29.1251 28.135 29.1251 28.6292 28.6246C29.1236 28.1247 29.1236 27.3132 28.6292 26.8126L22.5266 20.6346ZM13.0247 22.9121C7.71199 22.9121 3.40482 18.5517 3.40482 13.1733C3.40482 7.79493 7.71199 3.43454 13.0247 3.43454C18.3375 3.43454 22.6446 7.79493 22.6446 13.1733C22.6446 18.5517 18.3375 22.9121 13.0247 22.9121Z"
        fill={color}
        stroke={color}
        strokeWidth={0.5}
      />
    </Svg>
  );
}

function LibraryIcon({ color }: { color: string }) {
  return (
    <Svg width="26" height="26" viewBox="0 0 28 28" fill="none">
      <Path
        d="M1.40121 0C0.627423 0 0 0.61501 0 1.37457V26.5786C0 27.3381 0.627423 27.9532 1.40121 27.9532C2.175 27.9532 2.80242 27.3381 2.80242 26.5786V1.37457C2.80242 0.61501 2.175 0 1.40121 0Z"
        fill={color}
      />
      <Path
        d="M8.44582 1.37457C8.44582 0.61501 9.07324 0 9.84703 0C10.6208 0 11.2482 0.61501 11.2482 1.37457V26.5786C11.2482 27.3381 10.6208 27.9532 9.84703 27.9532C9.07324 27.9532 8.44582 27.3381 8.44582 26.5786V1.37457Z"
        fill={color}
      />
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16.8333 1.67639C16.8333 0.499235 18.1472 -0.223518 19.1717 0.390153L27.2637 5.23595C27.4893 5.37113 27.6711 5.55784 27.798 5.77533C27.9284 5.99952 28 6.2565 28 6.52285V26.4923C28 27.3248 27.3115 28 26.4627 28H18.3706C17.5215 28 16.8333 27.3248 16.8333 26.4923V1.67639ZM19.6282 3.87543V25.2589H25.2051V7.21482L19.6282 3.87543Z"
        fill={color}
      />
    </Svg>
  );
}

function CustomTabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();

  const icons = [
    { icon: HomeIcon, label: "Inicio", route: "(tabs)" },
    { icon: SearchIcon, label: "Buscar", route: "(tabs)/search" },
    { icon: LibraryIcon, label: "Biblioteca", route: "(tabs)/library" },
  ];

  return (
    <LinearGradient
      colors={["#0B0B0B", "rgba(11,11,11,0.5)"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={[styles.tabBar, { paddingBottom: insets.bottom }]}
    >
      {icons.map((tab, idx) => {
        const isFocused = state.index === idx;
        const color = isFocused ? "#fff" : COLORS.textSecondary;
        const Icon = tab.icon;
        return (
          <TouchableOpacity
            key={tab.label}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={() => navigation.navigate(tab.route)}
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
    height: 70,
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
