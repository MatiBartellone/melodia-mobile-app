import AppText from "@/components/AppText";
import EmailVerificationModal from "@/components/modals/EmailVerificationModal";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import Toast from "@/components/toasts/Toast";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

export default function LoginInfoScreen() {
  const { user } = useUser();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verificationCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [canEditPassword, setCanEditPassword] = useState(false);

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

  const handleVerifyPassword = async () => {
    setVerifying(true);

    // Debería ingresar la contraseña actual, luego verificar que sea correcta para permitirle actualizarla y bla
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Inicio de sesión" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          style={{}}
          contentContainerStyle={{
            alignItems: "flex-start",
            paddingBottom: 0,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <AppText weight="bold" style={styles.subtTitle}>
              Acceso
            </AppText>

            {/* Container de Contraseña */}
            <View style={styles.accessContainer}>
              <View style={styles.accessHeader}>
                <Feather name="lock" size={20} color={COLORS.textSecondary} />
                <AppText weight="medium" style={styles.accessTitle}>
                  Contraseña
                </AppText>
              </View>
              <TouchableOpacity style={styles.accessButton}>
                <AppText weight="medium" style={styles.accessButtonText}>
                  Actualizar
                </AppText>
              </TouchableOpacity>
            </View>

            {/* Container de App de autenticación */}
            <View style={styles.accessContainer}>
              <View style={styles.accessHeader}>
                <Feather name="clock" size={20} color={COLORS.textSecondary} />
                <AppText weight="medium" style={styles.accessTitle}>
                  App de autenticación
                </AppText>
              </View>
              <TouchableOpacity style={styles.accessButton}>
                <AppText weight="medium" style={styles.accessButtonText}>
                  Habilitar
                </AppText>
              </TouchableOpacity>
            </View>
            <View style={styles.divider} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <EmailVerificationModal
        visible={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        title="Confirmá tu contraseña actual"
        description={`Antes de actualizar la información de tu cuenta, confirmá tu contraseña actual.`}
        placeholder="Ingresar contraseña"
        textButton="Confirmar contraseña"
        onVerify={handleVerifyPassword}
        isLoading={verifying}
      />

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
    backgroundColor: COLORS.background,
  },
  divider: {
    height: 1,
    backgroundColor: "#b3b3b3aa",
    width: "100%",
    alignSelf: "center",
    marginTop: 10,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 0,
    marginVertical: 20,
    width: "100%",
  },
  subtTitle: {
    color: COLORS.textPrimary,
    fontSize: 24,
    marginBottom: 20,
  },
  accessContainer: {
    width: "100%",
    alignSelf: "center",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  accessHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 35,
  },
  accessTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    marginLeft: 12,
  },
  accessButton: {
    width: "100%",
    alignSelf: "center",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  accessButtonText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
});
