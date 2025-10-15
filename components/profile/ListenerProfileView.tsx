import React from "react";
import { View, TouchableOpacity, Image, Animated, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import FollowButton from "@/components/buttons/FollowButton";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";

interface ListenerProfileViewProps {
  user: ReturnType<typeof useUser>['user'];
  insets: any;
  onBack: () => void;
  onAction: () => void;
  onMoreOptions: () => void;
  isOwnProfile: boolean;
}

const PROFILE_SIZE = 120;

export default function ListenerProfileView({
  user,
  insets,
  onBack,
  onAction,
  onMoreOptions,
  isOwnProfile
}: ListenerProfileViewProps) {
  const router = useRouter();
  const followingCount = user.followingCount;
  const followersCount = user.followersCount;
  const firstLetter = user.username ? user.username[0].toUpperCase() : "?";

  const goToFollowers = () => router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followers`);
  const goToFollowed = () => router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followed`);

  return (
    <>
      {/* Header principal */}
      <LinearGradient
        colors={[COLORS.tertiary, COLORS.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.headerContainer, { paddingTop: insets.top }]}
      >
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.profileContent}>
          <View style={styles.profileImageContainer}>
            {user.profilePhoto ? (
              <Image
                source={{ uri: user.profilePhoto }}
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileAvatar}>
                <AppText style={styles.avatarText}>{firstLetter}</AppText>
              </View>
            )}
          </View>

          <View style={styles.userInfo}>
            <AppText weight="bold" style={styles.username}>
              {user.username || "Usuario"}
            </AppText>
            <View style={styles.followInfoContainer}>
              <TouchableOpacity onPress={goToFollowed} style={styles.followInfoContainer}>
                <AppText weight="medium" style={styles.followNumber}>
                  {followingCount}
                </AppText>
                <AppText style={styles.followText}> Seguidos ･ </AppText>
              </TouchableOpacity>
              <TouchableOpacity onPress={goToFollowers} style={styles.followInfoContainer}>
                <AppText weight="medium" style={styles.followNumber}>
                  {followersCount}
                </AppText>
                <AppText style={styles.followText}> Seguidores</AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <FollowButton
            isOwnProfile={isOwnProfile}
            isFollowing={user.isFollowing}
            onPress={onAction}
          />

          <TouchableOpacity onPress={onMoreOptions} style={styles.moreBtn}>
            <Feather
              name="more-horizontal"
              size={20}
              color={COLORS.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  stickyHeaderGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  stickyBackBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  stickyHeaderTitle: {
    flex: 1,
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
  },
  stickyRightSpace: {
    width: 40,
  },

  // Estilos para oyentes (originales)
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
    marginBottom: 20,
  },
  profileContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  profileImageContainer: {
    marginRight: 16,
  },
  profileImage: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
  },
  profileAvatar: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
    justifyContent: "center",
  },
  username: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  followInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  followNumber: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  followText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
});