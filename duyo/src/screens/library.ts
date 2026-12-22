import type { Component, ComponentEvent } from '@duyojs/duyo';

import { getCatalogArtistArtUrl } from '../api/library';
import { getMusicKit } from '../api/musickit';
import { services, watch } from '../services';
import type { Album, Artist, Genre, Playlist, Track } from '../types/music';
import { menu, narrowed, plural, type Behavior } from './common';

/** The screen is split in three: a header with search, a spinner or the empty message, and the list. */
function show(view: Component, count: number, shown: number, noun: string) {
  const { loading } = services.library;
  const query = view.query as string;
  view.$.header!.setCount(count);
  view.$.busy!.setShowing(loading);
  if (view.$.empty) {
    view.$.empty.setShowing(!loading && shown === 0);
    view.$.empty.setMessage(query ? `No matching ${noun}` : `No ${noun.charAt(0).toUpperCase()}${noun.slice(1)}`);
  }
  view.$.list!.setShowing(!loading && (shown > 0 || !view.$.empty));
}

/** My Library: the five sections, as a menu. */
export const libraryMenu = {
  open(sender: Component, event: ComponentEvent) {
    if (event.highlighted === false) return;
    const paths: Record<string, string> = {
      songs: '/library/songs',
      artists: '/library/artists',
      albums: '/library/albums',
      genres: '/library/genres',
      playlists: '/library/playlists',
    };
    services.router.navigate(paths[sender.name as string]!);
  },
} satisfies Behavior;

export const songs = {
  ...menu,

  create() {
    this.inherited(arguments);
    watch(this, services.library, ['tracks', 'loading'], () => this.refresh());
    this.refresh();
  },

  queryChanged() {
    this.refresh();
  },

  searched(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  refresh() {
    const tracks = services.library.tracks as Track[];
    const sorted = narrowed(tracks, this.query, (t) => t.title);
    show(this, tracks.length, sorted.length, 'songs');
    this.$.list!.setTracks(sorted);
  },

  scrollTo(_sender: Component, event: ComponentEvent) {
    this.$.list!.scrollToLetter(event.letter);
  },
} satisfies Behavior;

export const albums = {
  ...menu,

  create() {
    this.inherited(arguments);
    watch(this, services.library, ['albums', 'loading'], () => this.refresh());
    watch(this, services.settings, 'libraryView', () => this.refresh());
    this.refresh();
  },

  queryChanged() {
    this.refresh();
  },

  searched(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  refresh() {
    const all = services.library.albums as Album[];
    const shown = narrowed(all, this.query, (a) => a.title);
    show(this, all.length, shown.length, 'albums');
    this.$.list!.setLayout(services.settings.libraryView);
    this.$.list!.setItems(shown.map((a) => ({ id: a.id, title: a.title, subtitle: a.artist, artUrl: a.artUrl })));
  },

  opened(_sender: Component, event: ComponentEvent) {
    this.bubble('onOpenPanel', { section: 'albums', id: event.id });
    return true;
  },

  scrollTo(_sender: Component, event: ComponentEvent) {
    this.$.list!.scrollToLetter(event.letter);
  },
} satisfies Behavior;

/** How many artwork lookups run at once. */
const ART_LOOKUP_CONCURRENCY = 6;
/** Artwork arrives one artist at a time; redraw the list at most this often as it does. */
const ART_REDRAW_MS = 150;

export const artists = {
  ...menu,

  create() {
    this.inherited(arguments);
    this.artUrls = {} as Record<string, string>;
    this.artRun = 0;
    this.onDestroy(() => clearTimeout(this.artTimer));
    watch(this, services.library, ['artists', 'loading'], () => this.refresh());
    watch(this, services.library, 'artists', () => this.loadArt());
    watch(this, services.settings, 'libraryView', () => this.refresh());
    this.refresh();
    this.loadArt();
  },

  queryChanged() {
    this.refresh();
  },

  searched(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  refresh() {
    const all = services.library.artists as Artist[];
    const shown = narrowed(all, this.query, (a) => a.name);
    show(this, all.length, shown.length, 'artists');
    this.$.list!.setLayout(services.settings.libraryView);
    this.$.list!.setItems(
      shown.map((a) => ({
        id: a.id,
        title: a.name,
        subtitle: plural(a.albumCount, 'album'),
        artUrl: this.artUrls[a.id] ?? a.artUrl,
      })),
    );
  },

  /**
   * Artist artwork isn't in the library API: look it up from the catalog per artist, in the
   * background, without blocking the list from rendering. getCatalogArtistArtUrl caches by
   * name, so running this again (revisiting the page) is cheap.
   */
  loadArt() {
    const run = ++this.artRun;
    const queue = [...(services.library.artists as Artist[])];
    if (queue.length === 0) return;
    const current = () => !this.destroyed && run === this.artRun;

    void (async () => {
      const mk = await getMusicKit();
      async function worker(view: Component) {
        while (queue.length > 0 && current()) {
          const artist = queue.shift() as Artist;
          const url = await getCatalogArtistArtUrl(mk, artist.name);
          if (current() && url) {
            view.artUrls[artist.id] = url;
            view.scheduleRedraw();
          }
        }
      }
      await Promise.all(Array.from({ length: ART_LOOKUP_CONCURRENCY }, () => worker(this)));
    })().catch(() => {
      // MusicKit is not available; the list simply keeps its generic icons.
    });
  },

  scheduleRedraw() {
    if (this.artTimer) return;
    this.artTimer = setTimeout(() => {
      this.artTimer = null;
      if (!this.destroyed) this.refresh();
    }, ART_REDRAW_MS);
  },

  opened(_sender: Component, event: ComponentEvent) {
    this.bubble('onOpenPanel', { section: 'artists', id: event.id });
    return true;
  },

  scrollTo(_sender: Component, event: ComponentEvent) {
    this.$.list!.scrollToLetter(event.letter);
  },
} satisfies Behavior;

export const genres = {
  ...menu,

  create() {
    this.inherited(arguments);
    watch(this, services.library, ['genres', 'loading'], () => this.refresh());
    this.refresh();
  },

  queryChanged() {
    this.refresh();
  },

  searched(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  refresh() {
    const all = services.library.genres as Genre[];
    const shown = narrowed(all, this.query, (g) => g.name, false);
    show(this, all.length, shown.length, 'genres');
    this.$.list!.setItems(shown.map((g) => ({ id: g.id, title: g.name, subtitle: plural(g.trackCount, 'song') })));
  },

  opened(_sender: Component, event: ComponentEvent) {
    this.bubble('onOpenPanel', { section: 'genres', id: event.id, name: event.item.title });
    return true;
  },
} satisfies Behavior;

export const playlists = {
  ...menu,

  create() {
    this.inherited(arguments);
    watch(this, services.library, ['playlists', 'loading'], () => this.refresh());
    this.refresh();
  },

  queryChanged() {
    this.refresh();
  },

  searched(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  refresh() {
    const all = services.library.playlists as Playlist[];
    const shown = narrowed(all, this.query, (p) => p.name, false);
    show(this, all.length, shown.length, 'playlists');
    this.$.list!.setItems(
      shown.map((p) => ({ id: p.id, title: p.name, subtitle: plural(p.trackCount, 'song'), artUrl: p.artUrl })),
    );
  },

  opened(_sender: Component, event: ComponentEvent) {
    this.bubble('onOpenPanel', { section: 'playlists', id: event.id });
    return true;
  },
} satisfies Behavior;
