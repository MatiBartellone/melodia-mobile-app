import React, { useEffect, useState } from "react";
import { View, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from "react-native";
import AppText from "@/components/AppText";
import { useLocalSearchParams, useRouter } from "expo-router";
import catalogService from "@/services/catalogService";
import { Chip } from '@/components/create/Chip';
import OptionsModal from '@/components/modals/OptionsModal';
import CompactDateTimePicker from '@/components/CompactDateTimePicker';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { COLORS } from "@/constants/colors";
import ConfirmModal from '@/components/create/ConfirmModal';
import { MaterialIcons } from '@expo/vector-icons';
import { useUser } from "@/context/user-context";

export default function EditCollection() {
  const params = useLocalSearchParams();
  const id = params.id as string;
  const router = useRouter();
  const { user } = useUser();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [collection, setCollection] = useState<any | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [regions, setRegions] = useState<string[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [publishPickerVisible, setPublishPickerVisible] = useState(false);
  const [titleEdit, setTitleEdit] = useState("");
  const [descriptionEdit, setDescriptionEdit] = useState("");
  const [artistsEdit, setArtistsEdit] = useState("");
  const [artistsEditList, setArtistsEditList] = useState<{ id: string; name: string }[]>([]);
  const [collabSearch, setCollabSearch] = useState("");
  const [collabResults, setCollabResults] = useState<{ id: string; name: string }[]>([]);
  const [regionsEdit, setRegionsEdit] = useState<string[]>([]);
  const [genresEdit, setGenresEdit] = useState<string[]>([]);

  const [availableRegions, setAvailableRegions] = useState<string[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [showGenresModal, setShowGenresModal] = useState(false);
  const [showRegionsModal, setShowRegionsModal] = useState(false);
  const [showArtistsModal, setShowArtistsModal] = useState(false);
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [coverEdit, setCoverEdit] = useState<any>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [reorderModalVisible, setReorderModalVisible] = useState(false);
  const [reorderSongs, setReorderSongs] = useState<any[]>([]);
  // success modal (reuse ConfirmModal from create flows)
  const [successModal, setSuccessModal] = useState(false);

  const loadCollection = async () => {
    if (!id || !user?.id) return;
    setLoading(true);
    try {
      const colsRes = await catalogService.listCollectionsByArtist(user.id);
      const items = colsRes && colsRes.items ? colsRes.items : Array.isArray(colsRes) ? colsRes : [];
      const found = items.find((c: any) => c.id === id);
  if (found) {
        setCollection(found);
        setTitle(found.title || "");
        setDescription(found.description || "");
        setRegions(found.regions || []);
        setGenres(found.genres || []);
  // prefer scheduled_date for schedule editor; fallback to published_at
  const sched = found.scheduled_date ?? found.published_at ?? null;
  setPublishedAt(sched);
  setPublishDate(sched ? new Date(sched) : null);
        // preload edit buffers
        setTitleEdit(found.title || "");
        setDescriptionEdit(found.description || "");
  // preload artists as list; ensure main artist (current user) is first
  const namesRaw = (found.artists_names || found.artists || []);
  const names = Array.isArray(namesRaw) ? namesRaw.map(String) : [];
  const collaborators = names.filter((n: string) => n !== user.fullName).map((n: string, i: number) => ({ id: `name-${i}-${n}`, name: n }));
  const initialArtists = [{ id: user.id, name: user.fullName }, ...collaborators];
  setArtistsEditList(initialArtists);
  setArtistsEdit(initialArtists.map(a => a.name).join(', '));
        setRegionsEdit(found.regions || []);
        setGenresEdit(found.genres || []);
      }
    } catch (e) {
      console.error('Failed to load collection for edit', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      await loadCollection();
      // load available options similar to create-collection
      try {
        const [genresRes, regionsRes] = await Promise.all([
          catalogService.availableGenres(),
          catalogService.availableRegions(),
        ]);
        const parseList = (v: any): string[] => {
          if (!v) return [];
          if (Array.isArray(v)) return v.map((it: any) => typeof it === 'string' ? it : it.code ?? it.name ?? String(it));
          return [];
        };
        if (active) {
          setAvailableGenres(parseList(genresRes));
          setAvailableRegions(parseList(regionsRes));
        }
      } catch (err) {
        console.error('No se pudieron cargar genres/regions', err);
        if (active) { setAvailableGenres([]); setAvailableRegions([]); }
      } finally {
        if (active) setOptionsLoading(false);
      }
    })();
    return () => { active = false };
  }, [id, user?.id]);

  // Local artist search (same stub used in create flow). Replace with real API if available.
  const searchArtists = async (query: string) => {
    if (!query) return [];
    return [
      { id: "1", name: "Pink Floyd" },
      { id: "2", name: "David Gilmour" },
      { id: "3", name: "Roger Waters" },
    ].filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
  };

  // Collab search effect
  useEffect(() => {
    let active = true;
    if (collabSearch.length > 1) {
      searchArtists(collabSearch).then((res) => {
        if (!active) return;
        // filter out main user and already-selected
        const filtered = res.filter((a) => a.id !== user.id && !artistsEditList.some(ar => ar.name === a.name));
        setCollabResults(filtered);
      });
    } else {
      setCollabResults([]);
    }
    return () => { active = false; }
  }, [collabSearch, user.id, artistsEditList]);

  const handleSave = async () => {
    setSaving(true);
    const payload: any = {};
    if (title) payload.title = title;
    if (description) payload.description = description;
    if (Array.isArray(regions) && regions.length) payload.regions = regions;
    if (Array.isArray(genres) && genres.length) payload.genres = genres;
    if (publishedAt) payload.published_at = publishedAt;
    try {
  await catalogService.updateCollection(id, payload);
  setSuccessModal(true);
    } catch (e: any) {
      console.error('Failed to save collection', e);
      Alert.alert('Error', e?.message || String(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={COLORS.primary} /></View>;

  const isScheduled = !!(collection && (collection.state === 'Programado' || (collection.state && collection.state.toLowerCase().includes('program'))));

  return (
    <>
    <ScrollView contentContainerStyle={styles.container}>
      <AppText weight="bold" style={styles.header}>Editar colección</AppText>
      <View style={{ gap: 12 }}>
        <TouchableOpacity onPress={() => {
            // if user already chose a new cover in this session, keep it; otherwise preload current cover
            if (!coverEdit) setCoverEdit(collection?.cover ? { uri: collection.cover } : null);
            setShowCoverModal(true);
          }} style={styles.rowBtn}>
          <AppText style={styles.rowBtnText}>Portada</AppText>
        </TouchableOpacity>

        {/* Editable form - single Apply / Cancel */}
        <View style={styles.cardLike}>
          <AppText weight="bold" style={{ color: '#fff', marginBottom: 8 }}>Metadatos</AppText>
          <TextInput value={titleEdit} onChangeText={setTitleEdit} style={styles.input} placeholder="Título" placeholderTextColor="rgba(255,255,255,0.5)" />
          <TextInput value={descriptionEdit} onChangeText={setDescriptionEdit} style={[styles.input, { height: 100 }]} placeholder="Descripción" placeholderTextColor="rgba(255,255,255,0.5)" multiline />
          
          <View style={{ marginTop: 8, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setShowArtistsModal(true)} style={[styles.rowBtn, { paddingHorizontal: 16 }]}>
              <AppText style={styles.rowBtnText}>Editar artistas</AppText>
            </TouchableOpacity>
            <AppText style={{ color: '#888' }}>{artistsEditList.length ? `${artistsEditList.length} seleccionados` : 'Ninguno'}</AppText>
          </View>
          <View style={{ marginTop: 8, flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => setShowGenresModal(true)} style={[styles.rowBtn, { paddingHorizontal: 16 }]}>
              <AppText style={styles.rowBtnText}>Editar géneros</AppText>
            </TouchableOpacity>
            <AppText style={{ color: '#888', alignSelf: 'center' }}>{genresEdit.length ? `${genresEdit.length} seleccionados` : 'Ninguno'}</AppText>
          </View>

          <View style={{ marginTop: 8, flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => setShowRegionsModal(true)} style={[styles.rowBtn, { paddingHorizontal: 16 }]}>
              <AppText style={styles.rowBtnText}>Editar regiones</AppText>
            </TouchableOpacity>
            <AppText style={{ color: '#888', alignSelf: 'center' }}>{regionsEdit.length ? `${regionsEdit.length} seleccionadas` : 'Ninguna'}</AppText>
          </View>

            {isScheduled && (
              <>
                <View style={{ marginTop: 8, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TouchableOpacity onPress={() => setPublishPickerVisible(true)} style={[styles.rowBtn, { paddingHorizontal: 16 }]}>
                    <AppText style={styles.rowBtnText}>Editar fecha programada</AppText>
                  </TouchableOpacity>
                  <AppText style={{ color: '#888', alignSelf: 'center' }}>{publishDate ? publishDate.toLocaleString() : 'Sin fecha programada'}</AppText>
                </View>
              </>
            )}
            <View style={{ marginTop: 12 }}>
              <TouchableOpacity onPress={async () => {
                // open reorder modal: only fetch from server if the user doesn't already have an in-memory order
                setReorderModalVisible(true);
                if (reorderSongs && reorderSongs.length > 0) return;
                try {
                  const res = await catalogService.listCollectionSongs(id);
                  let items: any[] = [];
                  if (res) {
                    if (Array.isArray(res.items)) items = res.items;
                    else if (Array.isArray(res)) items = res;
                  }
                  // normalize with track_number or fallback to index
                  const norm = items.map((s: any, i: number) => ({ id: s.id, title: s.title || s.name || 'Untitled', track_number: s.track_number ?? (i + 1) }));
                  setReorderSongs(norm.sort((a, b) => (a.track_number || 0) - (b.track_number || 0)));
                } catch (err) {
                  console.error('Failed loading songs for reorder', err);
                  setReorderSongs([]);
                }
              }} style={[styles.rowBtn, { paddingHorizontal: 16 }]}>
                <AppText style={styles.rowBtnText}>Editar orden de canciones</AppText>
              </TouchableOpacity>
            </View>
        </View>

        {/* Actions */}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <TouchableOpacity onPress={() => { /* Cancel: discard and go back */ router.back(); }} style={[styles.rowBtn, { flex: 1 }]}> 
            <AppText style={styles.rowBtnText}>Cancelar</AppText>
          </TouchableOpacity>
          <TouchableOpacity onPress={async () => {
            setSaving(true);
            try {
              const payload: any = {};
              if (titleEdit) payload.title = titleEdit;
              if (descriptionEdit) payload.description = descriptionEdit;
              // prefer the structured artist list if available
              const artistList = (artistsEditList && artistsEditList.length) ? artistsEditList : (artistsEdit ? artistsEdit.split(',').map(s => ({ id: `name-${s.trim()}`, name: s.trim() })) : []);
              if (artistList && artistList.length) {
                payload.artists_ids = artistList.map(a => a.id);
                payload.artists_names = artistList.map(a => a.name);
              }
              const regionsArr = (regionsEdit && regionsEdit.length) ? regionsEdit : regions;
              const genresArr = (genresEdit && genresEdit.length) ? genresEdit : genres;
              if (regionsArr && regionsArr.length) payload.regions = regionsArr;
              if (genresArr && genresArr.length) payload.genres = genresArr;
              // include scheduled_date when user picked a publish date in the modal
              if (publishDate) {
                payload.scheduled_date = publishDate.toISOString();
              }
              await catalogService.updateCollection(id, payload);
              // if user selected a new cover in the modal, upload it after updating metadata
              if (coverEdit && coverEdit.uri) {
                try {
                  await catalogService.uploadCollectionCover(id, { uri: coverEdit.uri, name: coverEdit.fileName ?? coverEdit.uri.split('/').pop() ?? 'cover.jpg', type: coverEdit.type ?? 'image/jpeg' });
                } catch (uerr) {
                  console.warn('cover upload failed', uerr);
                }
              }
              // If the user reordered songs in the reorder modal, persist those changes now
              if (reorderSongs && reorderSongs.length) {
                try {
                  await Promise.all(reorderSongs.map((it) => catalogService.updateSong(it.id, { track_number: it.track_number })));
                } catch (orderErr) {
                  console.warn('Failed to persist song order', orderErr);
                }
              }
              await loadCollection();
              setSuccessModal(true);
            } catch (e:any) {
              Alert.alert('Error', e?.message || String(e));
            } finally { setSaving(false); }
          }} style={[styles.rowBtn, { flex: 1, backgroundColor: COLORS.primary || '#1DB954' }]}>
            {saving ? <AppText style={{ color: '#fff' }}>Guardando...</AppText> : <AppText style={{ color: '#fff' }}>Aplicar cambios</AppText>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Modals for editing options */}
  <OptionsModal visible={showGenresModal} title="Editar géneros" onClose={() => setShowGenresModal(false)}>
        {optionsLoading ? (
          <AppText style={{ color: '#888' }}>Cargando opciones...</AppText>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {availableGenres.map((g) => (
              <Chip key={g} label={String(g)} selected={genresEdit.includes(g)} onPress={() => setGenresEdit(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g])} />
            ))}
          </View>
        )}
      </OptionsModal>

      <OptionsModal visible={showRegionsModal} title="Editar regiones" onClose={() => setShowRegionsModal(false)}>
        {optionsLoading ? (
          <AppText style={{ color: '#888' }}>Cargando opciones...</AppText>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {availableRegions.map((r) => (
              <Chip key={r} label={String(r)} selected={regionsEdit.includes(r)} onPress={() => setRegionsEdit(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])} />
            ))}
          </View>
        )}
      </OptionsModal>

      <OptionsModal visible={showArtistsModal} title="Editar artistas" onClose={() => setShowArtistsModal(false)}>
        <AppText style={{ color: '#ccc', marginBottom: 8 }}>El primer artista siempre sos vos ({user.fullName})</AppText>
        <View style={{ backgroundColor: '#0e1410', padding: 10, borderRadius: 10, marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="user" size={16} color="#fff" />
            <AppText style={{ color: '#fff', marginLeft: 8 }}>{user.fullName} (Principal)</AppText>
          </View>
        </View>

        <TextInput placeholder="Buscar colaborador" placeholderTextColor="rgba(255,255,255,0.5)" style={[styles.input, { marginBottom: 8 }]} value={collabSearch} onChangeText={setCollabSearch} />
        {collabResults.length > 0 && (
          <View style={{ backgroundColor: '#181818', borderRadius: 8, padding: 8, marginBottom: 8 }}>
            {collabResults.map((a, i) => (
              <TouchableOpacity key={`collab-${a.id}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }} onPress={() => {
                if (!artistsEditList.some(ar => ar.name === a.name)) {
                  setArtistsEditList(prev => [...prev, a]);
                  setArtistsEdit((prev) => [...prev.split(',').map(s => s.trim()).filter(Boolean), a.name].join(', '));
                  setCollabSearch('');
                  setCollabResults([]);
                }
              }}>
                <Feather name="user-plus" size={16} color={COLORS.primary || '#1DB954'} />
                <AppText style={{ color: '#fff', marginLeft: 8 }}>{a.name}</AppText>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {artistsEditList.slice(1).map((a, i) => (
            <View key={`artist-${a.id}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#222', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8, marginTop: 8, borderWidth: 1, borderColor: COLORS.primary || '#1DB954' }}>
              <AppText style={{ color: '#fff' }}>{a.name}</AppText>
              <TouchableOpacity onPress={() => setArtistsEditList(prev => prev.filter(ar => ar.id !== a.id))}>
                <AppText style={{ color: '#fff', marginLeft: 8 }}>×</AppText>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </OptionsModal>
      <OptionsModal visible={showCoverModal} title="Editar portada" onClose={() => setShowCoverModal(false)}>
        <AppText style={{ color: '#ccc', marginBottom: 8 }}>Seleccioná una imagen cuadrada para la portada</AppText>
        <TouchableOpacity onPress={async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') return;
          const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1,1], quality: 0.8 });
          if (!res.canceled) {
            // @ts-ignore
            setCoverEdit(res.assets[0]);
          }
        }} style={{ alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 300, height: 300, borderRadius: 12, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {coverEdit ? <Image source={{ uri: coverEdit.uri }} style={{ width: 300, height: 300 }} /> : <AppText style={{ color: '#888' }}>Seleccionar portada</AppText>}
          </View>
        </TouchableOpacity>
        <AppText style={{ color: '#999', marginTop: 10 }}>Podés subir la portada directamente desde este modal.</AppText>
        {/* Footer actions removed: cover upload will be handled by main 'Aplicar cambios' */}
      </OptionsModal>

      {/* Publish date editor modal (inline, same pattern as artists/genres/regions) */}
  {/* Publish date modal was simplified: the compact picker is opened directly from the edit button. */}

      {/* Direct CompactDateTimePicker (opens when publishPickerVisible=true) */}
      <CompactDateTimePicker
        visible={publishPickerVisible}
        initial={publishDate ?? undefined}
        onClose={() => setPublishPickerVisible(false)}
        onConfirm={(d: Date) => { setPublishDate(d); setPublishPickerVisible(false); }}
      />

      {/* Reorder modal */}
  <OptionsModal visible={reorderModalVisible} title="Reordenar canciones" onClose={() => setReorderModalVisible(false)}>
        {reorderSongs.length === 0 ? (
          <AppText style={{ color: '#888' }}>No hay canciones para reordenar.</AppText>
        ) : (
          <View>
            {reorderSongs.map((s, idx) => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <AppText style={{ color: '#fff' }}>{s.track_number}. {s.title}</AppText>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => {
                    if (idx === 0) return;
                    const copy = [...reorderSongs];
                    const tmp = copy[idx-1];
                    copy[idx-1] = copy[idx];
                    copy[idx] = tmp;
                    // renumber
                    setReorderSongs(copy.map((it, i) => ({ ...it, track_number: i + 1 })));
                  }} style={[styles.rowBtn, { paddingHorizontal: 10 }]}>
                    <AppText style={styles.rowBtnText}>↑</AppText>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => {
                    if (idx === reorderSongs.length - 1) return;
                    const copy = [...reorderSongs];
                    const tmp = copy[idx+1];
                    copy[idx+1] = copy[idx];
                    copy[idx] = tmp;
                    setReorderSongs(copy.map((it, i) => ({ ...it, track_number: i + 1 })));
                  }} style={[styles.rowBtn, { paddingHorizontal: 10 }]}>
                    <AppText style={styles.rowBtnText}>↓</AppText>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Footer actions removed: rely on header close and main 'Aplicar cambios' to persist ordering */}
          </View>
        )}
      </OptionsModal>
    </ScrollView>

      <ConfirmModal
        visible={successModal}
        icon={<MaterialIcons name="check-circle" size={56} color={COLORS.success ?? '#4BB543'} />}
        title="Guardado"
        message="Cambios aplicados correctamente."
        buttonText="Aceptar"
        onClose={() => { setSuccessModal(false); router.back(); }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    borderRadius: 8,
    color: '#fff',
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.03)'
  }
  ,
  // Match create screens: subtle background (no solid dark full-screen)
  container: { padding: 16, flex: 1 },
  header: { fontSize: 20, marginBottom: 12, color: '#fff' },
  rowBtn: { padding: 14, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 10 },
  rowBtnDisabled: { opacity: 0.5, backgroundColor: 'rgba(255,255,255,0.02)' },
  rowBtnText: { color: '#fff' },
  hint: { color: '#999', marginTop: 8 }
  ,
  cardLike: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 12, marginTop: 8 }
});
