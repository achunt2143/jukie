/**
 * Library service — Apple Music personal library via MusicKit JS v3.
 */
import { getMusicKit, getStorefront } from './musickit';
import type { Track, Album, Artist, Genre, Playlist, PlayParams } from '../types/music';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function artUrl(artwork?: { url: string }, size = 300): string | undefined {
  if (!artwork?.url) return undefined;
  return artwork.url.replace('{w}', String(size)).replace('{h}', String(size));
}

// Apple's API returns playlist description as { standard, short? }, not a
// plain string — casting it straight to string type-checks fine but crashes
// React at render time ("Objects are not valid as a React child").
function playlistDescription(description?: { standard?: string; short?: string }): string | undefined {
  return description?.standard ?? description?.short;
}

// LibraryArtists has no artwork attribute in Apple's API — only the catalog
// Artists resource does. Best-effort match by name to borrow its artwork.
// Cached by name so repeat lookups (e.g. revisiting a list) are free.
const catalogArtistArtCache = new Map<string, string | undefined>();

export async function getCatalogArtistArtUrl(mk: MusicKit.MusicKitInstance, name: string): Promise<string | undefined> {
  if (catalogArtistArtCache.has(name)) return catalogArtistArtCache.get(name);
  try {
    const storefront = await getStorefront(mk);
    const res = await mk.api.music(`/v1/catalog/${storefront}/search`, {
      term: name,
      types: 'artists',
      limit: 1,
    }) as { data: { results: { artists?: { data: Array<{ attributes: Record<string, unknown> }> } } } };
    const match = res.data?.results?.artists?.data?.[0];
    const url = artUrl(match?.attributes.artwork as { url: string } | undefined);
    catalogArtistArtCache.set(name, url);
    return url;
  } catch {
    return undefined;
  }
}

async function fetchAllPages<T>(
  mk: MusicKit.MusicKitInstance,
  path: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const results: T[] = [];
  let offset = 0;
  const limit = 100;
  while (true) {
    const res = await mk.api.music(path, { ...params, limit, offset }) as {
      data: { data: T[]; next?: string }
    };
    const items = res.data?.data ?? [];
    results.push(...items);
    if (!res.data?.next || items.length < limit) break;
    offset += limit;
  }
  return results;
}

// ---------------------------------------------------------------------------
// Tracks / Songs
// ---------------------------------------------------------------------------

export async function getTracks(): Promise<Track[]> {
  const mk = await getMusicKit();
  const items = await fetchAllPages<MusicKit.MediaItem>(mk, '/v1/me/library/songs');
  return items.map(itemToTrack);
}

export function itemToTrack(item: MusicKit.MediaItem): Track {
  const a = item.attributes;
  return {
    id: item.id,
    title: a.name,
    artist: a.artistName,
    album: a.albumName,
    albumArtUrl: artUrl(a.artwork),
    durationMs: a.durationInMillis,
    trackNumber: a.trackNumber,
    discNumber: a.discNumber,
    genre: a.genreNames?.[0],
    playParams: (a as unknown as { playParams?: PlayParams }).playParams,
  };
}

// ---------------------------------------------------------------------------
// Albums
// ---------------------------------------------------------------------------

export async function getAlbums(): Promise<Album[]> {
  const mk = await getMusicKit();
  const items = await fetchAllPages<{ id: string; attributes: Record<string, unknown> }>(
    mk, '/v1/me/library/albums'
  );
  return items.map((item) => ({
    id: item.id,
    title: item.attributes.name as string,
    artist: item.attributes.artistName as string,
    artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
    trackCount: (item.attributes.trackCount as number) ?? 0,
  }));
}

// Search results can point at either a library item or a catalog-only item
// (something not actually in the user's library), and there's no way to
// tell which from the id alone — so try the library first and fall back to
// the catalog if it's not there.
export async function getAlbumById(id: string): Promise<Album | null> {
  const mk = await getMusicKit();
  try {
    const res = await mk.api.music(`/v1/me/library/albums/${id}`, {
      include: 'tracks',
    }) as { data: { data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, unknown> }> } };
    const item = res.data?.data?.[0];
    if (item) {
      const rawTracks = (item.relationships?.tracks as { data: MusicKit.MediaItem[] } | undefined)?.data ?? [];
      return {
        id: item.id,
        title: item.attributes.name as string,
        artist: item.attributes.artistName as string,
        artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
        year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate as string).getFullYear() : undefined,
        trackCount: rawTracks.length,
        tracks: rawTracks.map(itemToTrack),
      };
    }
  } catch {
    // fall through to the catalog lookup below
  }
  return getCatalogAlbumById(mk, id);
}

