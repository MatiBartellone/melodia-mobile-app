import React, { useRef, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";

const DEFAULT_ITEM_HEIGHT = 36;
const DEFAULT_VISIBLE_ITEMS = 3;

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
  itemHeight?: number;
  visibleItems?: number;
  width?: number;
  fontSize?: number;
};
const getItemStyle = (index: number, selectedIndex: number, fontSize: number) => {
  const base: any = { fontSize };
  if (index === selectedIndex) return [styles.itemTextSelected, base];
  if (index === selectedIndex - 1 || index === selectedIndex + 1) return [styles.itemTextSemi, base];
  return [styles.itemTextFaint, base];
};

const WheelPicker = ({ data, onSelect, initialIndex = 0, itemHeight = DEFAULT_ITEM_HEIGHT, visibleItems = DEFAULT_VISIBLE_ITEMS, width = 90, fontSize = 24 }: WheelPickerProps) => {
  const listRef = useRef<FlatList>(null);
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);

  const onScrollEnd = (e: any) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / itemHeight);
    setSelectedIndex(index);
    onSelect(data[index]);
  };

  return (
    <View style={[styles.wheelContainer, { height: itemHeight * visibleItems, width }]}> 
      {/* Línea superior - exactamente arriba del item central */}
      <View style={[styles.divider, { top: itemHeight }]} pointerEvents="none" />
      {/* Línea inferior - exactamente abajo del item central */}
      <View style={[styles.divider, { top: itemHeight * 2 }]} pointerEvents="none" />

      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(item, index) => index.toString()}
        showsVerticalScrollIndicator={false}
        snapToInterval={itemHeight}
        decelerationRate="fast"
  contentContainerStyle={{ paddingVertical: itemHeight }}
        onMomentumScrollEnd={onScrollEnd}
        // 👇 importante para arrancar en el índice deseado
        initialScrollIndex={initialIndex}
        getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
        renderItem={({ item, index }) => (
          <View style={[styles.item, { height: itemHeight, width }]}>
            <Text style={getItemStyle(index, selectedIndex, fontSize)}>{item}</Text>
          </View>
        )}
      />
      {/* Overlay para centrar la fila central */}
      <View style={[styles.centerHighlight, { top: itemHeight }]} pointerEvents="none" />
    </View>
  );
};

export default WheelPicker;

const styles = StyleSheet.create({
  wheelContainer: {
    height: DEFAULT_ITEM_HEIGHT * DEFAULT_VISIBLE_ITEMS,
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
    fontSize: 16,
    color: "#fff",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  itemTextSemi: {
    fontSize: 14,
    color: "rgba(179,179,179,0.5)",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  itemTextFaint: {
    fontSize: 14,
    color: "rgba(179,179,179,0.3)",
    fontFamily: "CircularStd-Book",
    textAlign: "center",
  },
  divider: {
    position: "absolute",
    left: "50%",
    marginLeft: -28,
    width: 56,
    height: 1,
    backgroundColor:"rgba(179,179,179,0.6)",
    top: DEFAULT_ITEM_HEIGHT,
    zIndex: 3,
    borderRadius: 1,
    opacity: 0.9,
  },
  centerHighlight: {
    position: "absolute",
    height: DEFAULT_ITEM_HEIGHT,
    width: "100%",
    borderTopWidth: 0,
    borderBottomWidth: 0,
    zIndex: 4,
  },
});
