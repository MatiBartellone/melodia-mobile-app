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