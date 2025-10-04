import React, { useState } from 'react';
import { View, Image, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import catalogService from '@/services/catalogService';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function EditCover() {
  const params = useLocalSearchParams();
  const id = params.id as string;
  const router = useRouter();
  const [cover, setCover] = useState<any>(null);

  const pick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1,1], quality: 0.8 });
    if (!res.canceled) {
      // @ts-ignore
      setCover(res.assets[0]);
    }
  };

  const handleUpload = async () => {
    if (!cover) return Alert.alert('Seleccioná una portada');
    try {
      await catalogService.uploadCollectionCover(id, { uri: cover.uri, name: cover.fileName ?? cover.uri.split('/').pop() ?? 'cover.jpg', type: cover.type ?? 'image/jpeg' });
      Alert.alert('Listo', 'Portada actualizada');
      router.back();
    } catch (e: any) {
      console.error('cover upload failed', e);
      Alert.alert('Error', e?.message || String(e));
    }
  };

  return (
    <View style={styles.container}>
      <AppText weight="bold" style={styles.title}>Editar portada</AppText>
      <TouchableOpacity onPress={pick} style={styles.picker}>
        {cover ? <Image source={{ uri: cover.uri }} style={styles.image} /> : <AppText style={styles.hint}>Seleccionar portada</AppText>}
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnPlain}>
          <AppText style={styles.btnText}>Cancelar</AppText>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleUpload} style={styles.btnPrimary}>
          <AppText style={styles.btnPrimaryText}>Subir</AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#0f1412' },
  title: { fontSize: 20, color: '#fff', marginBottom: 12 },
  picker: { width: 300, height: 300, borderRadius: 12, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: 300, height: 300, borderRadius: 12 },
  hint: { color: '#888' },
  btnPlain: { paddingHorizontal: 12, paddingVertical: 10 },
  btnText: { color: '#fff' },
  btnPrimary: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: COLORS.primary, borderRadius: 8 },
  btnPrimaryText: { color: '#fff' },
});
