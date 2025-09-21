import React, { useState } from "react";
import {
  Modal,
  View,
  TextInput,
  TouchableWithoutFeedback,
  ImageBackground,
} from "react-native";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
import { COLORS } from "@/constants/colors";

interface EmailVerificationModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description: string;
  placeholder?: string;
  textButton?: string;
  onVerify: (code: string) => Promise<void> | void;
  isLoading?: boolean;
}

export default function EmailVerificationModal({
  visible,
  onClose,
  title,
  description,
  onVerify,
  isLoading = false,
  placeholder,
  textButton,
}: EmailVerificationModalProps) {
  const [verificationCode, setVerificationCode] = useState("");

  const handleVerify = async () => {
    await onVerify(verificationCode);
    setVerificationCode("");
  };

  const handleClose = () => {
    setVerificationCode("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "flex-end",
        }}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>

        <ImageBackground
          source={require("@/assets/images/background-tab.jpg")}
          style={{
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            overflow: "hidden",
          }}
          imageStyle={{
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
          }}
        >
          <View
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.2)",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 24,
              alignItems: "flex-start",
            }}
          >
            <AppText
              weight="bold"
              style={{
                fontSize: 20,
                marginBottom: 8,
                color: COLORS.textPrimary,
              }}
            >
              {title}
            </AppText>
            <AppText
              style={{
                color: "#ccc",
                marginBottom: 24,
                textAlign: "left",
                fontSize: 16,
                lineHeight: 18,
              }}
            >
              {description}
            </AppText>
            <TextInput
              style={{
                width: "100%",
                backgroundColor: "#222",
                borderRadius: 8,
                padding: 12,
                color: "#fff",
                marginBottom: 16,
                fontSize: 16,
                textAlign: "center",
                fontFamily: "CircularStd-Book",
              }}
              placeholder={placeholder || "Ingresar código"}
              placeholderTextColor="#888"
              value={verificationCode}
              onChangeText={setVerificationCode}
              keyboardType="number-pad"
            />
            <NextBtn
              onPress={handleVerify}
              style={{ width: "100%" }}
              disabled={isLoading || verificationCode.length === 0}
            >
              {textButton || "Continuar"}
            </NextBtn>
          </View>
        </ImageBackground>
      </View>
    </Modal>
  );
}