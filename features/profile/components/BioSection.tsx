import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '@/components/AppText';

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
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  bioContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)', 
    borderRadius: 12,
    padding: 16,
  },
  bioText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    lineHeight: 20,
  },
});
