import type { Component, ComponentEvent } from '@duyojs/duyo';

import { getAlbumById, getArtistById, getPlaylistById, getTracksByGenre, search } from '../api';
import { services, watch } from '../services';
import type { SearchResults } from '../types/music';
import { ancestor, menu, plural, type Behavior } from './common';

/** The detail screens load one thing: a spinner until it arrives, then its content. */
function loaded(view: Component) {
  view.$.busy!.setShowing(false);
  view.$.content!.setShowing(true);
}

export const artistDetail = {
  create() {
    this.inherited(arguments);
    void this.load();
  },

  async load() {
    const artist = await getArtistById(this.itemId);
    if (this.destroyed || !artist) return;
    this.$.hero!.setTitle(artist.name);
    this.$.hero!.setSubtitle(plural(artist.albumCount, 'album'));
    this.$.hero!.setArtUrl(artist.artUrl);
    this.$.albums!.setItems(
      (artist.albums ?? []).map((a) => ({ id: a.id, title: a.title, subtitle: String(a.year ?? ''), artUrl: a.artUrl })),
    );
    loaded(this);
  },

  opened(_sender: Component, event: ComponentEvent) {
    this.bubble('onOpenPanel', { section: 'albums', id: event.id });
    return true;
  },
} satisfies Behavior;

export const albumDetail = {
  create() {
    this.inherited(arguments);
    void this.load();
  },

  async load() {
    const album = await getAlbumById(this.itemId);
    if (this.destroyed || !album) return;
    this.$.hero!.setTitle(album.title);
    this.$.hero!.setSubtitle(`${album.artist}${album.year ? ` · ${album.year}` : ''} · ${plural(album.trackCount, 'track')}`);
    this.$.hero!.setArtUrl(album.artUrl);
    this.$.list!.setTracks(album.tracks ?? []);
    loaded(this);
  },
} satisfies Behavior;

export const playlistDetail = {
  create() {
    this.inherited(arguments);
    void this.load();
  },

  async load() {
    const playlist = await getPlaylistById(this.itemId);
    if (this.destroyed || !playlist) return;
    this.$.hero!.setTitle(playlist.name);
    this.$.hero!.setSubtitle(playlist.description || plural(playlist.trackCount, 'track'));
    this.$.hero!.setArtUrl(playlist.artUrl);
    this.$.list!.setTracks(playlist.tracks ?? []);
    loaded(this);
  },
} satisfies Behavior;

export const genreDetail = {
  create() {
    this.inherited(arguments);
    this.$.title!.setContent(this.itemName || 'Genre');
    void this.load();
  },

  async load() {
    const tracks = await getTracksByGenre(this.itemId);
    if (this.destroyed) return;
    this.$.list!.setTracks(tracks);
    loaded(this);
  },
} satisfies Behavior;

export const nowPlaying = { ...menu } satisfies Behavior;

/** Search runs when Enter is pressed, over the catalog and the library together. */
export const searchScreen = {
  ...menu,

  create() {
    this.inherited(arguments);
    this.showResults(null);
  },

  typed(_sender: Component, event: ComponentEvent) {
    this.setQuery(event.value);
  },

  async run() {
    const query = this.query as string;
    if (!query.trim()) {
      this.showResults(null);
      return;
    }
    this.$.busy!.setShowing(true);
    const results = await search(query);
    if (this.destroyed) return;
    this.$.busy!.setShowing(false);
    this.showResults(results);
  },

  showResults(results: SearchResults | null) {
    const { artists, albums, tracks } = results ?? { artists: [], albums: [], tracks: [] };
    this.$.artistsSection!.setShowing(artists.length > 0);
    this.$.albumsSection!.setShowing(albums.length > 0);
    this.$.songsSection!.setShowing(tracks.length > 0);
    this.$.none!.setShowing(Boolean(results) && !tracks.length && !albums.length && !artists.length);
    this.$.none!.setContent(`No results for "${this.query}"`);
    this.$.artists!.setItems(artists.map((a) => ({ id: a.id, title: a.name, subtitle: '', artUrl: a.artUrl })));
    this.$.albums!.setItems(albums.map((a) => ({ id: a.id, title: a.title, subtitle: a.artist, artUrl: a.artUrl })));
    this.$.songs!.setTracks(tracks);
  },

  openArtist(_sender: Component, event: ComponentEvent) {
    this.bubble('onNavigate', { path: `/library/artists/${event.id}` });
    return true;
  },

  openAlbum(_sender: Component, event: ComponentEvent) {
    this.bubble('onNavigate', { path: `/library/albums/${event.id}` });
    return true;
  },
} satisfies Behavior;

/**
 * What a choice control picked: a ViewSelectButton (Remochi) raises `{ value }`; a RadioGroup
 * (Onyx) raises `{ active }`, the button that was tapped, whose caption is the value.
 */
function chosen(event: ComponentEvent): string {
  return event.value ?? String(event.active?.content ?? '').toLowerCase();
}

/** Settings: the theme, how the library is drawn, which view of the app is on screen. */
export const settings = {
  ...menu,

  create() {
    this.inherited(arguments);
    // Only the Remochi view has a theme to switch: its ThemeWrapper owns it.
    const wrapper = ancestor(this, 'remochi.ThemeWrapper');
    this.themeWrapper = wrapper;
    if (wrapper) watch(this, wrapper, 'resolvedTheme', () => this.showChoices());
    watch(this, services.settings, ['libraryView', 'skin'], () => this.showChoices());
    this.showChoices();
  },

  showChoices() {
    const wrapper = this.themeWrapper as Component | undefined;
    this.$.dark?.setValue(wrapper?.resolvedTheme !== 'light');
    this.$.libraryView!.setSelected(services.settings.libraryView === 'grid' ? 1 : 0);
    this.$.skin!.setSelected(services.settings.skin === 'onyx' ? 1 : 0);
  },

  darkToggled(_sender: Component, event: ComponentEvent) {
    const wrapper = this.themeWrapper as Component | undefined;
    if (wrapper && (wrapper.resolvedTheme === 'dark') !== event.value) wrapper.toggleTheme();
  },

  libraryViewChosen(_sender: Component, event: ComponentEvent) {
    services.settings.setLibraryView(chosen(event));
  },

  skinChosen(_sender: Component, event: ComponentEvent) {
    services.settings.setSkin(chosen(event));
  },
} satisfies Behavior;
