import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, GestureResponderEvent } from 'react-native';

export interface TouchableOptionProps {
	icon: React.ReactNode | (() => React.ReactNode);
	text: string | (() => string);
	onPress?: (event: GestureResponderEvent) => void;
}

export function TouchableOption({ icon, text, onPress }: TouchableOptionProps) {
	const renderIcon = () => (typeof icon === 'function' ? icon() : icon);
	const renderText = () => (typeof text === 'function' ? text() : text);
	return (
		<TouchableOpacity style={styles.option} onPress={onPress} activeOpacity={0.7}>
			<View style={styles.iconContainer}>{renderIcon()}</View>
			<Text style={styles.text}>{renderText()}</Text>
		</TouchableOpacity>
	);
}

const styles = StyleSheet.create({
	option: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		paddingHorizontal: 16,
	},
	iconContainer: {
		marginRight: 12,
		justifyContent: 'center',
		alignItems: 'center',
	},
	text: {
		fontSize: 16,
		color: '#fff',
	},
});
