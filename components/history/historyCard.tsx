import React from "react";
import { View, StyleSheet } from "react-native";
import AppText from "../AppText";
import { HistoryItem } from "@/services/playbackService";
import HistorySongItem from "./historySong";
import { COLORS } from "@/constants/colors";

type Props = {
	item: HistoryItem;
	onSongHistoryPress: (item: HistoryItem) => void;
	onSongHistoryOptionsPress: (item: HistoryItem) => void;
};

function msToMinSec(ms: number) {
	const min = Math.floor(ms / 60000);
	const sec = Math.floor((ms % 60000) / 1000);
	return `${min}:${sec.toString().padStart(2, "0")}`;
}

export default function HistoryCard({ item, onSongHistoryPress, onSongHistoryOptionsPress }: Props) {
	const source = item.listened_from_name || "Desconocido";
	const listened = msToMinSec(item.listened_for_ms);
	const total = msToMinSec(item.song.duration_ms);
	return (
		<View style={styles.card}>
			<View style={styles.metaRow}>
				<AppText style={styles.metaText}>Origen: {source}</AppText>
			</View>
			<View style={styles.progressRow}>
				<AppText style={styles.progressText}>Reproducido: {listened} / {total}</AppText>
			</View>
			<HistorySongItem
				item={item}
				onSongHistoryPress={onSongHistoryPress}
				onSongHistoryOptionsPress={onSongHistoryOptionsPress}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		backgroundColor: '#000000ff',
		borderRadius: 12,
		padding: 10,
		marginBottom: 10,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.15,
		shadowRadius: 4,
		elevation: 2,
	},
	metaRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 4,
	},
	metaText: {
		color: COLORS.textSecondary,
		fontSize: 12,
	},
	progressRow: {
		marginBottom: 8,
	},
	progressText: {
		color: COLORS.textSecondary,
		fontSize: 12,
	},
});
