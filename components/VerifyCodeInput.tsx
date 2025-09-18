import React, { useRef } from "react";
import { View, TextInput, StyleSheet, NativeSyntheticEvent, TextInputKeyPressEventData } from "react-native";
import { COLORS } from "@/constants/colors";

type Props = {
  code: string[];
  setCode: (code: string[]) => void;
};

export default function VerifyCodeInput({ code, setCode }: Props) {
  const inputs = useRef<Array<TextInput | null>>([]);
  const [focusedIdx, setFocusedIdx] = React.useState<number | null>(null);

  const handleChange = (text: string, idx: number) => {
    // Permitir pegar el código completo SOLO en el primer input
    if (idx === 0 && text.length > 1) {
      const digits = text.replace(/\D/g, "").slice(0, 6).split("");
      const newCode = Array(6).fill("");
      digits.forEach((d, i) => { newCode[i] = d; });
      setCode(newCode);
      // Lleva el foco al último dígito pegado
      if (digits.length > 0 && digits.length < 6) {
        inputs.current[digits.length]?.focus();
      } else if (digits.length === 6) {
        inputs.current[5]?.focus();
      }
      return;
    }

    // Solo permitir un dígito en los demás inputs
    if (/^\d?$/.test(text)) {
      const newCode = [...code];
      newCode[idx] = text;
      setCode(newCode);

      if (text && idx < 5) {
        inputs.current[idx + 1]?.focus();
      }
      if (!text && idx > 0) {
        inputs.current[idx - 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, idx: number) => {
    if (
      e.nativeEvent.key === "Backspace" &&
      code[idx] === "" &&
      idx > 0
    ) {
      const newCode = [...code];
      newCode[idx - 1] = "";
      setCode(newCode);
      inputs.current[idx - 1]?.focus();
    }
  };

  return (
    <View style={styles.codeContainer}>
      {code.map((digit, idx) => (
        <TextInput
          key={idx}
          ref={ref => { inputs.current[idx] = ref; }}
          value={digit}
          onChangeText={text => handleChange(text, idx)}
          keyboardType="number-pad"
          maxLength={idx === 0 ? 6 : 1} // SOLO el primer input permite pegar 6 dígitos
          style={[
            styles.codeInput,
            {
              borderColor:
                focusedIdx === idx ? COLORS.textPrimary : COLORS.textSecondary,
            },
          ]}
          onFocus={() => setFocusedIdx(idx)}
          onBlur={() => setFocusedIdx(null)}
          returnKeyType={idx === 5 ? "done" : "next"}
          autoFocus={idx === 0}
          placeholder="•"
          placeholderTextColor="#aaa"
          onKeyPress={e => handleKeyPress(e, idx)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  codeContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 40,
    gap: 12,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    backgroundColor: "transparent",
    textAlign: "center",
    fontSize: 28,
    color: COLORS.textPrimary,
    fontWeight: "bold",
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
  },
});