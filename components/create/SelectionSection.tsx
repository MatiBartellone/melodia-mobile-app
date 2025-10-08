import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../AppText';
import { Chip } from './Chip';
import { COLORS } from '@/constants/colors';

type Group = {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
};

export default function SelectionSection({
  mainTitle,
  description,
  groups,
}: {
  mainTitle?: string;
  description?: string;
  groups: Group[];
}) {
  return (
    <View>
      {mainTitle ? (
        <AppText weight="bold" style={styles.mainTitle}>{mainTitle}</AppText>
      ) : null}
      {description ? (
        <AppText style={styles.description}>{description}</AppText>
      ) : null}

      {groups.map((g, idx) => (
        <React.Fragment key={g.title + String(idx)}>
          <AppText weight="bold" style={styles.groupTitle}>{g.title}</AppText>
          <View style={styles.chipRow}>
            {g.options.map((o) => (
              <Chip key={o} label={o} selected={g.selected.includes(o)} onPress={() => g.onToggle(o)} />
            ))}
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  mainTitle: { color: '#fff', fontSize: 20, marginBottom: 8 },
  description: { color: '#fff', marginBottom: 8, marginTop: 4 },
  groupTitle: { color: '#fff', fontWeight: 'bold', marginTop: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
});
