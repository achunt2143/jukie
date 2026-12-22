import { kind, type Component } from '@duyojs/duyo';

import { getAlbums, getArtists, getPlaylists, getTracks } from '../api';
import type { Album, Artist, Genre, Playlist, Track } from '../types/music';

/**
 * LibraryService: the user's full Apple Music library (the old LibraryStore).
 * Only loads once the user is authorized; `load()` is called by the app when that changes.
 *
 * Genres are derived from tracks so we avoid calling getTracks() twice. We fetch tracks
 * first, then derive genres client-side, then fetch the rest in parallel.
 */
export interface LibraryService extends Component {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  genres: Genre[];
  playlists: Playlist[];
  loading: boolean;
  error: string | null;
  load(): void;
  reset(): void;
}

kind({
  name: 'jukie.Library',
  published: {
    tracks: [],
    albums: [],
    artists: [],
    genres: [],
    playlists: [],
    loading: false,
    error: null,
  },

  load() {
    this.setLoading(true);
    this.setError(null);

    // Fetch tracks first (populates rawItemCache), then everything else in parallel.
    // Genres are derived client-side from the track list: no extra network call.
    getTracks()
      .then((tracks) => {
        const genreMap = new Map<string, number>();
        for (const t of tracks) {
          if (t.genre) genreMap.set(t.genre, (genreMap.get(t.genre) ?? 0) + 1);
        }
        const genres: Genre[] = Array.from(genreMap.entries()).map(([name, trackCount], i) => ({
          id: `genre-${i}`,
          name,
          trackCount,
        }));

        return Promise.all([getAlbums(), getArtists(), getPlaylists()]).then(([albums, artists, playlists]) => {
          // LibraryArtists has no album-count attribute in Apple's API: derive it from the
          // albums list we already fetched, rather than making a per-artist request.
          const albumCountByArtist = new Map<string, number>();
          for (const album of albums) {
            albumCountByArtist.set(album.artist, (albumCountByArtist.get(album.artist) ?? 0) + 1);
          }
          const artistsWithCounts = artists.map((artist) => ({
            ...artist,
            albumCount: albumCountByArtist.get(artist.name) ?? 0,
          }));
          if (this.destroyed) return;
          this.setTracks(tracks);
          this.setAlbums(albums);
          this.setArtists(artistsWithCounts);
          this.setGenres(genres);
          this.setPlaylists(playlists);
          this.setLoading(false);
        });
      })
      .catch((err: Error) => {
        if (this.destroyed) return;
        this.setLoading(false);
        this.setError(err.message);
      });
  },

  /** Signed out: forget everything. */
  reset() {
    this.setTracks([]);
    this.setAlbums([]);
    this.setArtists([]);
    this.setGenres([]);
    this.setPlaylists([]);
    this.setLoading(false);
    this.setError(null);
  },
});
