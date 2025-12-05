import React, { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { View, StyleSheet, Dimensions, TouchableOpacity } from "react-native";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import AppText from "@/components/AppText";
import InputContainer from "@/components/InputContainer";
import NextBtn from "@/components/buttons/NextBtn";
import { Feather } from "@expo/vector-icons";
import { authService } from "@/services/authService";
import { isValidPassword } from "@/utils/validation";

const passwordHelper = [
    "Al menos 8 caracteres",
    "Una mayúscula",
    "Una minúscula",
    "Un número",
    "Un caracter especial",
];

export default function NewPassword() {
    const router = useRouter();
    const { token } = useLocalSearchParams<{ token: string }>();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleResetPassword = async () => {
        setError(null);

        if (!token) {
            setError("Token inválido o ausente.");
            return;
        }

        if (!isValidPassword(password)) {
            setError("La contraseña no cumple con los requisitos.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        setLoading(true);
        try {
            await authService.resetPassword(token, password);
            setSuccess(true);
        } catch (e) {
            if (e instanceof Error) {
                setError(e.message);
            } else {
                setError("Ocurrió un error. Intenta nuevamente.");
            }
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <AuthScreenLayout>
                <View style={styles.container}>
                    <AppText weight="bold" style={styles.title}>
                        ¡Contraseña restablecida!
                    </AppText>
                    <AppText style={styles.subtitle}>
                        Ya podés iniciar sesión con tu nueva contraseña.
                    </AppText>
                    <NextBtn onPress={() => router.replace("/(auth)/login")}>
                        Iniciar sesión
                    </NextBtn>
                </View>
            </AuthScreenLayout>
        );
    }

    return (
        <AuthScreenLayout>
            <View style={[styles.headerContainer, { width: "90%" }]}>
                <TouchableOpacity style={styles.iconWrapper} onPress={router.back}>
                    <Feather name="arrow-left" size={30} color="#fff" />
                </TouchableOpacity>
                <AppText weight="medium" style={styles.headerTitle}>
                    Restablecer contraseña
                </AppText>
            </View>

            <View style={styles.formContainer}>
                <InputContainer
                    label="Nueva contraseña"
                    placeholder="********"
                    validationType="password"
                    value={password}
                    onChangeText={(text) => {
                        setPassword(text);
                        if (error) setError(null);
                    }}
                    hideNextBtn
                    onNext={() => { }}
                    helperText={
                        <View style={{ marginTop: 8 }}>
                            <AppText style={{ color: "#ccc", fontSize: 13, marginBottom: 4 }}>
                                La contraseña debe tener:
                            </AppText>
                            <View style={{ marginLeft: 1 }}>
                                {passwordHelper.map((item, idx) => (
                                    <AppText
                                        key={idx}
                                        style={{ color: "#ccc", fontSize: 13, marginBottom: 2 }}
                                    >
                                        {"‧"} {item}
                                    </AppText>
                                ))}
                            </View>
                        </View>
                    }
                />

                <View style={{ marginTop: 20 }}>
                    <InputContainer
                        label="Confirmar contraseña"
                        placeholder="********"
                        validationType="password"
                        value={confirmPassword}
                        onChangeText={(text) => {
                            setConfirmPassword(text);
                            if (error) setError(null);
                        }}
                        hideNextBtn
                        onNext={() => { }}
                    />
                </View>

                {error && (
                    <AppText style={styles.errorText}>{error}</AppText>
                )}

                <View style={{ marginTop: 24, alignItems: "center" }}>
                    <NextBtn
                        onPress={handleResetPassword}
                        disabled={loading || !password || !confirmPassword}
                        style={{ width: "auto", paddingHorizontal: 40 }}
                    >
                        {loading ? "Restableciendo..." : "Restablecer"}
                    </NextBtn>
                </View>
            </View>
        </AuthScreenLayout>
    );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
    container: {
        width: width * 0.9,
        alignSelf: "center",
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    headerContainer: {
        height: 50,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
    },
    iconWrapper: {
        position: "absolute",
        left: 0,
    },
    headerTitle: {
        color: "#fff",
        fontSize: 18,
    },
    formContainer: {
        width: width * 0.9,
        alignSelf: "center",
        paddingVertical: 20,
    },
    title: {
        color: "#fff",
        fontSize: 24,
        textAlign: "center",
        marginBottom: 18,
        lineHeight: 32,
    },
    subtitle: {
        color: "#ccc",
        fontSize: 16,
        textAlign: "center",
        marginBottom: 32,
        lineHeight: 22,
    },
    errorText: {
        color: "#ff6b6b",
        fontSize: 14,
        textAlign: "center",
        marginTop: 16,
    },
});
