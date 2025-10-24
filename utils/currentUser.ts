let _currentUserId: string | null = null;

export function setCurrentUserId(id: string | null) {
  _currentUserId = id;
}

export function getCurrentUserId(): string | null {
  return _currentUserId;
}

export default {
  setCurrentUserId,
  getCurrentUserId,
};
