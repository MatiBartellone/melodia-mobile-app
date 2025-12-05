import React, { useState, useEffect } from "react";
import { View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Audio } from "expo-av";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "moti";
import { Easing } from "react-native-reanimated";

import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import catalogService from "@/services/catalogService";
import { unifiedSearch } from "@/features/search/services/unifiedSearchService";
import { useUser } from "@/context/user-context";

export default function AudioRecognitionScreen() {
  const router = useRouter();
  const { user } = useUser();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [statusText, setStatusText] = useState("Toca para escuchar");

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permiso denegado", "Necesitamos acceso al micrófono para escuchar.");
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
      setStatusText("Escuchando...");

      // Automatically stop after 8 seconds
      setTimeout(() => {
        stopRecording(recording);
      }, 8000);

    } catch (err) {
      console.error("Failed to start recording", err);
      setStatusText("Error al iniciar grabación");
    }
  };

  const stopRecording = async (currentRecording: Audio.Recording) => {
    if (!currentRecording) return;

    try {
      setIsRecording(false);
      setIsProcessing(true);
      setStatusText("Identificando...");

      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();

      if (!uri) {
        throw new Error("No audio URI");
      }

      // 1. Send to backend for recognition
      const recognitionResult = await catalogService.recognizeAudio(uri);

      if (!recognitionResult || !recognitionResult.title) {
        setStatusText("No pudimos identificar la canción.\nIntenta de nuevo.");
        return;
      }

      setStatusText("Buscando en catálogo...");

      // 2. Search in internal catalog using unifiedSearch
      const query = `${recognitionResult.title} ${recognitionResult.artist || ""}`;
      const searchResults = await unifiedSearch(query, { type: "song", userCountry: user.country });

      // Check results
      const bestMatch = searchResults.topResult || (searchResults.results.length > 0 ? searchResults.results[0] : null);

      // Navigate to result screen
      router.push({
        pathname: "/(tabs)/search/recognition-result",
        params: {
            title: recognitionResult.title,
            artist: recognitionResult.artist,
            album: recognitionResult.album,
            internalMatch: bestMatch ? JSON.stringify(bestMatch) : "",
        }
      });

    } catch (error) {
      console.error("Recognition error", error);
      setStatusText("No pudimos identificar la canción.\nIntenta de nuevo.");
    } finally {
      setIsProcessing(false);
      setRecording(null);
      setIsRecording(false); 
    }
  };

  const handlePress = () => {
    if (isRecording) {
      if (recording) stopRecording(recording);
    } else {
      // Reset status text when starting new recording
      setStatusText("Escuchando..."); 
      startRecording();
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      
      <HeaderAlt title="Identificar Canción" transparent />
      
      <View style={styles.content}>
        <AppText style={styles.statusText} weight="bold">{statusText}</AppText>
        
        <View style={styles.buttonContainer}>
            {/* Moti Ripples */}
            {isRecording && (
                <>
                    {[...Array(3).keys()].map((i) => (
                        <MotiView
                            key={i}
                            from={{ opacity: 0.7, scale: 1 }}
                            animate={{ opacity: 0, scale: 4 }}
                            transition={{
                                type: 'timing',
                                duration: 2000,
                                easing: Easing.out(Easing.ease),
                                loop: true,
                                delay: i * 400,
                                repeatReverse: false,
                            }}
                            style={[styles.ripple, { borderColor: COLORS.secondary }]}
                        />
                    ))}
                </>
            )}

            <TouchableOpacity
                activeOpacity={0.8}
                onPress={handlePress}
                disabled={isProcessing}
            >
                <MotiView
                    animate={{
                        scale: isRecording ? 1.1 : 1,
                        backgroundColor: isProcessing ? COLORS.surface : COLORS.secondary,
                    }}
                    transition={{
                        type: 'timing',
                        duration: 1000,
                        loop: isRecording,
                    }}
                    style={styles.recordButton}
                >
                    {isProcessing ? (
                        <MotiView
                            from={{ rotate: '0deg' }}
                            animate={{ rotate: '360deg' }}
                            transition={{
                                type: 'timing',
                                duration: 1000,
                                loop: true,
                                easing: Easing.linear,
                                repeatReverse: false,
                            }}
                        >
                            <Feather name="loader" size={64} color={COLORS.textPrimary} />
                        </MotiView>
                    ) : (
                        <Feather name="mic" size={64} color={COLORS.textPrimary} />
                    )}
                </MotiView>
            </TouchableOpacity>
        </View>

        <AppText style={styles.hintText}>
            Acerca tu teléfono a la fuente de audio
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 100,
  },
  statusText: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 80,
    textAlign: "center",
    paddingHorizontal: 40,
    lineHeight: 32,
  },
  buttonContainer: {
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    width: 300,
    height: 300,
  },
  recordButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 10,
  },
  ripple: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2, // Thinner border for elegance
    zIndex: 1,
  },
  hintText: {
    color: COLORS.textSecondary,
    marginTop: 60,
    fontSize: 16,
  },
});
