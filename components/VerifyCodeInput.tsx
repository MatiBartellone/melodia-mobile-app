import React, { useRef } from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";

type Props = {
  code: string[];
  setCode: (code: string[]) => void;
};

export default function VerifyCodeInput({ code, setCode }: Props) {
  const inputs = useRef<Array<TextInput | null>>([]);
  const [focusedIdx, setFocusedIdx] = React.useState<number | null>(null);

  const handleChange = (text: string, idx: number) => {
    // Permite pegar el código completo
    if (text.length > 1) {
      const digits = text.split("").slice(0, 6);
      setCode(digits.concat(Array(6 - digits.length).fill("")));
      if (digits.length === 6) {
        inputs.current[5]?.focus();
      } else {
        inputs.current[digits.length]?.focus();
      }
      return;
    }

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

  return (
    <View style={styles.codeContainer}>
      {code.map((digit, idx) => (
        <TextInput
          key={idx}
          ref={ref => { inputs.current[idx] = ref; }}
          value={digit}
          onChangeText={text => handleChange(text, idx)}
          keyboardType="number-pad"
          maxLength={1}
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
          onKeyPress={({ nativeEvent }) => {
            if (
              nativeEvent.key === "Backspace" &&
              code[idx] === "" &&
              idx > 0
            ) {
              const newCode = [...code];
              newCode[idx - 1] = "";
              setCode(newCode);
              inputs.current[idx - 1]?.focus();
            }
          }}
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