import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { useLocalSearchParams, useRouter } from 'expo-router';
import catalogService from '@/services/catalogService';

export default function EditRegions() {
  const params = useLocalSearchParams();
  const id = params.id as string;
  const router = useRouter();
  const [availableRegions, setAvailableRegions] = useState<string[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [regs, gens] = await Promise.all([catalogService.availableRegions(), catalogService.availableGenres()]);
        if (!active) return;
        const parse = (v: any) => Array.isArray(v) ? v.map((it: any) => typeof it === 'string' ? it : it.code ?? it.name ?? String(it)) : [];
        setAvailableRegions(parse(regs));
        setAvailableGenres(parse(gens));
      } catch (e) {
        console.error('failed to load options', e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false };
  }, []);

  const toggleRegion = (r: string) => setSelectedRegions(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r]);
  const toggleGenre = (g: string) => setSelectedGenres(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const handleSave = async () => {
    try {
      await catalogService.updateCollection(id, { regions: selectedRegions, genres: selectedGenres });
      Alert.alert('Guardado', 'Regiones y géneros actualizados');
      router.back();
    } catch (e: any) {
      console.error('failed to save regs', e);
      Alert.alert('Error', e?.message || String(e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <AppText weight="bold" style={styles.title}>Regiones y géneros</AppText>
      <AppText style={{ color: '#ccc', marginBottom: 8 }}>Regiones</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {availableRegions.map(r => (
          <TouchableOpacity key={r} onPress={() => toggleRegion(r)} style={[styles.chip, selectedRegions.includes(r) && styles.chipActive]}>
            <AppText style={{ color: selectedRegions.includes(r) ? '#fff' : '#ccc' }}>{r}</AppText>
          </TouchableOpacity>
        ))}
      </View>

      <AppText style={{ color: '#ccc', marginTop: 12, marginBottom: 8 }}>Géneros</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {availableGenres.map(g => (
          <TouchableOpacity key={g} onPress={() => toggleGenre(g)} style={[styles.chip, selectedGenres.includes(g) && styles.chipActive]}>
            <AppText style={{ color: selectedGenres.includes(g) ? '#fff' : '#ccc' }}>{g}</AppText>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnPlain}>
          <AppText style={{ color: '#fff' }}>Cancelar</AppText>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.btnPrimary}>
          <AppText style={{ color: '#fff' }}>Guardar</AppText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#0f1412' },
  title: { fontSize: 20, color: '#fff', marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.03)', marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: COLORS.primary },
  btnPlain: { paddingHorizontal: 12, paddingVertical: 10 },
  btnPrimary: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: COLORS.primary, borderRadius: 8 }
});
