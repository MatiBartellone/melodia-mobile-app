import React, { useState } from "react";
import {
  Modal,
  View,
  TouchableWithoutFeedback,
  ImageBackground,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import InputContainer from "@/components/InputContainer";

interface AddPasswordModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description: string;
  setValidatedPassword: (valid: string) => void;
}

export default function AddPasswordModal({
  visible,
  onClose,
  title,
  description,
  setValidatedPassword,
}: AddPasswordModalProps) {
  const [password, setPassword] = useState("");

  const onNext = async () => {
    setValidatedPassword(password);
    setPassword("");
  };

  const handleClose = () => {
    setPassword("");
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
          paddingBottom: 250,


        }}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>

        <ImageBackground
          source={require("@/assets/images/background-tab.jpg")}
          style={{
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
            overflow: "hidden",
          }}
          imageStyle={{
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            borderBottomLeftRadius: 30,
            borderBottomRightRadius: 30,
          }}
        >
          <View
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.2)",
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
              borderBottomLeftRadius: 30,
              borderBottomRightRadius: 30,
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
            <InputContainer
                label="Contraseña"
                placeholder="Ingrese su contraseña"
                value={password}
                onChangeText={setPassword}
                validationType="password"
                onNext={() => {onNext(); onClose();}}
                buttonText="Confirmar"

            />

          </View>
        </ImageBackground>
      </View>
    </Modal>
  );
}