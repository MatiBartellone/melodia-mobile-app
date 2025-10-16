import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";

interface FollowButtonProps {
  isOwnProfile: boolean;
  isFollowing?: boolean;
  onPress: () => void;
  disabled?: boolean;
  asIcon?: boolean;
}

export default function FollowButton({
  isOwnProfile,
  isFollowing = false,
  onPress,
  disabled = false,
  asIcon = false,
}: FollowButtonProps) {
  const getButtonText = () => {
    if (isOwnProfile) return "Editar";
    return isFollowing ? "Siguiendo" : "Seguir";
  };

  const getButtonStyle = () => {
    if (isFollowing) {
      return [styles.followingBtn, disabled && styles.disabledBtn];
    }
    return [styles.followBtn, disabled && styles.disabledBtn];
  };

  return (
    <TouchableOpacity 
      onPress={onPress} 
      style={getButtonStyle()}
      disabled={disabled}
    >
      {asIcon ? (
        <Feather name={isFollowing ? "user-check" : "user-plus"} size={16} color={isFollowing ? COLORS.success : COLORS.textPrimary} />
      ) : (
        <AppText weight="medium" style={styles.buttonText}>
          {getButtonText()}
        </AppText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  followBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    marginRight: 12,
  },
  followingBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 20,
    backgroundColor: "transparent",
    marginRight: 12,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
});