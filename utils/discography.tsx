import { Collection } from "@/types/collection";

interface ClassifiedDiscography {
  albums: Collection[];
  singlesAndEPs: Collection[];
  latestReleaseId: string | null;
}

export const classifyDiscography = (
  allCollections: Collection[] = [],
  artistId: string
): ClassifiedDiscography => {
  // Siempre asegura que sea un array
  const safeCollections = Array.isArray(allCollections) ? allCollections : [];

  // Filtrar solo lanzamientos propios
  const ownReleases = safeCollections.filter(
    collection =>
      Array.isArray(collection.artists_ids) &&
      collection.artists_ids.length > 0 &&
      collection.artists_ids[0] === artistId
  );

  // Clasificación segura
  const albums = ownReleases.filter(c => c.type === "album") ?? [];
  const singlesAndEPs = ownReleases.filter(c => c.type === "single" || c.type === "ep") ?? [];

  // latestReleaseId seguro (el álbum más reciente publicado)
  const latestReleaseId =
    albums.length > 0 ? albums[0].id :
    singlesAndEPs.length > 0 ? singlesAndEPs[0].id :
    null;

  return {
    albums,
    singlesAndEPs,
    latestReleaseId,
  };
};