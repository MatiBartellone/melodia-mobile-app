import React from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Animated, Dimensions, PanResponder } from 'react-native';
import { Feather, MaterialIcons, Ionicons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Props {
    isVisible: boolean;
    onClose: () => void;
    onGoToArtist?: () => void;
    onAddToPlaylist?: () => void;
    onShare?: () => void;
    autoplayEnabled?: boolean;
    onToggleAutoplay?: () => void;
}

export default function PlayerOptionsMenu({
    isVisible,
    onClose,
    onGoToArtist,
    onAddToPlaylist,
    onShare,
    autoplayEnabled,
    onToggleAutoplay,
}: Props) {
    const insets = useSafeAreaInsets();
    const slideAnimation = React.useRef(new Animated.Value(SCREEN_HEIGHT)).current;

    React.useEffect(() => {
        if (isVisible) {
            Animated.timing(slideAnimation, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(slideAnimation, {
                toValue: SCREEN_HEIGHT,
                duration: 250,
                useNativeDriver: true,
            }).start();
        }
    }, [isVisible, slideAnimation]);

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gesture) => {
                return gesture.dy > 5;
            },
            onPanResponderMove: (_, gesture) => {
                if (gesture.dy > 0) {
                    slideAnimation.setValue(gesture.dy);
                }
            },
            onPanResponderRelease: (_, gesture) => {
                if (gesture.dy > 100) {
                    onClose();
                } else {
                    Animated.spring(slideAnimation, {
                        toValue: 0,
                        useNativeDriver: true,
                    }).start();
                }
            },
        })
    ).current;

    const renderOption = (icon: any, text: string, onPress?: () => void, color: string = "#fff") => (
        <TouchableOpacity style={styles.optionRow} onPress={() => {
            if (onPress) {
                onPress();
                onClose();
            }
        }}>
            <View style={styles.iconContainer}>
                {icon}
            </View>
            <AppText style={[styles.optionText, { color }]}>{text}</AppText>
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={isVisible}
            transparent={true}
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
                <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
                <Animated.View
                    style={[
                        styles.animatedContainer,
                        {
                            transform: [{ translateY: slideAnimation }],
                            paddingBottom: insets.bottom,
                        },
                    ]}
                    {...panResponder.panHandlers}
                >
                    <LinearGradient
                        colors={['#3b1f50', '#1a1a2e']}
                        style={styles.container}
                    >
                        <View style={styles.header} pointerEvents="none">
                            <View style={styles.handle} />
                        </View>

                        <View style={styles.optionsContainer}>
                            {renderOption(
                                <Feather name="user" size={24} color="#fff" />,
                                "Ir al artista",
                                onGoToArtist
                            )}
                            {renderOption(
                                <MaterialIcons name="playlist-add" size={24} color="#fff" />,
                                "Agregar a playlist",
                                onAddToPlaylist
                            )}
                            {renderOption(
                                <Feather name="share-2" size={24} color="#fff" />,
                                "Compartir",
                                onShare
                            )}
                            {renderOption(
                                <Ionicons name={autoplayEnabled ? "sparkles-sharp" : "sparkles-outline"} size={24} color="#fff" />,
                                autoplayEnabled ? "Desactivar Autoplay" : "Activar Autoplay",
                                onToggleAutoplay
                            )}
                        </View>


                    </LinearGradient>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    animatedContainer: {
        backgroundColor: '#1a1a2e',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
    },
    container: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
        paddingVertical: 10,
        backgroundColor: 'transparent',
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: '#ffffff40',
        borderRadius: 2,
    },
    optionsContainer: {
        marginBottom: 20,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
    },
    iconContainer: {
        width: 40,
        alignItems: 'center',
        marginRight: 16,
    },
    optionText: {
        fontSize: 16,
        color: '#fff',
    },

});
