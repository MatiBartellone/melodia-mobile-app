import React from "react";
import { StyleSheet, View } from "react-native";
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
  onCountdownEnd?: () => void;
}

const HomeContent: React.FC<HomeContentProps> = ({ sections, onCardPress, onToast, paginatedSections, onCountdownEnd }) => {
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
            onCountdownEnd={onCountdownEnd}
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
    gap: 20,
  },
});

export default HomeContent;
