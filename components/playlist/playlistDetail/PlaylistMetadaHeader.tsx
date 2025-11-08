import HeaderAlt from "@/components/tabs/HeaderAlt";
import PlaylistHeader from "@/components/playlist/playlistDetail/PlaylistHeader";
import PlaylistActions from "@/components/playlist/playlistDetail/PlaylistActions";
import ReproductionBar from "@/components/playlist/playlistDetail/ReproductionBar";
import { Playlist } from "@/types/playlist";
import { PublicUser } from "@/types/user";


interface PlaylistMetadaHeaderProps {
    playlist: Playlist;
    ownerUser: PublicUser | null;
    onShare: () => void;
    onSave: () => void;
    onTogglePrivacy: () => void;
    onDelete: () => void;
    onAddSong: () => void;
    onReproducePlaylist: () => void;
    onEditPlaylistData: () => void;
    shouldIEditPlaylist: () => boolean;
    isPublicPlaylist: () => boolean;
    isPlaying: boolean;
    onSort: () => void;
    refresh: () => void;
    user: PublicUser | null;
}

export default function PlaylistMetadaHeader({
    playlist,
    ownerUser,
    onShare,
    onSave,
    onTogglePrivacy,
    onDelete,
    onAddSong,
    onReproducePlaylist,
    onEditPlaylistData,
    shouldIEditPlaylist,
    isPublicPlaylist,
    isPlaying,
    onSort,
    refresh,
    user,
}: PlaylistMetadaHeaderProps) {
  return (
    <>
    <HeaderAlt transparent onPress={() => refresh()} />
    <PlaylistHeader playlist={playlist} />
    {user?.id === ownerUser?.id && (
      <PlaylistActions
        playlist={playlist}
        onTogglePrivacy={onTogglePrivacy}
        onEdit={onEditPlaylistData}
        onDelete={onDelete}
        onCreate={onAddSong}
        onSort={onSort}
      />
    )}
    <ReproductionBar
      ownerUser={ownerUser}
      onShare={onShare}
      onSave={onSave}
        onReproducePlaylist={onReproducePlaylist}
        shouldIEditPlaylist={shouldIEditPlaylist}
        isPublicPlaylist={isPublicPlaylist}
        isPlaying={isPlaying}
      />
      </>
  )
}