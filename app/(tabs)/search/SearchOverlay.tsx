import React, { useEffect, useRef } from 'react';
import { View, Modal, StyleSheet, TouchableOpacity, Text, SafeAreaView } from 'react-native';
import SearchBar from '@/components/SearchBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSearch } from './hooks/useSearch';
import SearchTabs from './SearchTabs';
import ResultsList from '@/components/search/ResultsList';
import { COLORS } from '@/constants/colors';

export default function SearchOverlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { query, setQuery, activeType, setActiveType, loading, error, results } = useSearch(3000);

  const profiles = results.profiles ?? [];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}> 
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} style={{ backgroundColor: '#353535', borderWidth: 0, paddingVertical: -10 }} onChangeText={setQuery} placeholder="Buscar" autoFocus />
          </View>
          <TouchableOpacity onPress={onClose} style={{ paddingHorizontal: 12, justifyContent: 'center' }}>
            <Text style={{ color: COLORS.textPrimary }}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {query?.trim() ? (
            <View style={styles.header}>
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 18 }}>Buscar</Text>
                <SearchTabs active={activeType} onChange={setActiveType} />
            </View>
        ) : null}

        <View style={styles.content}>
          {!query ? (
            <View style={{ padding: 16 }}>
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 18 }}>Recent searches</Text>
            </View>
          ) : (
            <View style={{ flex: 1, padding: 16 }}>
              {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}
              <Text style={{ color: COLORS.textPrimary, fontWeight: '700', fontSize: 18 }}>Resultados para '{query}'</Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  header: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 0.3, borderBottomColor: '#222', backgroundColor: '#1F1F1F' },
  content: { flex: 1 },
});
