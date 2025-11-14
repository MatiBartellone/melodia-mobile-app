import React, { useState } from "react";
import { useFocusEffect } from '@react-navigation/native';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { orchestratorService } from "@/services/orchestratorService";
import { ResultsList, SearchItem } from "@/features/search";
import { useUser } from "@/context/user-context";
import FollowButton from "@/components/buttons/FollowButton";

const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";

export default function FollowersListScreen() {
  const router = useRouter();
  const { user: currentUser } = useUser();
  const { userId, type } = useLocalSearchParams<{ userId: string; type: string }>();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;
      const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
          let data: any = [];
          if (type === "followers") {
            data = await usersService.getFollowers(userId);
          } else {
            data = await usersService.getFollowing(userId);
          }
          if (!isActive) return;
          const list = data.follows || [];
          setUsers(list);
        } catch (e) {
          if (!isActive) return;
          setError("Error al cargar la lista");
        } finally {
          if (!isActive) return;
          setLoading(false);
        }
      };
      fetchUsers();
      return () => { isActive = false; };
    }, [userId, type])
  );

  const title = type === "followers" ? "Seguidores" : "Seguidos";

  const mappedUsers = users.map(user => ({
    id: String(user.id),
    image: user.profilePhoto,
    title: user.username,
    subtitle: `${user.followersCount} ${user.followersCount === 1 ? 'seguidor' : 'seguidores'}`,
    type: "listener",
    score: 0
  }));

  const [processingIds, setProcessingIds] = useState<string[]>([]);

  const toggleProcessing = (id: string, on: boolean) => {
    setProcessingIds(prev => on ? Array.from(new Set([...prev, id])) : prev.filter(x => x !== id));
  };

  const handleToggleFollow = async (targetId: string) => {
    if (!targetId) return;
    toggleProcessing(targetId, true);
    setUsers(prev => prev.map(u => (String(u.id) === String(targetId) ? { ...u, followersCount: u.followersCount + (u.isFollowing ? -1 : 1), isFollowing: !u.isFollowing } : u)));
    try {
      const res = await usersService.followUser(targetId);
      if (res === null) {
        setUsers(prev => prev.map(u => (String(u.id) === String(targetId) ? { ...u, isFollowing: !u.isFollowing } : u)));
        setError('Error al actualizar el estado de seguimiento');
      } else {
        const userObj = users.find((u) => String(u.id) === String(targetId));
        if (userObj && !userObj.isFollowing) {
          await orchestratorService.enqueueTask({
            endpoint: `${METRICS_SERVICE_URL}/follow-user`,
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            payload: {
              user_id: currentUser?.id,
              target_user_id: targetId,
              region: currentUser.country,
              target_region: userObj.country || "AR"
            },
            max_attempts: 3,
            timeout: 30,
          });
        }
      }
    } catch (e) {
      console.error('follow error', e);
      setUsers(prev => prev.map(u => (String(u.id) === String(targetId) ? { ...u, isFollowing: !u.isFollowing } : u)));
      setError('Error al actualizar el estado de seguimiento');
    } finally {
      toggleProcessing(targetId, false);
    }
  };

  const handleResultPress = async (item: any) => {
    router.push(`/(tabs-alt)/user/${item.id}`);
  };


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push(`/(tabs-alt)/user/${userId}`)} style={styles.backBtn}>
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
          contentContainerStyle={{ padding: 16, paddingBottom: 220 }}
          showsVerticalScrollIndicator={false}
        >
          <ResultsList
            items={mappedUsers as SearchItem[]}
            onPress={handleResultPress}
            renderRight={(item) => {
              const userObj = users.find(u => String(u.id) === String(item.id));
              if (!userObj) return null;
              if (String(userObj.id) === String(currentUser?.id)) return null;
              return (
                <FollowButton
                  isOwnProfile={false}
                  isFollowing={!!userObj.isFollowing}
                  onPress={() => handleToggleFollow(String(userObj.id))}
                  disabled={processingIds.includes(String(userObj.id))}
                  asIcon={true}
                />
              );
            }}
          />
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
