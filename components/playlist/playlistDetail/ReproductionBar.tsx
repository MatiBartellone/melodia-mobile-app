import { View, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import AppText from "@/components/AppText";
import { StyleSheet } from "react-native";
import {BookmarkIconWithImage, PlaylistPlayIconWithImage, PauseCircleIconWithImage} from "@/utils/iconsWithImage";
import {BookmarkIcon, ShareIcon} from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { PublicUser } from "@/types/user";
import { Playlist } from "@/types/playlist";

const isMadeForYouPlaylist = (playlist: Playlist): boolean => {
  return playlist.playlist_type === "discover_weekly" || 
         (playlist.playlist_type?.startsWith("daily_mix_") ?? false);
};


export default function ReproductionBar(
  { ownerUser,
    onShare,
    onSave,
    onReproducePlaylist,
    shouldIEditPlaylist,
    isPublicPlaylist,
    isPlaying,
    currentSource,
    playlist,
    inLibrary = false,
    isLoadingLibrary = false,
  }: 
  { ownerUser: PublicUser | null,
    onShare: () => void,
    onSave: () => void,
    onReproducePlaylist: () => void,
    shouldIEditPlaylist: () => boolean,
    isPublicPlaylist: () => boolean,
    isPlaying: boolean,
    currentSource: string | null,
    playlist: Playlist,
    inLibrary?: boolean,
    isLoadingLibrary?: boolean,
  }) {
  const firstLetter = ownerUser?.username ? ownerUser.username[0].toUpperCase() : "?";
  const isMadeForYou = isMadeForYouPlaylist(playlist);
  
  return (
    <View style={styles.container}>
      {/* Avatar - Logo de Melodía para Made For You */}
      <View style={styles.ownerAvatar}>
        {isMadeForYou ? (
          <Image 
            source={require("@/assets/images/melodia-adaptive-icon.png")} 
            style={styles.melodiaLogo} 
          />
        ) : ownerUser?.photo_profile ? (
          <Image source={{ uri: ownerUser.photo_profile }} style={styles.avatarImage} />
        ) : (
          <AppText style={styles.avatarText}>{firstLetter}</AppText>
        )}
      </View>

      {/* Nombre + Íconos */}
      <View style={styles.userInfo}>
        <AppText style={styles.username}>
          {isMadeForYou ? "Creado para vos" : ownerUser?.username}
        </AppText>

        <View style={styles.actionIcons}>
          {!shouldIEditPlaylist() && (
            <TouchableOpacity onPress={async () => await onSave()} disabled={isLoadingLibrary}>
              {isLoadingLibrary ? (
                <ActivityIndicator size="small" color={COLORS.neutral} />
              ) : (
                <BookmarkIcon 
                  size={30} 
                  color={inLibrary ? "#34229eff" : COLORS.neutral} 
                  filled={inLibrary}
                />
              )}
            </TouchableOpacity>
          )}
          {isPublicPlaylist() && (
            <TouchableOpacity onPress={onShare}>
              <ShareIcon size={24} color={COLORS.neutral} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Ícono de Reproducción */}
      <View style={styles.playIconContainer}>
        <TouchableOpacity onPress={onReproducePlaylist}>
          {isPlaying && currentSource === `playlist ${playlist?.name || ""}`.trim() ? (
            <PauseCircleIconWithImage
              image={require("@/assets/images/background-auth.jpg")}
              size={43}
            />
          ) : (
            <PlaylistPlayIconWithImage
              image={require("@/assets/images/background-auth.jpg")}
              size={43}
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 68,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
  },
  ownerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 15,
  },
  avatarImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  melodiaLogo: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginLeft: 10,
  },
  username: {
    color: COLORS.neutral,
    fontSize: 16,
    fontWeight: "600",
  },
  actionIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginLeft: 10,
  },
  playIconContainer: {
    marginRight: 15,
  },
});