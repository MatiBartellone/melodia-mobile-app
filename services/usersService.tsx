import { PublicUser, User } from "@/types/user";
import fetchWithAuth from "@/utils/fetchWithAuth";

const USERS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users";
type Opts = { signal?: AbortSignal };

export const usersService = {
  async searchUsers(query: string, page = 1, page_size = 10, opts?: Opts, type: "artist" | "listener" | "all" = "artist") {
    const params = new URLSearchParams({
      q: query,
      page: String(page),
      page_size: String(page_size),
      type: type,
    });
    // Use Search Service endpoint
    const SEARCH_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/search/search";
    const url = `${SEARCH_BASE}?${params.toString()}`;
    const res = await fetchWithAuth(url, { signal: opts?.signal });
    if (!res.ok) {
      console.error("Error fetching users:", res.status, await res.text());
      return null;
    }
    const data = await res.json();

    // Map SearchResponse to expected format
    // SearchItem.title corresponds to username/name
    const users = data.results.map((item: any) => ({
      id: item.id,
      username: item.title,
      profile_photo: item.image_url
    }));

    return { users };
  },

  async followUser(userId: string): Promise<string | null> {
    const url = `${USERS_BASE}/me/following/${userId}`;
    const res = await fetchWithAuth(url, { method: "PUT" });
    if (!res.ok) {
      console.error("Error following user:", res.status, await res.text());
      return null;
    }

    const data = await res.json();
    return data.message;
  },

  async getPublicUser(userId: string): Promise<PublicUser> {
    const res = await fetchWithAuth(`${USERS_BASE}/${userId}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw { status: res.status, ...err };
    }
    let data = await res.json();
    data.id = userId;
    return data;
  },

  async getMyProfile(): Promise<User> {
    const res = await fetchWithAuth(`${USERS_BASE}/me`);
    if (!res.ok) {
      console.error("Error fetching my profile:", res.status, await res.text());
      const err = await res.json().catch(() => ({}));
      throw { status: res.status, ...err };
    }
    let data = await res.json();
    return data;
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

  async getFollowing(userId: string, type?: string) {
    const params = new URLSearchParams();
    if (type) {
      params.append('type', type);
    }
    const queryString = params.toString();
    const url = `${USERS_BASE}/${userId}/following${queryString ? `?${queryString}` : ''}`;
    const res = await fetchWithAuth(url);
    if (!res.ok) {
      console.error('Error fetching following:', res.status, await res.text());
      return [];
    }
    return await res.json();
  },

  async listArtists(page = 1, pageSize = 10, opts?: Opts) {
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      const url = `${USERS_BASE}/artist?${params.toString()}`;
      const res = await fetchWithAuth(url, { signal: opts?.signal });
      if (!res.ok) {
        console.error("Error fetching artists:", res.status, await res.text());
        return null;
      }
      return await res.json();
    } catch (error) {
      console.error("Error in listArtists:", error);
      return null;
    }
  },

  async fetchUserById(userId: string) {
    try {
      const url = `${USERS_BASE}/${userId}`;
      const res = await fetchWithAuth(url);
      const text = await res.text().catch(() => null);

      if (!res.ok) {
        throw new Error(`Usuario ${userId} no encontrado`);
      }

      let parsed: any = null;
      try {
        parsed = text ? JSON.parse(text) : {};
      } catch (e) {
        parsed = {};
      }

      return {
        ...parsed,
        id: userId,
      };
    } catch (error) {
      throw error;
    }
  },

  async patchUserPreferenceHistory() {
    try {
      const url = `${USERS_BASE}/preferences/history`;
      const res = await fetchWithAuth(url, { method: "PATCH" });
      if (!res.ok) {
        console.error("Error patching user preference history:", res.status, await res.text());
        return null;
      }
      const data = await res.json();
      return data;
    } catch (error) {
      console.error("Error in patchUserPreferenceHistory:", error);
      return null;
    }
  },

  async patchUserPreferenceAutoplay() {
    try {
      const url = `${USERS_BASE}/preferences/autoplay`;
      const res = await fetchWithAuth(url, { method: "PATCH" });
      if (!res.ok) {
        console.error("Error patching user preference autoplay:", res.status, await res.text());
        return null;
      }
      const data = await res.json();
      return data;
    } catch (error) {
      console.error("Error in patchUserPreferenceAutoplay:", error);
      return null;
    }
  },

  async getUserPreferenceAutoplay() {
    try {
      const url = `${USERS_BASE}/preferences/autoplay`;
      const res = await fetchWithAuth(url);
      if (!res.ok) {
        console.error("Error fetching user preference autoplay:", res.status, await res.text());
        return null;
      }
      const data = await res.json();
      return data;
    } catch (error) {
      console.error("Error in getUserPreferenceAutoplay:", error);
      return null;
    }
  },

  async getNotificationPreferences(): Promise<Record<string, boolean> | null> {
    try {
      const url = `${USERS_BASE}/preferences/notifications`;
      const res = await fetchWithAuth(url, {
        method: "GET",
      });

      if (!res.ok) {
        console.error("Error fetching notification preferences:", await res.text());
        return null;
      }

      const data = await res.json();
      return data;
    } catch (error) {
      console.error("Error in getNotificationPreferences:", error);
      return null;
    }
  },

  async updateNotificationPreferences(preferences: Record<string, boolean>): Promise<boolean> {
    try {
      const url = `${USERS_BASE}/preferences/notifications`;
      const res = await fetchWithAuth(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(preferences),
      });

      if (!res.ok) {
        console.error("Error updating notification preferences:", res.status, await res.text());
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in updateNotificationPreferences:", error);
      return false;
    }
  },

  async getMutedArtists(): Promise<string[]> {
    try {
      const url = `${USERS_BASE}/preferences/notifications/muted-artists`;
      const res = await fetchWithAuth(url, {
        method: "GET",
      });

      if (!res.ok) {
        console.error("Error fetching muted artists:", await res.text());
        return [];
      }

      const data = await res.json();
      return data.mutedArtists || [];
    } catch (error) {
      console.error("Error in getMutedArtists:", error);
      return [];
    }
  },

  async muteArtist(artistId: string): Promise<boolean> {
    try {
      const url = `${USERS_BASE}/preferences/notifications/muted-artists/${artistId}`;
      const res = await fetchWithAuth(url, {
        method: "PUT",
      });

      if (!res.ok) {
        console.error("Error muting artist:", res.status, await res.text());
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in muteArtist:", error);
      return false;
    }
  },

  async unmuteArtist(artistId: string): Promise<boolean> {
    try {
      const url = `${USERS_BASE}/preferences/notifications/muted-artists/${artistId}`;
      const res = await fetchWithAuth(url, {
        method: "DELETE",
      });

      if (!res.ok) {
        console.error("Error unmuting artist:", res.status, await res.text());
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in unmuteArtist:", error);
      return false;
    }
  },

  async updatePreferredGenres(genres: string[]): Promise<boolean> {
    try {
      const url = `${USERS_BASE}/preferences/genres`;
      const res = await fetchWithAuth(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ genres }),
      });

      if (!res.ok) {
        console.error("Error updating preferred genres:", res.status, await res.text());
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error in updatePreferredGenres:", error);
      return false;
    }
  },

  async getPreferredGenres(): Promise<string[]> {
    try {
      const url = `${USERS_BASE}/preferences/genres`;
      const res = await fetchWithAuth(url, {
        method: "GET",
      });

      if (!res.ok) {
        console.error("Error fetching preferred genres:", res.status, await res.text());
        return [];
      }

      const data = await res.json();
      return data.genres || [];
    } catch (error) {
      console.error("Error in getPreferredGenres:", error);
      return [];
    }
  },

  async getFriends(userId: string) {
    try {
      const [{ follows: followers }, { follows: followings }] = await Promise.all([
        usersService.getFollowers(userId),
        usersService.getFollowing(userId),
      ]);

      if (!Array.isArray(followers) || !Array.isArray(followings)) {
        return [];
      }

      const followerIds = new Set(followers.map((u: any) => u.id));
      const mutuals = followings.filter((u: any) => followerIds.has(u.id));

      return mutuals;
    } catch (error) {
      console.error("Error fetching friends:", error);
      return [];
    }
  }
};

export default usersService;