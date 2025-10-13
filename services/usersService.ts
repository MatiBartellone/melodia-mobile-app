import fetchWithAuth from "@/utils/fetchWithAuth";
import { PublicUser } from "@/types/user";
const USERS_BASE = process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "";

export const searchUsers = async (query: string, page = 1, pageSize = 20,) => {
  const params = new URLSearchParams({ query, page: String(page), page_size: String(pageSize), role: "artist" });
  const res = await fetchWithAuth(`${USERS_BASE}/users/search?${params.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw { status: res.status, ...err };
  }
  return res.json();
};

export const visualizeUser = async (userId: string) : Promise<PublicUser> => {
  
  const res = await fetchWithAuth(`${USERS_BASE}/users/visualize/user/${userId}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw { status: res.status, ...err };
  }
  let data = await res.json();
  data.id = userId;
  return data;
};

export default { searchUsers};
