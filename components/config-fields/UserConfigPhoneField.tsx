import React, { useState, useRef, useEffect } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Pressable,
} from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";

const { width } = Dimensions.get("window");

interface PhoneInputProps {
  label: string;
  value: string;
  onChange: (formattedPhone: string, rawPhone: string) => void;
  error?: string;
}

// Algunos códigos de países
const COUNTRY_CODES = [
  { code: "+54", country: "AR", flag: "🇦🇷", pattern: "## ####-####" },
  { code: "+1", country: "US", flag: "🇺🇸", pattern: "### ###-####" },
  { code: "+55", country: "BR", flag: "🇧🇷", pattern: "## #####-####" },
  { code: "+52", country: "MX", flag: "🇲🇽", pattern: "## ####-####" },
  { code: "+34", country: "ES", flag: "🇪🇸", pattern: "### ###-###" },
];

export default function PhoneInput({
  label,
  value,
  onChange,
  error,
}: PhoneInputProps) {
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const inputRef = useRef<TextInput>(null);

  // Extract country code and phone number from value
  React.useEffect(() => {
    if (value) {
      const country = COUNTRY_CODES.find((c) => value.startsWith(c.code));
      if (country) {
        setSelectedCountry(country);
        setPhoneNumber(value.replace(country.code + " ", ""));
      } else {
        setPhoneNumber(value);
      }
    }
  }, [value]);

  const formatPhoneNumber = (input: string, pattern: string) => {
    const numbers = input.replace(/\D/g, "");
    let formatted = "";
    let numberIndex = 0;

    for (let i = 0; i < pattern.length && numberIndex < numbers.length; i++) {
      if (pattern[i] === "#") {
        formatted += numbers[numberIndex];
        numberIndex++;
      } else {
        formatted += pattern[i];
      }
    }

    return formatted;
  };

  const isValidPhoneLength = (phone: string, pattern: string) => {
    const expectedDigits = pattern.split("#").length - 1;
    const actualDigits = phone.replace(/\D/g, "").length;
    return actualDigits >= expectedDigits;
  };

  const handlePhoneChange = (input: string) => {
    const formatted = formatPhoneNumber(input, selectedCountry.pattern);
    setPhoneNumber(formatted);

    if (formatted.trim() === "") {
      onChange("", "");
    } else {
      const fullPhone = `${selectedCountry.code} ${formatted}`;
      const rawNumbers = input.replace(/\D/g, "");
      onChange(fullPhone, rawNumbers);
    }
  };

  const handleCountrySelect = (country: (typeof COUNTRY_CODES)[0]) => {
    setSelectedCountry(country);
    setShowCountryPicker(false);

    if (phoneNumber.trim() === "") {
      onChange("", "");
      return;
    }

    const formatted = formatPhoneNumber(
      phoneNumber.replace(/\D/g, ""),
      country.pattern
    );
    setPhoneNumber(formatted);

    const fullPhone = `${country.code} ${formatted}`;
    const rawNumbers = phoneNumber.replace(/\D/g, "");

    onChange(fullPhone, rawNumbers);
  };

  return (
    <View style={styles.container}>
      <View style={styles.divider} />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <AppText weight="bold" style={styles.label}>
            {label}
          </AppText>
          <View style={styles.editableBox}>
            <View style={styles.inputContainer}>
              {/* Country Code Selector */}
              <TouchableOpacity
                style={styles.countrySelector}
                onPress={() => setShowCountryPicker(!showCountryPicker)}
              >
                <AppText style={styles.flag}>{selectedCountry.flag}</AppText>
                <AppText style={styles.countryCode}>
                  {selectedCountry.code}
                </AppText>
                <AppText style={styles.arrow}>▼</AppText>
              </TouchableOpacity>

              {/* Phone Number Input */}
              <TextInput
                ref={inputRef}
                style={styles.phoneInput}
                value={phoneNumber}
                onChangeText={handlePhoneChange}
                placeholder={selectedCountry.pattern.replace(/#/g, "0")}
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="phone-pad"
                maxLength={selectedCountry.pattern.length}
                selectionColor={COLORS.secondary}
              />
            </View>

            {/* Country Picker Dropdown */}
            {showCountryPicker && (
              <View style={styles.dropdown}>
                {COUNTRY_CODES.map((country) => (
                  <TouchableOpacity
                    key={country.code}
                    style={styles.countryOption}
                    onPress={() => handleCountrySelect(country)}
                  >
                    <AppText style={styles.flag}>{country.flag}</AppText>
                    <AppText style={styles.countryName}>
                      {country.country}
                    </AppText>
                    <AppText style={styles.countryCode}>{country.code}</AppText>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    alignSelf: "center",
    marginBottom: 24,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.textSecondary,
    width: "100%",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 2,
  },
  value: {
    color: COLORS.textSecondary,
    fontSize: 15,
    marginTop: 2,
  },
  editBtn: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    marginLeft: 10,
  },
  editBtnText: {
    color: COLORS.textSecondary,
    fontSize: 15,
  },
  editableBox: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 5,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  countrySelector: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginRight: 8,
    minWidth: 70,
  },
  flag: {
    fontSize: 14,
    marginRight: 4,
  },
  countryCode: {
    color: COLORS.textPrimary,
    fontSize: 14,
    marginRight: 4,
    fontFamily: "CircularStd-Book",
  },
  arrow: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  phoneInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 15,
    paddingVertical: 4,
    paddingHorizontal: 0,
    fontFamily: "CircularStd-Book",
  },
  dropdown: {
    position: "absolute",
    top: 45,
    left: 0,
    right: 0,
    backgroundColor: "#181818",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    zIndex: 1000,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  countryOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  countryName: {
    flex: 1,
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
  helperText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
});
