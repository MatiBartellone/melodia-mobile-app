import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList } from 'react-native';
import SlidePanel from '../SlidePanel';
import { User } from '@/types/user';
import { COLORS } from '@/constants/colors';

interface ArtistsPanelHistoryProps {
  visible: boolean;
  users: User[];
  onClose: () => void;
  onPressArtist: (user: User) => void;
}

export function ArtistsPanelHistory({ visible, users, onClose, onPressArtist }: ArtistsPanelHistoryProps) {
  return (
    <SlidePanel visible={visible} onClose={onClose} direction="bottom" panelHeight={700}>
      <Text style={styles.title}>Artistas</Text>
      <FlatList
        data={users}
        keyExtractor={item => item.id || item.username}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.artistRow} onPress={() => onPressArtist(item)}>
            {item.profilePhoto ? (
              <Image source={{ uri: item.profilePhoto }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder} />
            )}
            <Text style={styles.artistName}>{String(('name' in item && item.name) ? item.name : item.username || '')}</Text>
          </TouchableOpacity>
        )}
      />
    </SlidePanel>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: COLORS.textPrimary,
  },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#111',
    borderRadius: 10,
    marginBottom: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
    backgroundColor: COLORS.secondary,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artistName: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.inputBorder || '#222',
    marginLeft: 80,
    opacity: 0.2,
  },
});
