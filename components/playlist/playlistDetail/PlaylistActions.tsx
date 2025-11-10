import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import ActionButton from "./ActionButton";
import { LockIcon, GlobalIcon, EditIcon, DeleteIcon, CreateIcon, DragHandleIcon } from "@/utils/icons";
import { Playlist } from "@/types/playlist";

interface PlaylistActionsProps {
  playlist: Playlist;
  onTogglePrivacy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCreate: () => void;
  onSort: () => void;
}

export default function PlaylistActions({ playlist, onTogglePrivacy, onEdit, onDelete, onCreate, onSort}: PlaylistActionsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <ActionButton icon={<CreateIcon color="#fff" />} text="Agregar canción" onPress={onCreate} />
      <ActionButton icon={<DragHandleIcon color="#fff" size={25} />} text="Ordenar" onPress={onSort} />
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
