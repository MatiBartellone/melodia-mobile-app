import React from "react";
import { View, TouchableOpacity, Image, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import FollowButton from "@/components/buttons/FollowButton";

interface ProfileHeaderProps {
  user: {
    username: string;
    profilePhoto?: string;
    isFollowing?: boolean;
  };
  insets: any;
  onBack: () => void;
  onAction: () => void;
  onMoreOptions: () => void;
  isOwnProfile: boolean;
  followingCount: number;
  followersCount: number;
  onPressFollowers: () => void;
  onPressFollowing: () => void;
}

const PROFILE_SIZE = 120;

export const ProfileHeader = ({
  user,
  insets,
  onBack,
  onAction,
  onMoreOptions,
  isOwnProfile,
  followingCount,
  followersCount,
  onPressFollowers,
  onPressFollowing,
}: ProfileHeaderProps) => {
  const firstLetter = user.username ? user.username[0].toUpperCase() : "?";

  return (
    <LinearGradient
      colors={[COLORS.tertiary, COLORS.background]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.headerContainer, { paddingTop: insets?.top || 0 }]}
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
            <TouchableOpacity onPress={onPressFollowing} style={styles.followInfoContainer}>
              <AppText weight="medium" style={styles.followNumber}>
                {followingCount}
              </AppText>
              <AppText style={styles.followText}> Seguidos </AppText>
            </TouchableOpacity>
              <AppText style={styles.followText}>• </AppText>
            <TouchableOpacity onPress={onPressFollowers} style={styles.followInfoContainer}>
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
          <Feather name="more-vertical" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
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
    marginLeft: 0,
    justifyContent: 'center',
  },
  username: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  followInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  followNumber: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  followText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
