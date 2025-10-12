import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import ArtistSummaryCard from "./ArtistSummaryCard";

interface Song {
  id: string;
  title: string;
  artist: string;
  cover?: string;
  duration?: string;
  plays?: number;
}

interface Album {
  id: string;
  artist: string;
  title: string;
  year: string;
  cover?: string;
  type: "album" | "single" | "ep";
}

interface ArtistMusicSectionProps {
  user: any;
  isOwnProfile?: boolean;
  onSeeMorePress?: () => void;
}

export default function ArtistMusicSection({
  user,
  isOwnProfile = false,
  onSeeMorePress,
}: ArtistMusicSectionProps) {
  const [isPopularExpanded, setIsPopularExpanded] = useState(false);

  // Datos temporales
  const popularSongs: Song[] = [
    {
      id: "1",
      title: "Canción Popular 1",
      artist: user.username,
      plays: 1500000,
    },
    {
      id: "2",
      title: "Canción Popular 2",
      artist: user.username,
      plays: 1200000,
    },
    {
      id: "3",
      title: "Canción Popular 3",
      artist: user.username,
      plays: 900000,
    },
    {
      id: "4",
      title: "Canción Popular 4",
      artist: user.username,
      plays: 750000,
    },
    {
      id: "5",
      title: "Canción Popular 5",
      artist: user.username,
      plays: 600000,
    },
    {
      id: "6",
      title: "Canción Popular 6",
      artist: user.username,
      plays: 550000,
    },
    {
      id: "7",
      title: "Canción Popular 7",
      artist: user.username,
      plays: 500000,
    },
    {
      id: "8",
      title: "Canción Popular 8",
      artist: user.username,
      plays: 450000,
    },
    {
      id: "9",
      title: "Canción Popular 9",
      artist: user.username,
      plays: 400000,
    },
    {
      id: "10",
      title: "Canción Popular 10",
      artist: user.username,
      plays: 350000,
    },
  ];

  const likedSongs: Song[] = [
    { id: "6", title: "Me Gusta 1", artist: "Otro Artista", plays: 500000 },
    { id: "7", title: "Me Gusta 2", artist: "Otro Artista", plays: 400000 },
  ];

  const artistPick: Song = {
    id: "8",
    title: "Artist Pick",
    artist: user.username,
    plays: 2000000,
  };

  const discography: Album[] = [
    {
      id: "1",
      title: "Álbum Debut",
      artist: user.username,
      year: "2023",
      type: "album",
    },
    {
      id: "2",
      title: "Single Reciente",
      artist: user.username,
      year: "2024",
      type: "single",
    },
    {
      id: "3",
      title: "EP Experimental",
      artist: user.username,
      year: "2024",
      type: "ep",
    },
    {
      id: "4",
      title: "Segundo Álbum",
      artist: user.username,
      year: "2024",
      type: "album",
    },
    {
      id: "5",
      title: "Single Navideño",
      artist: user.username,
      year: "2023",
      type: "single",
    },
  ];

  const appearsOn: Album[] = [
    {
      id: "4",
      title: "Colaboración Vol. 1",
      artist: "artista distinto 4",
      year: "2024",
      type: "album",
    },
    {
      id: "5",
      title: "Remix Collection",
      artist: "artista distinto 5",
      year: "2023",
      type: "album",
    },
  ];

  const similarArtists = [
    { id: "1", name: "Similar 1" },
    { id: "2", name: "Similar 2" },
    { id: "3", name: "Similar 3" },
  ];

  const renderSongItem = (
    song: Song,
    index: number,
    showIndex: boolean = true,
    isLastVisible: boolean = false
  ) => (
    <TouchableOpacity
      key={song.id}
      style={[styles.songItem, isLastVisible && styles.songItemFading]}
    >
      {showIndex && <AppText style={styles.songIndex}>{index + 1}</AppText>}
      <View style={styles.songCover}>
        {song.cover ? (
          <Image source={{ uri: song.cover }} style={styles.coverImage} />
        ) : (
          <View style={styles.placeholderCover} />
        )}
      </View>
      <View style={styles.songInfo}>
        <AppText weight="medium" style={styles.songTitle}>
          {song.title}
        </AppText>
        {song.plays && (
          <AppText style={styles.songPlays}>
            {song.plays.toLocaleString()} reproducciones
          </AppText>
        )}
      </View>
      <TouchableOpacity style={styles.moreButton}>
        <Feather name="more-vertical" size={20} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const togglePopularSongs = () => {
    setIsPopularExpanded(!isPopularExpanded);
  };

  const getVisiblePopularSongs = () => {
    if (isPopularExpanded) {
      return popularSongs;
    }
    return popularSongs.slice(0, 5);
  };

  const renderLikedSongsSection = () => (
    <TouchableOpacity style={styles.likedSongsContainer}>
      <View style={styles.likedSongsContent}>
        <View style={styles.likedSongsAvatarContainer}>
          <View style={styles.likedSongsAvatar}>
            {user.photo ? (
              <Image
                source={{ uri: user.photo }}
                style={styles.likedSongsAvatarImage}
              />
            ) : (
              <View style={styles.likedSongsAvatarPlaceholder} />
            )}
          </View>
          <View style={styles.heartIcon}>
            <Feather name="heart" size={12} color="#fff" />
          </View>
        </View>

        <View style={styles.likedSongsInfo}>
          <AppText weight="medium" style={styles.likedSongsTitle}>
            Tus me gusta
          </AppText>
          <AppText style={styles.likedSongsSubtitle}>
            {likedSongs.length} canciones · {user.username}
          </AppText>
        </View>

        <View style={styles.likedSongsArrow}>
          <Feather
            name="chevron-right"
            size={24}
            color={COLORS.textSecondary}
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderAlbumItem = (album: Album) => (
    <TouchableOpacity key={album.id} style={styles.albumItem}>
      <View style={styles.albumCover}>
        {album.cover ? (
          <Image source={{ uri: album.cover }} style={styles.coverImage} />
        ) : (
          <View style={styles.placeholderCover} />
        )}
      </View>
      <View style={styles.albumInfo}>
        <AppText weight="medium" style={styles.albumTitle}>
          {album.title}
        </AppText>
        <View style={styles.albumDetailsRow}>
          <AppText style={styles.albumType}>
            {album.type.charAt(0).toUpperCase() + album.type.slice(1)}
          </AppText>
          <AppText style={styles.albumYear}>·  {album.year}</AppText>
        </View>
      </View>
    </TouchableOpacity>
  );

  const getVisibleDiscography = () => {
    return discography.slice(0, 4);
  };

  const hasMoreDiscography = discography.length > 4;

  const renderAppearsOnItem = (album: Album) => (
    <TouchableOpacity key={album.id} style={styles.appearsOnItem}>
      <View style={styles.appearsOnCover}>
        {album.cover ? (
          <Image
            source={{ uri: album.cover }}
            style={styles.appearsOnCoverImage}
          />
        ) : (
          <View style={styles.appearsOnCoverPlaceholder} />
        )}
      </View>
      <AppText weight="bold" style={styles.appearsOnTitle} numberOfLines={2}>
        {album.title}
      </AppText>
      <AppText style={styles.appearsOnArtist} numberOfLines={1}>
        {album.artist}
      </AppText>
    </TouchableOpacity>
  );

  const renderSimilarArtistItem = (artist: any) => (
    <TouchableOpacity key={artist.id} style={styles.similarArtistItem}>
      <View style={styles.similarArtistAvatar}>
        {artist.photo ? (
          <Image
            source={{ uri: artist.photo }}
            style={styles.similarArtistAvatarImage}
          />
        ) : (
          <View style={styles.similarArtistAvatarPlaceholder} />
        )}
      </View>
      <AppText
        weight="medium"
        style={styles.similarArtistName}
        numberOfLines={1}
      >
        {artist.name}
      </AppText>
    </TouchableOpacity>
  );

  const hasMorePopularSongs = popularSongs.length > 5;

  return (
    <View style={styles.container}>
      {/* Popular */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Populares
          </AppText>
        </View>

        {getVisiblePopularSongs().map((song, index) => {
          const isLastVisible =
            !isPopularExpanded && index === 4 && hasMorePopularSongs;
          return renderSongItem(song, index, true, isLastVisible);
        })}

        {hasMorePopularSongs && (
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={togglePopularSongs}
          >
            <AppText style={styles.toggleButtonText}>
              {isPopularExpanded ? "Ver menos" : "Ver más"}
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {/* Liked Songs */}
      {likedSongs.length > 0 && (
        <View style={styles.section}>{renderLikedSongsSection()}</View>
      )}

      {/* Artist Pick */}
      <View style={styles.section}>
        <View style={styles.artistPickContainer}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Selección del artista
            </AppText>
          </View>
          {renderSongItem(artistPick, 0, false)}
          <AppText weight="bookItalic" style={styles.artistPickDescription}>
            Selección especial del artista para sus fans
          </AppText>
        </View>
      </View>

      {/* Discography */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Discografía
          </AppText>
        </View>

        {getVisibleDiscography().map(renderAlbumItem)}

        {hasMoreDiscography && (
          <TouchableOpacity style={styles.discographyButton}>
            <AppText style={styles.discographyButtonText}>
              Ver discografía
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {/* About */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Información
          </AppText>
        </View>
        <ArtistSummaryCard
          user={user}
          isOwnProfile={isOwnProfile}
          onSeeMorePress={onSeeMorePress}
        />
      </View>

      {/* Appears On */}
      {appearsOn.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText weight="bold" style={styles.sectionTitle}>
              Aparece en
            </AppText>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.appearsOnScrollContainer}
            style={styles.appearsOnScroll}
          >
            {appearsOn.map(renderAppearsOnItem)}
          </ScrollView>
        </View>
      )}

      {/* Similar Artists */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText weight="bold" style={styles.sectionTitle}>
            Artistas similares
          </AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.similarArtistsScrollContainer}
          style={styles.similarArtistsScroll}
        >
          {similarArtists.map(renderSimilarArtistItem)}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 20,
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  showAllText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Song items
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  songItemFading: {
    opacity: 0.5,
  },
  songIndex: {
    width: 24,
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginRight: 12,
  },
  songCover: {
    width: 48,
    height: 48,
    marginRight: 12,
  },
  coverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 4,
  },
  placeholderCover: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 4,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  songPlays: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  moreButton: {
    padding: 8,
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    alignSelf: "center",
    marginTop: 0,
  },
  toggleButtonText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // Liked Songs
  likedSongsContainer: {
    marginHorizontal: 0,
  },
  likedSongsContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  likedSongsAvatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  likedSongsAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
  },
  likedSongsAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  likedSongsAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.textSecondary,
  },
  heartIcon: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  likedSongsInfo: {
    flex: 1,
  },
  likedSongsTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  likedSongsSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  likedSongsArrow: {
    padding: 4,
  },

  // Artist Pick
  artistPickContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 16,
  },
  artistPickDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
  },

  // Album items - Discografía
  albumItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  albumCover: {
    width: 80,
    height: 80,
    marginRight: 12,
  },
  albumInfo: {
    flex: 1,
  },
  albumTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  albumDetailsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  albumType: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginRight: 8,
  },
  albumYear: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Botón Ver discografía
  discographyButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    alignSelf: "center",
    marginTop: 12,
  },
  discographyButtonText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // About
  aboutText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },

  // Appears On - Carrusel
  appearsOnScroll: {
    marginHorizontal: -16, // Compensar padding de section
  },
  appearsOnScrollContainer: {
    paddingHorizontal: 16,
    paddingRight: 32, // Padding extra al final
  },
  appearsOnItem: {
    width: 140,
    marginRight: 16,
  },
  appearsOnCover: {
    width: 140,
    height: 140,
    marginBottom: 8,
  },
  appearsOnCoverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  appearsOnCoverPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 8,
  },
  appearsOnTitle: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 4,
    lineHeight: 18,
  },
  appearsOnArtist: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },

  // Similar Artists
  similarArtistsScroll: {
    marginHorizontal: -16,
  },
  similarArtistsScrollContainer: {
    paddingHorizontal: 8,
    paddingRight: 32, // Padding extra al final
  },
  similarArtistItem: {
    width: 160,
    alignItems: "center",
  },
  similarArtistAvatar: {
    width: 140,
    height: 140,
    borderRadius: 80,
    marginBottom: 12,
    overflow: "hidden",
  },
  similarArtistAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  similarArtistAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.surface,
  },
  similarArtistName: {
    fontSize: 16,
    color: COLORS.textPrimary,
    textAlign: "center",
    lineHeight: 20,
  },
});
