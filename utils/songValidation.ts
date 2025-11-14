import { Song } from '@/types/song';

// Region hierarchy data from catalog service
const REGIONS_HIERARCHY = {
  "GLOBAL": {
    level: "GLOBAL",
    children: ["AMER", "EMEA", "APAC"]
  },
  "AMER": {
    level: "CONTINENT", 
    parent: "GLOBAL",
    children: ["AR", "BR", "CL", "UY", "US", "MX", "CO", "PE", "CA"]
  },
  "EMEA": {
    level: "CONTINENT",
    parent: "GLOBAL", 
    children: ["GB", "ES", "FR", "DE", "IT", "NL", "ZA"]
  },
  "APAC": {
    level: "CONTINENT",
    parent: "GLOBAL",
    children: ["AU", "JP", "KR", "SG", "IN", "TH"]
  },
  "AR": { level: "COUNTRY", parent: "AMER" },
  "BR": { level: "COUNTRY", parent: "AMER" },
  "CL": { level: "COUNTRY", parent: "AMER" },
  "UY": { level: "COUNTRY", parent: "AMER" },
  "US": { level: "COUNTRY", parent: "AMER" },
  "MX": { level: "COUNTRY", parent: "AMER" },
  "CO": { level: "COUNTRY", parent: "AMER" },
  "PE": { level: "COUNTRY", parent: "AMER" },
  "CA": { level: "COUNTRY", parent: "AMER" },
  "GB": { level: "COUNTRY", parent: "EMEA" },
  "ES": { level: "COUNTRY", parent: "EMEA" },
  "FR": { level: "COUNTRY", parent: "EMEA" },
  "DE": { level: "COUNTRY", parent: "EMEA" },
  "IT": { level: "COUNTRY", parent: "EMEA" },
  "NL": { level: "COUNTRY", parent: "EMEA" },
  "ZA": { level: "COUNTRY", parent: "EMEA" },
  "AU": { level: "COUNTRY", parent: "APAC" },
  "JP": { level: "COUNTRY", parent: "APAC" },
  "KR": { level: "COUNTRY", parent: "APAC" },
  "SG": { level: "COUNTRY", parent: "APAC" },
  "IN": { level: "COUNTRY", parent: "APAC" },
  "TH": { level: "COUNTRY", parent: "APAC" }
} as const;

// Song states that should be blocked
const BLOCKED_STATES = [
  "Borrador",         // Draft
  "Programado",       // Scheduled 
  "No-disponible-región", // Not available in region
  "Bloqueado-admin"   // Admin blocked
];

/**
 * Checks if a user's country is allowed in the content's regions
 * Implementation of IsUserAllowedInRegion from catalog service
 */
export function isUserAllowedInRegion(userCountry: string, contentRegions: string[]): boolean {
  if (!contentRegions || contentRegions.length === 0) {
    return false; // No regions means not available anywhere
  }

  // Check if GLOBAL is in content regions
  if (contentRegions.includes("GLOBAL")) {
    return true;
  }

  // Check direct country match
  if (contentRegions.includes(userCountry)) {
    return true;
  }

  // Check if user's country is in any parent continent
  const userRegion = REGIONS_HIERARCHY[userCountry as keyof typeof REGIONS_HIERARCHY];
  if (!userRegion || userRegion.level !== "COUNTRY") {
    return false;
  }

  // Check if the user's continent is in the content regions
  const parentRegion = userRegion.parent;
  if (parentRegion && contentRegions.includes(parentRegion)) {
    return true;
  }

  return false;
}

/**
 * Checks if a song should be blocked based on its state
 * Special case: "Programado" songs are not blocked if they have anticipated=true
 */
export function isSongBlockedByState(state: string, anticipated?: boolean): boolean {
  if (state === "Programado" && anticipated === true) {
    return false; // Anticipated programmed songs are playable
  }
  return BLOCKED_STATES.includes(state);
}

/**
 * Checks if a song should be blocked based on region availability
 */
export function isSongBlockedByRegion(userCountry: string, songRegions: string[]): boolean {
  return !isUserAllowedInRegion(userCountry, songRegions);
}

/**
 * Main function to check if a song should be blocked (grayed out and non-interactive)
 * Returns true if song should be blocked, false if it's available
 */
export function isSongBlocked(song: Song, userCountry: string): boolean {
  // Check if song is blocked by state
  if (song.state && isSongBlockedByState(song.state, song.anticipated)) {
    return true;
  }

  // Check if song is blocked by region
  if (song.regions && isSongBlockedByRegion(userCountry, song.regions)) {
    return true;
  }

  return false;
}

/**
 * Gets the reason why a song is blocked (for debugging or user feedback)
 */
export function getSongBlockReason(song: Song, userCountry: string): string | null {
  if (song.state && isSongBlockedByState(song.state, song.anticipated)) {
    switch (song.state) {
      case "Borrador":
        return "Canción en borrador";
      case "Programado":
        return song.anticipated ? null : "Canción programada";
      case "No-disponible-región":
        return "No disponible en tu región";
      case "Bloqueado-admin":
        return "Canción bloqueada";
      default:
        return "Canción no disponible";
    }
  }

  if (song.regions && isSongBlockedByRegion(userCountry, song.regions)) {
    return "No disponible en tu región";
  }

  return null;
}

/**
 * Checks if a song is in "Programado" state
 */
export function isSongScheduled(song: Song): boolean {
  return song.state === "Programado";
}

/**
 * Checks if a song is scheduled but anticipated (should appear normal)
 */
export function isSongAnticipated(song: Song): boolean {
  return song.state === "Programado" && song.anticipated === true;
}

/**
 * Gets display text for scheduled songs only (not for published songs)
 */
export function getScheduledDisplayText(song: Song): string | null {
  if (song.state === "Programado") {
    return song.anticipated ? "Anticipada" : "Programada";
  }
  // No status label for published songs, even if they have anticipated=true
  return null;
}