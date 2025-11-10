import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface BioSectionProps {
  bio?: string;
}

export const BioSection = ({ bio }: BioSectionProps) => {
  if (!bio) return null;

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionTitle}>Biografía</AppText>
      </View>
      <View style={styles.bioContainer}>
        <AppText style={styles.bioText}>{bio}</AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  bioContainer: {
    paddingHorizontal: 16,
  },
  bioText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
