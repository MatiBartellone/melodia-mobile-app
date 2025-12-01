import { View, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import SearchBar from "@/components/SearchBar";
import CatalogSearchResults from "@/components/playlist/playlistDetail/CatalogSearchResults";
import RecommendedSongs from "@/components/playlist/playlistDetail/RecommendedSongs";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";
import { SearchItem } from "@/features/search";
import { Song } from "@/types/song";

interface AddSongSlidePanelProps {
  visible: boolean;
  setSlidePanelVisible: (visible: boolean) => void;
  showSearchView: boolean;
  setShowSearchView: (visible: boolean) => void;
  query: string;
  setQuery: (value: string) => void;
  results: SearchItem[];
  loadingSearch: boolean;
  errorSearch: string | null;
  handleResultPress: (item: SearchItem) => void;
  recommendations?: Song[];
  loadingRecommendations?: boolean;
  errorRecommendations?: string | null;
  handleRecommendationPress?: (song: Song) => void;
  showRecommendations?: boolean;
}

export default function AddSongSlidePanel({
  visible,
  setSlidePanelVisible,
  showSearchView,
  setShowSearchView,
  query,
  setQuery,
  results,
  loadingSearch,
  errorSearch,
  handleResultPress,
  recommendations = [],
  loadingRecommendations = false,
  errorRecommendations = null,
  handleRecommendationPress = () => {},
  showRecommendations = false,
}: AddSongSlidePanelProps) {
  return (
    <SlidePanel
      visible={visible}
      onClose={() => {
        setSlidePanelVisible(false);
        setShowSearchView(false);
      }}
      direction="bottom"
    >
      <View>
        <AppText style={styles.title}>Agregar canción</AppText>
        <SearchBar
          value={query}
          placeholder="Buscar canciones"
          editable={false}
          onPress={() => setShowSearchView(true)}
        />
      </View>

      {!showSearchView && showRecommendations && (
        <RecommendedSongs
          songs={recommendations}
          onPressSong={handleRecommendationPress}
          loading={loadingRecommendations}
          error={errorRecommendations}
        />
      )}

      {showSearchView && (
        <View style={styles.searchOverlay}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setShowSearchView(false)}
          >
            <AppText style={{ color: "#fff", fontSize: 25 }}>x</AppText>
          </TouchableOpacity>

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar canciones"
            autoFocus
            editable
          />

          <CatalogSearchResults
            results={results}
            onPressItem={handleResultPress}
            loading={loadingSearch}
            error={errorSearch}
          />
        </View>
      )}
    </SlidePanel>
  );
}

const styles = StyleSheet.create({
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    marginTop: 16,
    fontWeight: "600",
    textAlign: "center",
    paddingBottom: 16,
  },
  searchOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0008",
    padding: 16,
  },
  closeBtn: {
    marginTop: 16,
    alignSelf: "flex-start",
    backgroundColor: "transparent",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
