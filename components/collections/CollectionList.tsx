// CollectionList.tsx
import React from "react";
import { View, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import CollectionCard from "./CollectionCard";
import { Collection } from "@/types/collection";
import { COLORS } from "@/constants/colors";
import ScheduledReleasesBlock from "@/components/collections/ScheduledReleasesBlock";

interface Section {
  key: string; // nuevo: 'albums' | 'singles' | 'popular' (coincidir con DISC_TABS)
  title: string;
  items: Collection[];
}

interface CollectionListProps {
  sections: Section[];
  onPressCollection?: (collection: Collection) => void;
  scheduledReleases?: Record<string, Collection[]>;
  onPresavePress?: (collection: Collection) => void;
  latestId?: string;
}

const sectionTitleStyle = {
  fontSize: 20,
  marginBottom: 0,
  marginTop: 2,
  color: COLORS.textPrimary,
};

const CollectionList: React.FC<CollectionListProps> = ({
  sections,
  onPressCollection,
  scheduledReleases = {},
  onPresavePress,
  latestId,
}) => {
  return (
    <View>
      {sections.map((section) => {
        const hasItems = section.items.length > 0;
        const hasScheduled =
          scheduledReleases[section.key] &&
          scheduledReleases[section.key].length > 0;

        // Renderiza la sección si hay items publicados o programados
        if (hasItems || hasScheduled) {
          return (
            <View key={section.key} style={styles.section}>
              <AppText weight="bold" style={sectionTitleStyle}>
                {section.title}
              </AppText>

              {/* Scheduled releases */}
              {hasScheduled && (
                <ScheduledReleasesBlock
                  releases={scheduledReleases[section.key]}
                  artistId={""}
                  onPresavePress={onPresavePress}
                  onPressCard={onPressCollection}
                />
              )}

              {/* Items publicados */}
              {section.items.map((collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  onPress={() => onPressCollection?.(collection)}
                  isLatest={collection.id === latestId}
                />
              ))}
            </View>
          );
        }
        return null;
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
    paddingHorizontal: 0,
  },
});

export default CollectionList;