async function getCatalogAlbumById(mk: MusicKit.MusicKitInstance, id: string): Promise<Album | null> {
  try {
    const storefront = await getStorefront(mk);
    const res = await mk.api.music(`/v1/catalog/${storefront}/albums/${id}`, {
      include: 'tracks',
    }) as { data: { data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, unknown> }> } };
    const item = res.data?.data?.[0];
    if (!item) return null;
    const rawTracks = (item.relationships?.tracks as { data: MusicKit.MediaItem[] } | undefined)?.data ?? [];
    return {
      id: item.id,
      title: item.attributes.name as string,
      artist: item.attributes.artistName as string,
      artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
      year: item.attributes.releaseDate ? new Date(item.attributes.releaseDate as string).getFullYear() : undefined,
      trackCount: rawTracks.length,
      tracks: rawTracks.map(itemToTrack),
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Artists
// ---------------------------------------------------------------------------

export async function getArtists(): Promise<Artist[]> {
  const mk = await getMusicKit();
  const items = await fetchAllPages<{ id: string; attributes: Record<string, unknown> }>(
    mk, '/v1/me/library/artists'
  );
  // LibraryArtists has no artwork attribute — a catalog lookup per artist here
  // would mean one extra request per row in a library of hundreds, so list
  // rows fall back to a generic icon and only the detail view (getArtistById)
  // pays for the catalog lookup.
  return items.map((item) => ({
    id: item.id,
    name: item.attributes.name as string,
    albumCount: 0,
  }));
}

// Search results can point at either a library item or a catalog-only item
// (something not actually in the user's library), and there's no way to
// tell which from the id alone — so try the library first and fall back to
// the catalog if it's not there.
export async function getArtistById(id: string): Promise<Artist | null> {
  const mk = await getMusicKit();
  try {
    const res = await mk.api.music(`/v1/me/library/artists/${id}`, {
      include: 'albums',
    }) as { data: { data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, unknown> }> } };
    const item = res.data?.data?.[0];
    if (item) {
      const rawAlbums = (item.relationships?.albums as { data: Array<{ id: string; attributes: Record<string, unknown> }> } | undefined)?.data ?? [];
      const name = item.attributes.name as string;
      return {
        id: item.id,
        name,
        artUrl: await getCatalogArtistArtUrl(mk, name),
        albumCount: rawAlbums.length,
        albums: rawAlbums.map((a) => ({
          id: a.id,
          title: a.attributes.name as string,
          artist: name,
          artUrl: artUrl(a.attributes.artwork as { url: string } | undefined),
          trackCount: (a.attributes.trackCount as number) ?? 0,
          year: a.attributes.releaseDate ? new Date(a.attributes.releaseDate as string).getFullYear() : undefined,
        })),
      };
    }
  } catch {
    // fall through to the catalog lookup below
  }
  return getCatalogArtistById(mk, id);
}

async function getCatalogArtistById(mk: MusicKit.MusicKitInstance, id: string): Promise<Artist | null> {
  try {
    const storefront = await getStorefront(mk);
    const res = await mk.api.music(`/v1/catalog/${storefront}/artists/${id}`, {
      include: 'albums',
    }) as { data: { data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, unknown> }> } };
    const item = res.data?.data?.[0];
    if (!item) return null;
    const rawAlbums = (item.relationships?.albums as { data: Array<{ id: string; attributes: Record<string, unknown> }> } | undefined)?.data ?? [];
    const name = item.attributes.name as string;
    return {
      id: item.id,
      name,
      artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
      albumCount: rawAlbums.length,
      albums: rawAlbums.map((a) => ({
        id: a.id,
        title: a.attributes.name as string,
        artist: name,
        artUrl: artUrl(a.attributes.artwork as { url: string } | undefined),
        trackCount: (a.attributes.trackCount as number) ?? 0,
        year: a.attributes.releaseDate ? new Date(a.attributes.releaseDate as string).getFullYear() : undefined,
      })),
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Genres — derived from tracks, no extra network call
// ---------------------------------------------------------------------------

export async function getGenres(): Promise<Genre[]> {
  const tracks = await getTracks();
  const map = new Map<string, number>();
  for (const t of tracks) {
    if (t.genre) map.set(t.genre, (map.get(t.genre) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([name, trackCount], i) => ({
    id: `genre-${i}`,
    name,
    trackCount,
  }));
}

export async function getTracksByGenre(genreId: string): Promise<Track[]> {
  const tracks = await getTracks();
  const genres = await getGenres();
  const genre = genres.find((g) => g.id === genreId);
  if (!genre) return [];
  return tracks.filter((t) => t.genre === genre.name);
}

// ---------------------------------------------------------------------------
// Playlists
// ---------------------------------------------------------------------------

export async function getPlaylists(): Promise<Playlist[]> {
  const mk = await getMusicKit();
  const items = await fetchAllPages<{ id: string; attributes: Record<string, unknown> }>(
    mk, '/v1/me/library/playlists'
  );
  return items.map((item) => ({
    id: item.id,
    name: item.attributes.name as string,
    description: playlistDescription(item.attributes.description as { standard?: string; short?: string } | undefined),
    artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
    trackCount: (item.attributes.trackCount as number) ?? 0,
  }));
}

export async function getPlaylistById(id: string): Promise<Playlist | null> {
  const mk = await getMusicKit();
  const res = await mk.api.music(`/v1/me/library/playlists/${id}`, {
    include: 'tracks',
  }) as { data: { data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, unknown> }> } };
  const item = res.data?.data?.[0];
  if (!item) return null;
  const rawTracks = (item.relationships?.tracks as { data: MusicKit.MediaItem[] } | undefined)?.data ?? [];
  return {
    id: item.id,
    name: item.attributes.name as string,
    description: playlistDescription(item.attributes.description as { standard?: string; short?: string } | undefined),
    artUrl: artUrl(item.attributes.artwork as { url: string } | undefined),
    trackCount: rawTracks.length,
    tracks: rawTracks.map(itemToTrack),
  };
}
