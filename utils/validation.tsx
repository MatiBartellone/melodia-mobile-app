import { confirmButtonStyles } from "react-native-modal-datetime-picker";

export function isValidUsernameArtist(username: string) {
  // Permite espacios
  return /^[a-zA-Z0-9_.\- ]{3,20}$/.test(username);
}

export function isValidUsernameListener(username: string) {
  return /^[a-zA-Z0-9_.\-]{3,20}$/.test(username);
}

export function isValidName(name: string) {
  return /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(name.trim()) && name.trim().length > 0;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPassword(password: string) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password);
}

export const isValidPhone = (phone: string): boolean => {
  console.log("Validating phone:", phone);
  if (!phone || phone.trim() === '') return true; // Campo opcional
  
  // Check if it starts with + and has country code
  if (!phone.startsWith('+')) return false;
  
  // Country-specific validation with exact patterns
  if (phone.startsWith('+54')) { // Argentina: +54 ## ####-####
    // Remover código de país y espacios/guiones
    const phoneBody = phone.replace('+54 ', '');
    // Verificar patrón exacto: ## ####-####
    const argPattern = /^\d{2} \d{4}-\d{4}$/;
    return argPattern.test(phoneBody);
  }
  
  if (phone.startsWith('+1')) { // US/Canada: +1 ### ###-####
    const phoneBody = phone.replace('+1 ', '');
    const usPattern = /^\d{3} \d{3}-\d{4}$/;
    return usPattern.test(phoneBody);
  }
  
  if (phone.startsWith('+55')) { // Brasil: +55 ## #####-####
    const phoneBody = phone.replace('+55 ', '');
    const brPattern = /^\d{2} \d{5}-\d{4}$/;
    return brPattern.test(phoneBody);
  }
  
  if (phone.startsWith('+52')) { // México: +52 ## ####-####
    const phoneBody = phone.replace('+52 ', '');
    const mxPattern = /^\d{2} \d{4}-\d{4}$/;
    return mxPattern.test(phoneBody);
  }
  
  if (phone.startsWith('+34')) { // España: +34 ### ###-###
    const phoneBody = phone.replace('+34 ', '');
    const esPattern = /^\d{3} \d{3}-\d{3}$/;
    return esPattern.test(phoneBody);
  }
  
  const numbers = phone.replace(/\D/g, '');
  return numbers.length >= 8 && numbers.length <= 15;
};