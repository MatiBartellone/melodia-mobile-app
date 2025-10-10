type Opts = { signal?: AbortSignal };
const USERS_SERVICE_URL = process.env.EXPO_PUBLIC_USERS_SERVICE_URL ?? '';

export async function fetchUsers(query: string, opts?: Opts, role?: string) {
  const url = `${USERS_SERVICE_URL}/users/search?query=${encodeURIComponent(query)}&limit=20${role ? `&role=${role}` : ''}`;
  const res = await fetch(url, { signal: opts?.signal });
  if (!res.ok) {
    console.error('Error fetching users', await res.text());
    return null;
  }
  return await res.json();
}

export default { fetchUsers };