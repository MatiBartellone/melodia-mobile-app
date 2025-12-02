import PlaylistHeader from "@/components/playlist/playlistDetail/PlaylistHeader";
import PlaylistActions from "@/components/playlist/playlistDetail/PlaylistActions";
import ReproductionBar from "@/components/playlist/playlistDetail/ReproductionBar";
import { Playlist } from "@/types/playlist";
import { PublicUser } from "@/types/user";
import HeaderSaveOrCancelSorting from "./orderUtils/HeaderSaveOrCanel";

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
    currentSource: string | null;
    onSort: () => void;
    refresh: () => void;
    user: PublicUser | null;
    isSortable?: boolean;
    onSortCancel?: () => void;
    onSortSave?: () => void;
    inLibrary?: boolean;
    isLoadingLibrary?: boolean;
    onBackPress?: () => void;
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
    currentSource,
    onSort,
    refresh,
    user,
    isSortable=false,
    onSortCancel,
    onSortSave,
    inLibrary = false,
    isLoadingLibrary = false,
    onBackPress,
}: PlaylistMetadaHeaderProps) {
  return (
    <>
    {isSortable && (
      <HeaderSaveOrCancelSorting
        title="Reorganizando"
        onCancel={() => onSortCancel?.()}
        onSave={() => onSortSave?.()}
      />
    )}
    <PlaylistHeader 
      playlist={playlist} 
      isSortable={isSortable}
      onBackPress={onBackPress}
    />
    {user?.id === ownerUser?.id && playlist.name !== "Tus me gusta" && (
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
        currentSource={currentSource}
        playlist={playlist}
        inLibrary={inLibrary}
        isLoadingLibrary={isLoadingLibrary}
      />
      </>
  )
}