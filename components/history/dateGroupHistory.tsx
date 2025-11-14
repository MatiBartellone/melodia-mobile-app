import React from "react";
import { View, StyleSheet } from "react-native";
import AppText from "../AppText";
import { HistoryItem } from "@/services/playbackService";
import HistoryCard from "./historyCard";
import { COLORS } from "@/constants/colors";

type Props = {
	items: HistoryItem[];
	onSongHistoryPress: (item: HistoryItem) => void;
	onSongHistoryOptionsPress: (item: HistoryItem) => void;
};

function formatDate(dateStr: string) {
	const [year, month, day] = dateStr.split('-').map(Number);
	const date = new Date(year, month - 1, day);
	return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function groupByDate(items: HistoryItem[]) {
	return items.reduce((acc, item) => {
		const d = new Date(item.played_at);
		const dateKey = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
		if (!acc[dateKey]) acc[dateKey] = [];
		acc[dateKey].push(item);
		return acc;
	}, {} as Record<string, HistoryItem[]>);
}

export default function DateGroupHistory({ items, onSongHistoryPress, onSongHistoryOptionsPress }: Props) {
	const grouped = groupByDate(items);
	const dateKeys = Object.keys(grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
	return (
		<>
			{dateKeys.map(date => (
				<View style={styles.group} key={date}>
					<AppText style={styles.date}>{formatDate(date)}</AppText>
					<View>
						{grouped[date].map((item, idx) => (
							<HistoryCard
								key={`${item.song.song_id}-${item.played_at}-${idx}`}
								item={item}
								onSongHistoryPress={onSongHistoryPress}
								onSongHistoryOptionsPress={onSongHistoryOptionsPress}
							/>
						))}
					</View>
				</View>
			))}
		</>
	);
}

const styles = StyleSheet.create({
	group: {
		marginBottom: 24,
	},
	date: {
		color: COLORS.textPrimary,
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 8,
		marginLeft: 2,
	},
});
