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
      {sections.map((section) =>
        section.items.length > 0 ? (
          <View key={section.key} style={styles.section}>
            <AppText weight="bold" style={sectionTitleStyle}>
              {section.title}
            </AppText>

            {/* Si hay scheduled releases para esta sección, se muestran justo debajo del título */}
            {scheduledReleases[section.key] && scheduledReleases[section.key].length > 0 && (
              <ScheduledReleasesBlock
                releases={scheduledReleases[section.key]}
                artistId={/* no necesitamos artistId aquí pero lo dejamos por compatibilidad */ ""}
                onPresavePress={onPresavePress}
                onPressCard={onPressCollection}
              />
            )}

            {/* Items de la sección */}
            {section.items.map((collection) => (
              <CollectionCard
                key={collection.id}
                collection={collection}
                onPress={() => onPressCollection?.(collection)}
                isLatest={collection.id === latestId}
              />
            ))}
          </View>
        ) : null
      )}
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
