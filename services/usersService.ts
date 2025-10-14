import fetchWithAuth from "@/utils/fetchWithAuth";

const USERS_BASE = process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "";

export const searchUsers = async (query: string, page = 1, pageSize = 20) => {
  const params = new URLSearchParams({
    query,
    page: String(page),
    page_size: String(pageSize),
    role: "artist",
  });
  const res = await fetchWithAuth(
    `${USERS_BASE}/users/search?${params.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw { status: res.status, ...err };
  }
  return res.json();
};

export async function fetchUserById(userId: string) {
  try {
    // Intentar como artista
    const url = `${USERS_BASE}/users/artist/${userId}`;
    const res = await fetchWithAuth(url);
    const text = await res.text().catch(() => null);

    if (res.ok) {
      let parsed: any = null;
      try {
        parsed = text ? JSON.parse(text) : {};
      } catch (e) {
        parsed = {};
      }

      return {
        ...parsed,
        role: "artist",
      };
    } else {
      // Intentar como listener
      const listenerUrl = `${USERS_BASE}/users/${userId}/profile`;
      const listenerRes = await fetchWithAuth(listenerUrl);
      const listenerText = await listenerRes.text().catch(() => null);

      if (listenerRes.ok) {
        let parsed: any = null;
        try {
          parsed = listenerText ? JSON.parse(listenerText) : {};
        } catch (e) {
          parsed = {};
        }

        return {
          ...parsed,
          role: "listener",
        };
      }
    }
    throw new Error("Usuario no encontrado");
  } catch (error) {
    throw error;
  }
}

export default { searchUsers, fetchUserById };
