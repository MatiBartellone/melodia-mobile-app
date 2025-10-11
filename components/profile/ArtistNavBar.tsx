import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

interface ArtistNavBarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isSticky?: boolean;
}

const TABS = [
  { id: 'musica', label: 'Música' },
  { id: 'clips', label: 'Clips' },
  { id: 'informacion', label: 'Información' }
];

export default function ArtistNavBar({
  activeTab,
  onTabChange,
  isSticky = false,
}: ArtistNavBarProps) {
  return (
    <View style={isSticky ? styles.stickyContainer : styles.normalContainer}>
      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={styles.tab}
            onPress={() => onTabChange(tab.id)}
          >
            <AppText 
              weight="medium" 
              style={[
                styles.tabText,
                activeTab === tab.id && styles.activeTabText
              ]}
            >
              {tab.label}
            </AppText>
            {activeTab === tab.id && (
              <View style={styles.activeIndicator} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  normalContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stickyContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tabContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  tab: {
    marginRight: 24,
    paddingVertical: 8,
    position: "relative",
  },
  tabText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  activeTabText: {
    color: COLORS.textPrimary,
  },
  activeIndicator: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: COLORS.secondary,
    borderRadius: 1,
  },
});