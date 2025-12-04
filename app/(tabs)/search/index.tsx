import React, { useState, useRef } from "react";
import { router } from 'expo-router';
import { View, StyleSheet, ScrollView, Animated, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import Toast from "@/components/toasts/Toast";
import SearchBar from "@/components/SearchBar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SearchScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });
  const [searchText, setSearchText] = useState("");

  // Interpolaciones para las animaciones
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, -60],
    extrapolate: "clamp",
  });

  const stickySearchBarOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const stickySearchBarTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [-60, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.container}>
      {/* Header animado */}
      <Animated.View
        style={[
          styles.animatedHeader,
          {
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <Header
          username={user.username}
          photo={user.profilePhoto}
          right={
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flex: 1 }}>
              <AppText
                weight="bold"
                style={{ color: COLORS.textPrimary, fontSize: 24 }}
              >
                Buscar
              </AppText>
              <TouchableOpacity 
                onPress={() => router.push("/(tabs)/search/audio-recognition")}
                style={styles.micButton}
                activeOpacity={0.8}
              >
                <Feather name="mic" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          }
        />
      </Animated.View>

      {/* SearchBar sticky */}
      <Animated.View
        style={[
          styles.stickySearchBar,
          {
            paddingTop: insets.top,
            opacity: stickySearchBarOpacity,
            transform: [{ translateY: stickySearchBarTranslateY }],
          },
        ]}
      >
        <SearchBar
          value={searchText}
          onChangeText={setSearchText}
          onSearch={() => router.push("/(tabs)/search/results")}
          placeholder="Buscar canciones, artistas..."
          autoFocus={false}
          onPress={() => router.push("/(tabs)/search/results")}
          editable={false}
        />
      </Animated.View>

      {/* ScrollView con SearchBar inicial */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 56 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* SearchBar inicial (que se oculta al hacer scroll) */}
        <View style={styles.initialSearchBar}>
          <SearchBar
            value={searchText}
            onChangeText={setSearchText}
            onSearch={() => router.push("/(tabs)/search/results")}
            placeholder="Buscar canciones, artistas..."
            autoFocus={false}
            onPress={() => router.push("/(tabs)/search/results")}
            editable={false}
          />
        </View>

        <View style={styles.content}>
          <AppText weight="bold" style={styles.title}>
            SearchPage
          </AppText>
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  animatedHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: COLORS.background,
    borderBottomWidth: 0.5,
    borderBottomColor: "#222",
  },
  stickySearchBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    backgroundColor: COLORS.background,
    paddingBottom: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  initialSearchBar: {
    marginTop: 8,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 24,
    marginTop: 32,
  },
  micButton: {
    backgroundColor: COLORS.secondary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});
