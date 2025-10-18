import React, { useState, useEffect, useRef } from "react";
import { View, TextInput, TouchableOpacity, Text, ActivityIndicator } from "react-native";
import usersService from "@/services/usersService";

type Artist = { id: string; username: string };

export default function ArtistSearch({ value, onSelect, placeholder = "Buscar artista..." }: { value?: Artist | null; onSelect: (a: Artist | null) => void; placeholder?: string; }) {
  const [query, setQuery] = useState(value?.username || "");
  const [results, setResults] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current as any);
    if (!query || query.length < 2) {
      setResults([]);
      setError(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await usersService.searchUsers(query, 1, 10);
        
        if (res && res.users && Array.isArray(res.users)) {
          // New API format with { users: [...] }
          const mapped = res.users.map((r: any) => ({ 
            id: r.id, 
            username: r.username || "" 
          }));
          setResults(mapped);
        } else if (res && Array.isArray(res)) {
          // Legacy API format - direct array
          const mapped = res.map((r: any) => ({ 
            id: r.id, 
            username: r.username || "" 
          }));
          setResults(mapped);
        } else {
          console.warn("Unexpected API response format:", res);
          setResults([]);
        }
      } catch (e: any) {
        console.error("Artist search error:", e);
        setError(e?.message || "Error buscando artistas");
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
            <Text style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>Buscando artistas...</Text>
          </View>
        ) : error ? (
          <View style={{ padding: 12 }}>
            <Text style={{ color: '#ff6b6b' }}>Error: {error}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4, fontSize: 12 }}>Verificá tu conexión e intentá nuevamente</Text>
          </View>
        ) : results.length === 0 && query.length >= 2 ? (
          <View style={{ padding: 12 }}>
            <Text style={{ color: 'rgba(255,255,255,0.6)' }}>No se encontraron artistas</Text>
          </View>
        ) : (
          results.map((item) => (
            <TouchableOpacity key={item.id} onPress={() => { onSelect(item); setQuery(""); setResults([]); setError(null); }} style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.02)' }}>
              <Text style={{ color: '#fff' }}>@{item.username}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}
