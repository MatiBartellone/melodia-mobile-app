import React, { useRef, useState, useCallback } from "react";
import SearchBar from "../SearchBar";
import { View, StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import { SearchTabsHistory } from "./searchTabsHistory";

const TAB_MAP: Record<string, string> = {
  "Todo": "",
  "Canciones": "title",
  "Artistas": "artist",
  "Colecciones": "collection",
};

interface SearchViewHistoryProps {
  onSearch: (filters: Record<string, string>) => void;
}

export function SearchViewHistory({ onSearch }: SearchViewHistoryProps) {
  const [searchText, setSearchText] = useState("");
  const [selectedTab, setSelectedTab] = useState("Todo");
  const debounceTimeout = useRef<any>(null);

  const handleChangeText = useCallback((text: string) => {
    setSearchText(text);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      const key = TAB_MAP[selectedTab];
      if (!key) {
        onSearch({ search: text });
      } else {
        onSearch({ [key]: text });
      }
    }, 1000);
  }, [onSearch, selectedTab]);

  const handleTabChange = useCallback((tab: string) => {
    setSelectedTab(tab);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    const key = TAB_MAP[tab];
    if (!key) {
      onSearch({ search: searchText });
    } else {
      onSearch({ [key]: searchText });
    }
  }, [onSearch, searchText]);

  return (
    <View style={styles.searchContainer}>
      <SearchBar
        placeholder="Buscar en el historial..."
        onChangeText={handleChangeText}
        value={searchText}
        style={styles.searchBar}
      />
      <SearchTabsHistory
        tabs={["Todo", "Canciones", "Artistas", "Colecciones"]}
        onChange={handleTabChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 20,
  },
  searchBar: {
    marginHorizontal: 0,
    marginBottom: 12,
  }
});
