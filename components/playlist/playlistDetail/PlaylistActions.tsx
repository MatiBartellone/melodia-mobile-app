import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import ActionButton from "./ActionButton";
import { ShareIcon, LockIcon, GlobalIcon, EditIcon, DeleteIcon, CreateIcon } from "@/utils/icons";
import { Playlist } from "@/types/playlist";

interface PlaylistActionsProps {
  playlist: Playlist;
  onShare: () => void;
  onTogglePrivacy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCreate: () => void;
}

export default function PlaylistActions({ playlist, onShare, onTogglePrivacy, onEdit, onDelete, onCreate}: PlaylistActionsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <ActionButton icon={<CreateIcon color="#fff" />} text="Agregar canción" onPress={onCreate} />
      <ActionButton icon={<ShareIcon color="#fff" size={20} />} text="Compartir" onPress={onShare} />
      <ActionButton
        icon={playlist.public ? <LockIcon color="#fff" size={20} /> : <GlobalIcon color="#fff" size={20} />}
        text={playlist.public ? "Hacer privada" : "Hacer pública"}
        onPress={onTogglePrivacy}
      />
      <ActionButton icon={<EditIcon color="#fff" size={20} />} text="Editar" onPress={onEdit} />
      <ActionButton icon={<DeleteIcon color="#fff" size={20} />} text="Eliminar" onPress={onDelete} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, marginTop: 24 },
});
