import React, { useEffect, useState } from "react";
import {
  View,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  TextInput,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import AppText from "@/components/AppText";
import { catalogService } from "@/services/catalogService";
import { COLORS } from "@/constants/colors";
import { Collection } from "@/types/collection";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import Toast from "@/components/toasts/Toast";
import { Feather } from "@expo/vector-icons";

export default function ChooseArtistPickScreen() {
  const { artist_id } = useLocalSearchParams();
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentPick, setCurrentPick] = useState<{
    collection_id: string;
    message: string;
  } | null>(null);
  const [selectedCollection, setSelectedCollection] =
    useState<Collection | null>(null);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error" | "neutral";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  useEffect(() => {
    const fetchPick = async () => {
      const id = Array.isArray(artist_id) ? artist_id[0] : artist_id;
      const pick = await catalogService.getArtistPick(id);
      setCurrentPick(
        pick
          ? { collection_id: pick.collection_id, message: pick.message ?? "" }
          : null
      );
    };
    fetchPick();
    const fetchCollections = async () => {
      const id = Array.isArray(artist_id) ? artist_id[0] : artist_id;
      const albums = await catalogService.getCollectionsByArtist(id, "Publicado|Programado");
      setCollections(albums || []);
      setLoading(false);
    };
    fetchCollections();
  }, [artist_id]);

  const openModal = (collection: Collection) => {
    setSelectedCollection(collection);
    if (
      currentPick &&
      collection.id === currentPick.collection_id &&
      currentPick.message
    ) {
      setMessage(currentPick.message);
    } else {
      setMessage("");
    }
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedCollection(null);
    setMessage("");
  };

  const handleAccept = async () => {
    if (!selectedCollection) return;
    try {
      const id = Array.isArray(artist_id) ? artist_id[0] : artist_id;
      await catalogService.setArtistPick(id, selectedCollection.id, message);
      setCurrentPick({
        collection_id: selectedCollection.id,
        message: message,
      });
      setToast({
        visible: true,
        message: "¡Selección del artista actualizada!",
        type: "success",
      });
      closeModal();
      setTimeout(() => {
        setToast({ visible: false, message: "", type: "success" });
      }, 1200);
    } catch (err: any) {
      setToast({
        visible: true,
        message: err?.message || "Error al actualizar la selección",
        type: "error",
      });
      setTimeout(
        () => setToast({ visible: false, message: "", type: "error" }),
        1500
      );
    }
  };

  if (loading)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderAlt title="Selección del artista" backTo="(tabs-alt)/user/me" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
      <View style={{ padding: 16 }}>
        <AppText
          weight="bold"
          style={{ fontSize: 18, marginBottom: 16, color: COLORS.textPrimary }}
        >
          Elegí una colección para destacar
        </AppText>
        <FlatList
          data={collections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.collectionItem}
              onPress={() => openModal(item)}
            >
              <Image source={{ uri: item.cover_url }} style={styles.cover} />
              <View
                style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={styles.title}>{item.title}</AppText>
                  <AppText style={styles.type}>{item.type}</AppText>
                </View>
                {currentPick && item.id === currentPick.collection_id && (
                  <Feather
                    name="star"
                    size={22}
                    color={COLORS.textPrimary}
                    style={{ marginLeft: 8 }}
                  />
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Modal para mensaje */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <AppText weight="bold" style={styles.modalTitle}>
              Mensaje para tus fans (opcional)
            </AppText>
            <TextInput
              style={[
                styles.input,
                isFocused && { borderColor: COLORS.secondary },
              ]}
              placeholder="Máx 25 caracteres"
              value={message}
              onChangeText={(text) =>
                text.length <= 25 ? setMessage(text) : null
              }
              maxLength={25}
              placeholderTextColor={COLORS.textSecondary}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              selectionColor={COLORS.secondary}
            />
            <AppText style={styles.charCount}>{message.length}/25</AppText>
            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={closeModal}
              >
                <AppText style={styles.modalButtonCancelText}>Cancelar</AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonAccept}
                onPress={handleAccept}
              >
                <AppText style={styles.modalButtonAcceptText}>Aceptar</AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  collectionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface,
  },
  cover: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#eee",
  },
  title: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: "bold",
  },
  type: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    fontSize: 16,
    color: "#fff",
    backgroundColor: COLORS.background,
    width: "100%",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    width: "80%",
    alignItems: "center",
    elevation: 4,
  },
  modalTitle: {
    fontSize: 18,
    marginBottom: 12,
    color: "#fff",
    fontWeight: "bold",
  },
  charCount: {
    alignSelf: "flex-end",
    color: "#fff",
    fontSize: 13,
    marginBottom: 12,
  },
  modalButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 8,
  },
  modalButtonCancel: {
    backgroundColor: COLORS.background,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 24,
    marginRight: 8,
  },
  modalButtonCancelText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: "bold",
  },
  modalButtonAccept: {
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  modalButtonAcceptText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
