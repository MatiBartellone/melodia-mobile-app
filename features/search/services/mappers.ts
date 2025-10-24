import { SearchItem } from '../types';

function formatDuration(ms?: number) {
  if (ms === undefined || ms === null) return undefined;
  const totalSeconds = Math.floor(ms / 1000);
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  const m = Math.floor(totalSeconds / 60).toString();
  return `${m}:${s} min`;
}

export function mapProfile(u: any): SearchItem {
  return {
    id: u.id,
    type: 'listener',
    title: u.username,
    subtitle: 'Perfil',
    image: u.profilePhoto ?? undefined,
    score: u.score,
  };
}

export function mapArtist(a: any): SearchItem {
  return {
    id: a.id,
    type: 'artist',
    title: a.username,
    subtitle: 'Artista',
    image: a.profilePhoto ?? undefined,
    score: a.score,
  };
}

export function mapUser(u: any): SearchItem {
  return u.role === 'artist' ? mapArtist(u) : mapProfile(u);
}

export function mapPlaylist(p: any): SearchItem {
  return {
    id: p.id,
    type: 'playlist',
    title: p.name,
    subtitle: 'Playlist',
    image: p.frontpage_image_url ?? undefined,
    score: p.score,
  };
}

export function mapSong(s: any): SearchItem {
  const isScheduled = s.state?.toLowerCase() === 'programado';
  // Si anticipated es undefined/null, asumimos false
  // Solo es true si explícitamente es true
  const isAnticipated = isScheduled && (s.anticipated === true);
  const canPlay = s.state?.toLowerCase() === 'publicado' || isAnticipated;
  
  let statusLabel = null;
  let borderColor = null;
  
  if (isAnticipated) {
    statusLabel = 'Anticipado';
    borderColor = '#3B82F6'; // Azul para anticipado (disponible)
  } else if (isScheduled) {
    statusLabel = 'Programado';
    borderColor = '#F59E0B'; // Amarillo para programado (no disponible)
  }
  
  return {
    id: s.id,
    type: 'song',
    title: s.title,
    subtitle: `Canción • ${formatDuration(s.duration_ms)} • ${s.artist}`,
    image: s.cover_url ?? undefined,
    score: s.score,
    // Agregar metadata extra para manejar el comportamiento y diseño
    metadata: {
      state: s.state,
      anticipated: s.anticipated,
      canPlay,
      isScheduled,
      statusLabel,
      borderColor
    }
  };
}

export function mapAlbum(a: any): SearchItem {
  const isScheduled = a.state?.toLowerCase() === 'programado';
  // Álbumes/colecciones no tienen anticipated (será null), solo canciones
  const isAnticipated = false; // Collections can't be anticipated
  const canPlay = a.state?.toLowerCase() === 'publicado' || isAnticipated;
  
  let statusLabel = null;
  let borderColor = null;
  
  if (isAnticipated) {
    statusLabel = 'Anticipado';
    borderColor = '#3B82F6'; // Azul para anticipado (disponible)
  } else if (isScheduled) {
    statusLabel = 'Programado';
    borderColor = '#F59E0B'; // Amarillo para programado (no disponible)
  }
  
  return {
    id: a.id,
    type: 'album',
    title: a.title,
    subtitle: `Álbum • ${a.artist}`,
    image: a.cover_url ?? undefined,
    score: a.score,
    metadata: {
      state: a.state,
      anticipated: a.anticipated,
      canPlay,
      isScheduled,
      statusLabel,
      borderColor
    }
  };
}

export function mapCollection(c: any): SearchItem {
  return c.type === 'song' ? mapSong(c) : mapAlbum(c);
}
