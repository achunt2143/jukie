import type { Component, ViewComponent } from '@duyojs/duyo';

import type { Section } from '../services/panels';

/**
 * Behaviour is written once, here, and each view of the app (Remochi, Onyx) pairs it with its
 * own design: `view(spec, behaviour satisfies CodeBehind)`. A view's spec names the same
 * components and handlers, and TypeScript checks it does, from the types `duyo-views` writes.
 */
export type Behavior = Record<string, unknown> & ThisType<ViewComponent>;

/** `Jukie.Remochi.Songs` for ('remochi', 'Songs'). */
export function viewKind(skin: string, name: string): string {
  return `Jukie.${skin === 'onyx' ? 'Onyx' : 'Remochi'}.${name}`;
}

export const SCREEN_VIEW = {
  library: 'Library',
  songs: 'Songs',
  search: 'Search',
  'now-playing': 'NowPlaying',
  settings: 'Settings',
} as const;

export const LIST_VIEW: Record<Section, string> = {
  artists: 'Artists',
  albums: 'Albums',
  genres: 'Genres',
  playlists: 'Playlists',
};

export const DETAIL_VIEW: Record<Section, string> = {
  artists: 'ArtistDetail',
  albums: 'AlbumDetail',
  genres: 'GenreDetail',
  playlists: 'PlaylistDetail',
};

/** Every component under `of`, depth first. */
export function* descendants(of: Component): Generator<Component> {
  for (const child of of.children) {
    yield child;
    yield* descendants(child);
  }
}

/**
 * The nearest component above `from` that is of this kind or extends it: a view's root is
 * `Jukie.Remochi.App`, which is a `remochi.ThemeWrapper` by inheritance.
 */
export function ancestor(from: Component, kind: string): Component | undefined {
  for (let c = from.parent; c; c = c.parent) if (c.resolved.ancestry.includes(kind)) return c;
  return undefined;
}

/** The items whose label contains `query` (all of them if it is empty), sorted by label unless `sort` is false. */
export function narrowed<T>(items: readonly T[], query: string, label: (item: T) => string, sort = true): T[] {
  const q = query.toLowerCase();
  const shown = q ? items.filter((item) => label(item).toLowerCase().includes(q)) : [...items];
  return sort ? shown.sort((a, b) => label(a).localeCompare(label(b))) : shown;
}

/** "1 album", "3 albums". */
export function plural(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

/** Screens with a header ask the shell to open the menu drawer. */
export const menu = {
  menu() {
    this.bubble('onOpenMenu', {});
    return true;
  },
} satisfies Behavior;
