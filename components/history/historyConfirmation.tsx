import React from 'react';
import { Modal, View, Pressable, StyleSheet, Image } from 'react-native';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface ConfirmationModalProps {
  visible: boolean;
  coverUrl: string;
  songTitle: string;
  artistName: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  onRequestClose?: () => void;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  coverUrl,
  songTitle,
  artistName,
  confirmText = 'Reanudar',
  cancelText = 'Empezar',
  onConfirm,
  onCancel,
  onRequestClose,
}) => {
  const handleOverlayPress = () => {
    if (onRequestClose) onRequestClose();
  };
  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onRequestClose || onCancel}
    >
      <Pressable style={styles.modalOverlay} onPress={handleOverlayPress}>
        <Pressable style={styles.modalView} onPress={() => {}}>
          <View style={styles.infoRow}>
            {coverUrl ? (
              <Image
                source={{ uri: coverUrl }}
                style={styles.cover}
                resizeMode="cover"
              />
            ) : null}
            <View style={styles.infoTextCol}>
              <AppText weight="bold" style={styles.songTitle}>{songTitle}</AppText>
              <AppText style={styles.artistName}>{artistName}</AppText>
            </View>
          </View>
          <View style={styles.buttonContainer}>
            <Pressable
              style={[styles.button, styles.buttonConfirm]}
              onPress={onConfirm}
            >
              <AppText style={styles.textStyleConfirm}>{confirmText}</AppText>
            </Pressable>
            <Pressable
              style={[styles.button, styles.buttonCancel]}
              onPress={onCancel}
            >
              <AppText style={styles.textStyleCancel}>{cancelText}</AppText>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    margin: 0,
    backgroundColor: '#0f0127ff',
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
    width: '85%',
    borderWidth: 0.5,
    borderColor: COLORS.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    width: '100%',
    gap: 18,
  },
  infoTextCol: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    minWidth: 0,
  },
  cover: {
    width: 70,
    height: 70,
    borderRadius: 10,
    backgroundColor: COLORS.textSecondary,
  },
  songTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'left',
    flexShrink: 1,
  },
  artistName: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'left',
    flexShrink: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 0,
    flex: 1,
    marginHorizontal: 0,
    alignItems: 'center',
  },
  buttonCancel: {
    backgroundColor: '#2c0c64ff',
    borderWidth: 0.5,
    borderColor: COLORS.textSecondary,
  },
  buttonConfirm: {
    backgroundColor: '#2c0c64ff',
    borderWidth: 0.5,
    borderColor: COLORS.textSecondary,
  },
  textStyleCancel: {
    color:  '#fff',
    fontWeight: '600',
    fontSize: 16,
    textAlign: 'center',
  },
  textStyleConfirm: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default ConfirmationModal;