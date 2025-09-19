import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import UserConfigField from "@/components/UserConfigField";
import { Feather } from "@expo/vector-icons";
import UserConfigDropdown from "@/components/UserConfigDropdown";
import { useUser } from "@/context/user-context";
import UserConfigDateField from "@/components/UserConfigDateField";
import { KeyboardAvoidingView, Platform } from "react-native";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/Toast";

const PROFILE_SIZE = 135;

export default function AccountScreen() {
  const { user, setUser, refreshUser } = useUser();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState(user);

  const initial = user.fullName ? user.fullName[0].toUpperCase() : "?";
  const usernameLabel = user.role === "artist" ? "Nombre artístico" : "Nombre de usuario";

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        await refreshUser();
      } catch (e: any) {
        showToast(
          e.message || "Error al obtener los datos del usuario",
          "error"
        );
      }
    };
    fetchUser();
  }, []);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ ...toast, visible: false }), 2500);
  };

  const handleSave = () => {
    // setUser(form);
    showToast("Perfil actualizado exitosamente", "success");
  };

  const handleCancel = () => {
    setForm(user);
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Tu cuenta" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={{
            alignItems: "flex-start",
            paddingBottom: 0,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileContainer}>
            {user.photo ? (
              <Image
                source={{ uri: user.photo }}
                style={styles.profileImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.profileAvatar}>
                <AppText weight="bold" style={styles.avatarText}>
                  {initial}
                </AppText>
              </View>
            )}
            <TouchableOpacity
              style={styles.editPhotoBtn}
              onPress={() => {
                /* lógica editar foto */
              }}
            >
              <Feather
                name="edit-2"
                size={16}
                color={COLORS.textPrimary}
                style={{ marginRight: 6 }}
              />
              <AppText style={styles.editPhotoBtnText}>Editar</AppText>
            </TouchableOpacity>
          </View>
          <AppText weight="bold" style={styles.title}>
            Información básica
          </AppText>
          <UserConfigField
            label="Nombre completo"
            value={form.fullName}
            onChange={(nuevoValor) => {
              setForm({ ...form, fullName: nuevoValor });
            }}
          />
          <UserConfigField
            label={usernameLabel}
            value={form.username}
            onChange={(nuevoValor) => {
              setForm({ ...form, username: nuevoValor });
            }}
          />
          <UserConfigField
            label="Email"
            value={form.email}
            onChange={(nuevoValor) => {
              setForm({ ...form, email: nuevoValor });
            }}
          />
          <UserConfigDateField
            label="Fecha de nacimiento"
            value={form.birthdate}
            onChange={(nuevoValor) => {
              setForm({ ...form, birthdate: nuevoValor });
            }}
          />
          <UserConfigDropdown
            label="Género"
            value={form.gender}
            options={[
              { label: "Masculino", value: "male" },
              { label: "Femenino", value: "female" },
              { label: "No binario", value: "non_binary" },
              { label: "Prefiero no decirlo", value: "prefer_not_to_say" },
              { label: "Otro", value: "other" },
            ]}
            onChange={(nuevoValor) => {
              setForm({ ...form, gender: nuevoValor });
            }}
          />
          <AppText weight="bold" style={styles.title}>
            Información de contacto
          </AppText>
          <UserConfigField
            label="Teléfono"
            value={form.phone}
            onChange={(nuevoValor) => {
              setForm({ ...form, phone: nuevoValor });
            }}
          />
          <UserConfigField
            label="Dirección"
            value={form.address}
            onChange={(nuevoValor) => {
              setForm({ ...form, address: nuevoValor });
            }}
          />
          <View
            style={{
              width: "100%",
              marginBottom: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <NextBtn onPress={handleSave} style={{ width: 250 }}>
              Guardar cambios
            </NextBtn>
            <NextBtn
              onPress={handleCancel}
              style={{
                width: 250,
                backgroundColor: "rgba(255,255,255,0.05)",
                borderWidth: 1,
                borderColor: COLORS.textSecondary,
                marginTop: 15,
              }}
            >
              <AppText style={{ color: "#fff" }}>Cancelar</AppText>
            </NextBtn>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
    alignItems: "center",
  },
  content: {
    width: "90%",
  },
  profileContainer: {
    alignSelf: "center",
    marginTop: 32,
    marginBottom: 24,
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  profileImage: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.secondary,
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
  },
  editPhotoBtn: {
    position: "absolute",
    bottom: 8,
    left: 90,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "#0B0B0B",
  },
  editPhotoBtnText: {
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  title: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
});
