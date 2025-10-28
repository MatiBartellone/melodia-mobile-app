import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet } from 'react-native';

interface SearchTabsHistoryProps {
	tabs: string[];
	initialIndex?: number;
	onChange?: (selected: string, index: number) => void;
}

export function SearchTabsHistory({ tabs, initialIndex = 0, onChange }: SearchTabsHistoryProps) {
	const [selected, setSelected] = useState(initialIndex);

	const handlePress = (tab: string, idx: number) => {
		setSelected(idx);
		if (onChange) onChange(tab, idx);
	};

	return (
		<View>
			<ScrollView horizontal showsHorizontalScrollIndicator={false}>
				{tabs.map((tab, idx) => (
					<TouchableOpacity
						key={tab}
						onPress={() => handlePress(tab, idx)}
						style={[styles.tab, selected === idx && styles.active]}
					>
						<Text style={{ color: '#fff', fontWeight: 'normal' }}>{tab}</Text>
					</TouchableOpacity>
				))}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	tab: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		marginRight: 6,
		borderRadius: 20,
		backgroundColor: '#353535',
	},
	active: {
		backgroundColor: '#7b48d2ff',
	},
});
