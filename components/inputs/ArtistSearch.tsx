import React, { useState, useEffect, useRef } from "react";
import { View, TextInput, TouchableOpacity, Text, ActivityIndicator } from "react-native";
import usersService from "@/services/usersService";

type Artist = { id: string; fullName: string };

export default function ArtistSearch({ value, onSelect, placeholder = "Buscar artista..." }: { value?: Artist | null; onSelect: (a: Artist | null) => void; placeholder?: string; }) {
  const [query, setQuery] = useState(value?.fullName || "");
  const [results, setResults] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current as any);
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await usersService.searchUsers(query, 1, 10);
        const mapped = (res || []).map((r: any) => ({ id: r.id, fullName: r.full_name || r.fullName || "" }));
        setResults(mapped);
      } catch (e) {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current as any); };
  }, [query]);

  return (
    <View style={{ marginBottom: 8 }}>
      <TextInput
        value={query}
        placeholder={placeholder}
        onChangeText={(t) => { setQuery(t); }}
        style={{ padding: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.03)', color: '#fff' }}
        placeholderTextColor="rgba(255,255,255,0.6)"
      />
      <View style={{ maxHeight: 220, marginTop: 6, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)', overflow: 'hidden' }}>
        {loading ? (
          <View style={{ padding: 12, alignItems: 'center' }}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : results.length === 0 && query.length >= 2 ? (
          <View style={{ padding: 12 }}>
            <Text style={{ color: 'rgba(255,255,255,0.6)' }}>No se encontraron artistas</Text>
          </View>
        ) : (
          results.map((item) => (
            <TouchableOpacity key={item.id} onPress={() => { onSelect(item); setQuery(""); setResults([]); }} style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.02)' }}>
              <Text style={{ color: '#fff' }}>{item.fullName}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}
