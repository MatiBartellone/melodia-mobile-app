import React, { useRef, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";

const ITEM_HEIGHT = 48;
const VISIBLE_ITEMS = 3;

const days = Array.from({ length: 31 }, (_, i) =>
  (i + 1).toString().padStart(2, "0")
);
const months = [
  "ene.",
  "feb.",
  "mar.",
  "abr.",
  "may.",
  "jun.",
  "jul.",
  "ago.",
  "sep.",
  "oct.",
  "nov.",
  "dic.",
];
const years = Array.from({ length: 100 }, (_, i) =>
  (2025 - i).toString()
).reverse();

type WheelPickerProps = {
  data: string[];
  onSelect: (value: string) => void;
  initialIndex?: number;
};

const getItemStyle = (index: number, selectedIndex: number) => {
  if (index === selectedIndex) {
    return styles.itemTextSelected;
  }
  if (index === selectedIndex - 1 || index === selectedIndex + 1) {
    return styles.itemTextSemi;
  }
  return styles.itemTextFaint;
};

const WheelPicker = ({
  data,
  onSelect,
  initialIndex = 0,
}: WheelPickerProps) => {
  const listRef = useRef<FlatList>(null);
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);

  const onScrollEnd = (e: any) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    setSelectedIndex(index);
    onSelect(data[index]);
  };

  return (
    <View style={styles.wheelContainer}>
      {/* Línea superior */}
      <View style={styles.divider} pointerEvents="none" />
      {/* Línea inferior */}
      <View
        style={[styles.divider, { top: ITEM_HEIGHT * 2 }]}
        pointerEvents="none"
      />

      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(item, index) => index.toString()}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        contentContainerStyle={{
          paddingVertical: ITEM_HEIGHT,
        }}
        onMomentumScrollEnd={onScrollEnd}
        // 👇 importante para arrancar en el índice deseado
        initialScrollIndex={initialIndex}
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        renderItem={({ item, index }) => (
          <View style={[styles.item, { height: ITEM_HEIGHT }]}>
            <Text style={getItemStyle(index, selectedIndex)}>{item}</Text>
          </View>
        )}
      />
      {/* Overlay para centrar la fila central */}
      <View style={styles.centerHighlight} pointerEvents="none" />
    </View>
  );
};

export default WheelPicker;

const styles = StyleSheet.create({
  wheelContainer: {
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    width: 90,
    position: "relative",
    overflow: "hidden",
    marginHorizontal: 4,
  },
  item: {
    justifyContent: "center",
    alignItems: "center",
  },
  itemTextSelected: {
    fontSize: 24,
    color: "#fff",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  itemTextSemi: {
    fontSize: 24,
    color: "rgba(179,179,179,0.3)",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  itemTextFaint: {
    fontSize: 24,
    color: "rgba(179,179,179,0.3)",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  divider: {
    position: "absolute",
    left: "50%",
    marginLeft: -35,
    width: 70,
    height: 2,
    backgroundColor:"rgba(179,179,179,0.8)",
    top: ITEM_HEIGHT,
    zIndex: 3,
    borderRadius: 1,
    opacity: 0.7,
  },
  centerHighlight: {
    position: "absolute",
    top: ITEM_HEIGHT,
    height: ITEM_HEIGHT,
    width: "100%",
    borderTopWidth: 0,
    borderBottomWidth: 0,
    zIndex: 4,
  },
});
