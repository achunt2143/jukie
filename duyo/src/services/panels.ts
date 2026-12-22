/**
 * The drill-down stack behind Artists, Albums, Genres and Playlists (the logic of the old
 * PanelStack, as plain functions over plain data so any skin can draw it).
 *
 * A panel is a page of one section: its list (`id` unset) or one item of it. Its `key` is
 * the URL that shows it.
 */
export type Section = 'artists' | 'albums' | 'genres' | 'playlists';

export interface PanelEntry {
  key: string;
  section: Section;
  /** The item shown; unset for the section's list. */
  id?: string;
  /** Known when the panel was opened from a list (a genre's name is not in its URL). */
  name?: string;
}

const SECTIONS: readonly string[] = ['artists', 'albums', 'genres', 'playlists'];

/**
 * Resolves a URL the stack doesn't already know about (a sidebar link, browser
 * back/forward, a typed address, first load) into the starting panel. It only rebuilds the
 * single panel that owns the URL, never a list panel underneath it: the sidebar links
 * straight to a playlist, for one, and there is no real "browsed the list first" lineage to
 * fake. Full lineage (an album reached from an artist's page) only exists while `pushPanel`
 * is doing the navigating.
 */
export function resolveBase(pathname: string): PanelEntry[] | null {
  const match = /^\/library\/([^/]+)(?:\/(.+))?$/.exec(pathname);
  const section = match?.[1];
  if (!section || !SECTIONS.includes(section)) return null;
  const rest = match[2];
  return rest
    ? [{ key: pathname, section: section as Section, id: decodeURIComponent(rest) }]
    : [{ key: `/library/${section}`, section: section as Section }];
}

/**
 * `fromIndex` is the panel that triggered the push. Anything after it is discarded first:
 * RepanelStack lets you use a revealed-but-not-active parent panel directly, so a push does
 * not necessarily come from the last panel, and appending would keep its stale child.
 */
export function pushPanel(panels: readonly PanelEntry[], fromIndex: number, entry: PanelEntry): PanelEntry[] {
  return [...panels.slice(0, fromIndex + 1), entry];
}

export function popTo(panels: readonly PanelEntry[], index: number): PanelEntry[] {
  return panels.slice(0, index + 1);
}

/** Follows navigation the stack did not drive itself. `null` from `resolveBase` keeps what is shown. */
export function reconcile(panels: readonly PanelEntry[], pathname: string): PanelEntry[] {
  const existing = panels.findIndex((p) => p.key === pathname);
  if (existing >= 0) return panels.slice(0, existing + 1);
  return resolveBase(pathname) ?? [...panels];
}

/** The URL of an item's panel. */
export function panelKey(section: Section, id: string): string {
  return `/library/${section}/${id}`;
}

/** Which of the app's screens a URL shows. */
export type Screen = 'library' | 'songs' | 'panels' | 'search' | 'now-playing' | 'settings';

export function screenFor(pathname: string): Screen {
  if (pathname === '/library/songs') return 'songs';
  if (resolveBase(pathname)) return 'panels';
  if (pathname === '/search') return 'search';
  if (pathname === '/now-playing') return 'now-playing';
  if (pathname === '/settings') return 'settings';
  return 'library';
}

export interface PanelControllerOptions {
  /** Draws the stack: called with the panels to show whenever they change. */
  render: (panels: PanelEntry[]) => void;
  /** Changes the URL. */
  navigate: (path: string) => void;
  /** The URL now. */
  location: () => string;
}

/**
 * The stack's state, and its two-way link with the URL (the old PanelStackProvider). A skin
 * supplies `render`; the controller decides what the panels are.
 *
 *   push / pop   the stack changed by a tap: panels first, then the URL
 *   follow       the URL changed some other way (sidebar link, back button, a typed address)
 */
export class PanelController {
  panels: PanelEntry[] = [];
  /** The URL our own push/pop just navigated to, so `follow` doesn't process it again. */
  #selfInitiated: string | null = null;
  readonly #options: PanelControllerOptions;

  constructor(options: PanelControllerOptions) {
    this.#options = options;
  }

  /** Forget everything, without drawing: the stack is going away. */
  reset(): void {
    this.panels = [];
    this.#selfInitiated = null;
  }

  push(fromIndex: number, entry: PanelEntry): void {
    this.#show(pushPanel(this.panels, fromIndex, entry));
    this.#navigate(entry.key);
  }

  pop(index: number): void {
    const next = popTo(this.panels, index);
    this.#show(next);
    const target = next[next.length - 1];
    if (target) this.#navigate(target.key);
  }

  follow(pathname: string): void {
    if (this.#selfInitiated === pathname) {
      this.#selfInitiated = null;
      return;
    }
    this.#show(reconcile(this.panels, pathname));
  }

  #show(next: PanelEntry[]): void {
    this.panels = next;
    this.#options.render(next);
  }

  #navigate(key: string): void {
    if (this.#options.location() === key) return;
    this.#selfInitiated = key;
    this.#options.navigate(key);
  }
}
