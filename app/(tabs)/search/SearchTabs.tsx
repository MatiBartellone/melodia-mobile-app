import React from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { SearchType } from './hooks/useSearch';

const TABS: { key: SearchType; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'songs', label: 'Canciones' },
  { key: 'albums', label: 'Álbumes' },
  { key: 'artists', label: 'Artistas' },
  { key: 'playlists', label: 'Playlists' },
  { key: 'profiles', label: 'Perfiles' },
  { key: 'genres', label: 'Géneros & Moods' },
];

export default function SearchTabs({ active, onChange }: { active: SearchType; onChange: (t: SearchType) => void }) {
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TABS.map((t) => (
          <TouchableOpacity key={t.key} onPress={() => onChange(t.key)} style={[styles.tab, active === t.key && styles.active]}>
            <Text style={{ color: active === t.key ? '#1F1F1F' : '#fff', fontWeight: 'normal' }}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, borderRadius: 20, backgroundColor: '#353535' },
  active: { backgroundColor: '#c2a1ffff' },
});
