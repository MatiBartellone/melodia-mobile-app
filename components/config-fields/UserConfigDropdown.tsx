import React, { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Pressable,
  ScrollView,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

type Option = {
  label: string;
  value: string;
};

type Props = {
  label: string;
  value: string;
  options: Option[];
  onChange: (newValue: string) => void;
  disabled?: boolean;
  style?: any;
};

export default function UserConfigDropdown({
  label,
  value,
  options,
  onChange,
  disabled = false,
  style,
}: Props) {
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const selected = options.find((opt) => opt.value === value);

  // Cierra el dropdown si se toca fuera
  const handleOutsidePress = () => {
    if (dropdownVisible) setDropdownVisible(false);
  };

  return (
    <Pressable style={styles.container} onPress={handleOutsidePress}>
      <View>
        <AppText weight="bold" style={styles.label}>
          {label}
        </AppText>
        <TouchableOpacity
          style={[
            styles.editableBox,
            disabled && { opacity: 0.5, backgroundColor: "#222" },
            style,
          ]}
          onPress={() => {
            if (!disabled) setDropdownVisible((v) => !v);
          }}
          activeOpacity={disabled ? 1 : 0.8}
          disabled={disabled}
        >
          <AppText style={styles.value}>
            {selected ? selected.label : ""}
          </AppText>
          <Feather
            name={dropdownVisible ? "chevron-up" : "chevron-down"}
            size={20}
            color={COLORS.textSecondary}
            style={{ marginLeft: 8 }}
          />
        </TouchableOpacity>
        {dropdownVisible && (
          <View style={styles.dropdown}>
            <ScrollView>
              {options.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  style={styles.option}
                  onPress={() => {
                    onChange(item.value);
                    setDropdownVisible(false);
                  }}
                >
                  <AppText style={styles.optionText}>{item.label}</AppText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    alignSelf: "center",
    marginBottom: 24,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 2,
  },
  editableBox: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 5,
  },
  value: {
    color: COLORS.textSecondary,
    fontSize: 15,
    flex: 1,
  },
  dropdown: {
    backgroundColor: "#181818",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    marginTop: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
    maxHeight: "100%",
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  optionText: {
    color: COLORS.textPrimary,
    fontSize: 16,
  },
});
