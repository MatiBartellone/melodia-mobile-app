import fetchWithAuth from "@/utils/fetchWithAuth";

const USERS_BASE = process.env.EXPO_PUBLIC_USERS_SERVICE_URL + "/users";
type Opts = { signal?: AbortSignal };

const usersService = {
  async searchUsers(query: string, page = 1, page_size = 10, opts?: Opts) {
    const params = new URLSearchParams({ query, page: String(page), page_size: String(page_size) });
    const url = `${USERS_BASE}/search?${params.toString()}`;
    const res = await fetchWithAuth(url, { signal: opts?.signal });
    if (!res.ok) {
      console.error('Error fetching users:', res.status, await res.text());
      return null;
    }
    return res.json();
  },

  async followUser(userId: string): Promise<string | null> {
    const url = `${USERS_BASE}/${userId}/follow`;
    const res = await fetchWithAuth(url, { method: 'POST' });
    if (!res.ok) {
      console.error('Error following user:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data.message;
  },

  async getFollowers(userId: string) {
    const url = `${USERS_BASE}/${userId}/followers`;
    const res = await fetchWithAuth(url);
    if (!res.ok) {
      console.error('Error fetching followers:', res.status, await res.text());
      return [];
    }
    return await res.json();
  },

  async getFollowing(userId: string) {
    const url = `${USERS_BASE}/${userId}/following`;
    const res = await fetchWithAuth(url);
    if (!res.ok) {
      console.error('Error fetching following:', res.status, await res.text());
      return [];
    }
    return await res.json();
  }
};

export default usersService;