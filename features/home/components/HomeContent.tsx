import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";
import { HomeSection as HomeSectionType, HomeCard } from "../types";
import HomeSection from "./HomeSection";

interface SectionPaginationProps {
  onEndReached: () => void;
  isFetchingMore?: boolean;
  hasMore?: boolean;
  lastOffsetRef?: React.RefObject<number>;
}

interface HomeContentProps {
  sections: HomeSectionType[];
  onCardPress: (card: HomeCard) => void;
  onToast?: (message: string) => void;
  paginatedSections?: Record<string, SectionPaginationProps>;
}

const HomeContent: React.FC<HomeContentProps> = ({ sections, onCardPress, onToast, paginatedSections }) => {
  const insets = useSafeAreaInsets();

  const TAB_BAR_HEIGHT = 48;
  const PLAYER_BAR_HEIGHT = 56;
  const PLAYER_BAR_OFFSET = 8;
  const EXTRA_SPACE = 24;

  const bottomPadding =
    insets.bottom + TAB_BAR_HEIGHT + PLAYER_BAR_OFFSET + PLAYER_BAR_HEIGHT + EXTRA_SPACE;

  return (
    <View style={styles.content}>
      {sections.map((section) => {
        const pagination = paginatedSections?.[section.title];
        return (
          <HomeSection
            key={section.title}
            section={section}
            onCardPress={onCardPress}
            onToast={onToast}
            onEndReached={pagination?.onEndReached}
            isFetchingMore={pagination?.isFetchingMore}
            hasMore={pagination?.hasMore}
            lastOffsetRef={pagination?.lastOffsetRef}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingTop: 16,
  },
});

export default HomeContent;
