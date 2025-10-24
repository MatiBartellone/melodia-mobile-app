import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';

// 1. Definimos las Props que el componente recibirá
interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string; 
  cancelText?: string;  
  onConfirm: () => void;
  onCancel: () => void;  
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  title,
  message,
  confirmText = "Sí",     
  cancelText = "No",      
  onConfirm,
  onCancel,
}) => {

  const handleConfirm = () => {
    onConfirm();
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onCancel} 
    >
      <Pressable style={styles.modalOverlay} onPress={onCancel}>
        
        <Pressable style={styles.modalView}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalText}>{message}</Text>

          <View style={styles.buttonContainer}>
            <Pressable
              style={[styles.button, styles.buttonCancel]}
              onPress={onCancel}
            >
              <Text style={styles.textStyleCancel}>{cancelText}</Text>
            </Pressable>
            
            <Pressable
              style={[styles.button, styles.buttonConfirm]}
              onPress={handleConfirm}
            >
              <Text style={styles.textStyleConfirm}>{confirmText}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// 5. Estilos
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '85%'
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: "center"
  },
  modalText: {
    fontSize: 16,
    marginBottom: 25,
    textAlign: "center"
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%'
  },
  button: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    elevation: 2,
    flex: 1,
    marginHorizontal: 8,
  },
  buttonCancel: {
    backgroundColor: "#f0f0f0",
  },
  buttonConfirm: {
    backgroundColor: "#2196F3",
  },
  textStyleCancel: {
    color: "#333",
    fontWeight: "bold",
    textAlign: "center"
  },
  textStyleConfirm: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center"
  }
});

export default ConfirmationModal;