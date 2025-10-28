import React from 'react';
import { Song } from '@/types/song';
import SlidePanel from '../SlidePanel';
import { HeaderSongDetail } from './headerSongDetail';
import { TouchableOption } from './touchableOption';
import { ArtistIcon, MusicalNoteIcon } from '@/utils/icons';
import LikeButton from '../buttons/LikeButton';
import { usePlaylists } from '@/context/playlist-context';
import { router } from 'expo-router';
import { User } from '@/types/user';
import usersService from '@/services/usersService';
import { ArtistsPanelHistory } from './artistsPanelHistory';

interface HistorySongDetailProps {
  showOptions: boolean;
  selectedSong: Song | null;
  handleSongHistoryOptionsClose: () => void;
}

export function HistorySongDetail({
  showOptions,
  selectedSong,
  handleSongHistoryOptionsClose,
}: HistorySongDetailProps) {
  const { isLikedSong } = usePlaylists();

  const handlePressCollection = () => {
    if (selectedSong?.collection_id) {
      router.push({
        pathname: '/(tabs)/collection/[collection_id]',
        params: {
          collection_id: selectedSong.collection_id,
          from: '/(tabs)/history',
        },
      });
    }
  };

  const [showArtistsPanel, setShowArtistsPanel] = React.useState(false);
  const [artistsUsers, setArtistsUsers] = React.useState<User[]>([]);

  if (!showOptions || !selectedSong) return null;

  const likeButton = () => <LikeButton songId={selectedSong.id} size={24} />;
  const artistIcon = () => <ArtistIcon size={24} color="white" />;
  const textLikeButton = isLikedSong(selectedSong.id)
    ? 'Eliminar de Tus me gusta'
    : 'Agregar a Tus me gusta';
  const textArtistButton = selectedSong.artists_names.length > 1
    ? 'Ver artistas'
    : 'Ver artista';
  const musicIcon = () => <MusicalNoteIcon size={24} color="white" />;

  const handlePressArtist = async () => {
    if (Array.isArray(selectedSong.artists) && selectedSong.artists.length === 1) {
      router.push(`/(tabs-alt)/user/${selectedSong.artists[0]}`);
    } else {
      const users: User[] = await Promise.all(
        selectedSong.artists.map(async artistId => {
          const user = await usersService.fetchUserById(artistId);
          return user;
        })
      );
      setArtistsUsers(users);
      setShowArtistsPanel(true);
    }
  };

  return (
    <>
      <SlidePanel
        visible={showOptions && !showArtistsPanel}
        onClose={handleSongHistoryOptionsClose}
        direction="bottom"
        panelHeight={700}
      >
        <HeaderSongDetail selectedSong={selectedSong} />
        {/*<TouchableOption icon={likeButton} text={textLikeButton} onPress={() => {}} />*/}
        <TouchableOption icon={artistIcon} text={textArtistButton} onPress={handlePressArtist} />
        <TouchableOption icon={musicIcon} text="Ver colección" onPress={handlePressCollection} />
      </SlidePanel>
      <ArtistsPanelHistory
        visible={showArtistsPanel}
        users={artistsUsers}
        onClose={() => setShowArtistsPanel(false)}
        onPressArtist={user => {
          setShowArtistsPanel(false);
          handleSongHistoryOptionsClose();
          setTimeout(() => {
            router.push(`/(tabs-alt)/user/${user.id}`);
          }, 350);
        }}
      />
    </>
  );
}