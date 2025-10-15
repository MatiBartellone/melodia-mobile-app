import React, { useEffect, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { ResultsList, SearchItem } from "@/features/search";

export default function FollowersListScreen() {
  const router = useRouter();
  const { userId, type } = useLocalSearchParams<{ userId: string; type: string }>();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        let data = [];
        if (type === "followers") {
          data = await usersService.getFollowers(userId);
          setUsers(data.followers || []);
        } else {
          data = await usersService.getFollowed(userId);
          setUsers(data.followed || []);
        }
        console.log("Fetched users:", users);
      } catch (e) {
        setError("Error al cargar la lista");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [userId, type]);

  const title = type === "followers" ? "Seguidores" : "Seguidos";

  const mappedUsers = users.map(user => ({
    id: String(user.id),
    image: user.profilePhoto,
    title: user.username,
    subtitle: user.followersCount + " seguidores",
    type: "profile",
    score: 0
  }));

  const handleResultPress = async (item: any) => {
    router.push(`/(tabs-alt)/${item.id}`);
  };


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={{ width: 40 }} />
      </View>
      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : error ? (
        <View style={styles.centered}><Text style={{ color: 'red' }}>{error}</Text></View>
      ) : (
        <ScrollView 
          style={{ flex: 1 }} 
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        >
          <ResultsList items={mappedUsers as SearchItem[]} onPress={handleResultPress} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.textSecondary,
    backgroundColor: COLORS.background,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    color: COLORS.textPrimary,
    fontWeight: 'bold',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
