import type { Component, Diagnostic } from '@duyojs/duyo';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { bootApp, type App } from '../boot';
import { descendants } from '../screens/common';
import type { Skin } from '../services';

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  history.replaceState(null, '', '/?signedin=1');
  await import('../../dev/mock-musickit.js');
});

const WAIT = { timeout: 8000 };
const text = (container: Element) => (container.textContent ?? '').replace(/\s+/g, ' ');
const find = (app: App, kind: string, name?: string): Component | undefined =>
  [...descendants(app.root!)].find((c) => c.kind === kind && (name === undefined || c.name === name));

let container: HTMLElement;
let app: App;
let diagnostics: Diagnostic[];
let warnings: string[];

/** Boots the real app in `skin`, signed in, with the library loaded. */
async function start(skin: Skin) {
  localStorage.clear();
  localStorage.setItem('jukie.skin', skin);
  history.replaceState(null, '', '/library');
  (window as unknown as { __mockMusicKit: { isAuthorized: boolean } }).__mockMusicKit.isAuthorized = true;
  container = document.body.appendChild(document.createElement('div'));
  diagnostics = [];
  warnings = [];
  vi.spyOn(console, 'error').mockImplementation((...args) => void warnings.push(args.map(String).join(' ')));
  app = bootApp(container, { onDiagnostic: (d) => diagnostics.push(d) });
  await vi.waitFor(() => expect(app.services.library.tracks.length).toBeGreaterThan(0), WAIT);
  await vi.waitFor(() => expect(text(container)).toContain('My Library'), WAIT);
}

afterEach(() => {
  app?.unmount();
  container?.remove();
  vi.restoreAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

/** A mouse tap: Remochi's list rows select on mouse down, Onyx's and buttons on click. */
function tap(element: HTMLElement) {
  for (const type of ['mousedown', 'mouseup', 'click']) element.dispatchEvent(new MouseEvent(type, { bubbles: true }));
}

async function visit(path: string, expected: string | RegExp) {
  app.services.router.navigate(path);
  await vi.waitFor(() => expect(text(container)).toMatch(expected), WAIT);
}

describe.each<Skin>(['remochi', 'onyx'])('the %s view', (skin) => {
  beforeEach(() => start(skin));

  it('draws the shell: navigation, the library, and the player', () => {
    const nav = text(container);
    for (const label of ['Songs', 'Artists', 'Albums', 'Playlists', 'Road Trip', 'Search', 'Now Playing', 'Settings']) {
      expect(nav).toContain(label);
    }
    expect(container.querySelector(skin === 'onyx' ? '.onyx.jukie-skin-onyx' : '.jukie-skin-remochi')).not.toBeNull();
    expect(container.querySelector('.jukie-player')).not.toBeNull();
  });

  it('shows every screen the URLs name, with the library in it', async () => {
    await visit('/library/songs', /Songs\s*\(?68/i);
    await visit('/library/albums', /Albums\s*\(?\d+/i);
    await visit('/library/artists', /Artists\s*\(?7/i);
    await visit('/library/genres', /Genres\s*\(?4/i);
    await visit('/library/playlists', /Playlists\s*\(?3/i);
    await visit('/library/playlists/p.pl0', /Songs for the long way round/);
    await visit('/library/genres/genre-0', /Genre/i);
    await visit('/search', /Search/);
    await visit('/now-playing', /Nothing playing/);
    await visit('/settings', /Appearance/);
    await visit('/library', /My Library/i);

    expect(diagnostics.map((d) => `${d.code} ${d.path} ${d.message}`)).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('plays a song when its row is tapped, and shows it across the app', async () => {
    await visit('/library/songs', /Songs\s*\(?68/i);
    const list = find(app, 'jukie.TrackList', 'list')!;
    await vi.waitFor(() => expect(container.querySelector('[data-letter]')).not.toBeNull(), WAIT);
    const first = list.tracks[0];

    // The first row, as a mouse would tap it.
    tap(container.querySelector('[data-letter]')!.firstElementChild as HTMLElement);
    await vi.waitFor(() => expect(app.services.player.isPlaying).toBe(true), WAIT);
    expect(app.services.player.currentTrack!.id).toBe(first.id);
    // The whole list is the queue, so skipping works.
    expect(app.services.player.queue).toHaveLength(list.tracks.length);

    // The navigation's top shows the track, and now playing has its title and album.
    await vi.waitFor(() => expect(text(container)).toContain(first.artist), WAIT);
    await visit('/now-playing', new RegExp(first.title));
    expect(text(container)).toContain(first.album);
    expect(diagnostics).toEqual([]);
  });

  it('opens a drill-down that piles up across sections, and goes back', async () => {
    await visit('/library/artists', /Artists\s*\(?7/i);

    // What a list raises when one of its rows is tapped: the shell turns it into a panel.
    const opened = (kind: string, id: string, title = '') => {
      const list = [...descendants(app.root!)].filter((c) => c.kind === kind).at(-1)!;
      list.doOpen({ id, item: { title } });
    };

    opened('jukie.EntityList', 'r.ar1', 'Aurora Lane');
    await vi.waitFor(() => expect(text(container)).toMatch(/Aurora Lane.*3 albums/), WAIT);
    expect(app.services.router.pathname).toBe('/library/artists/r.ar1');

    // The artist's albums are the last EntityList on screen.
    await vi.waitFor(() => expect(text(container)).toMatch(/Orbit Hours/), WAIT);
    opened('jukie.EntityList', 'l.al10');
    await vi.waitFor(() => expect(text(container)).toMatch(/4 tracks/), WAIT);
    expect(app.services.router.pathname).toBe('/library/albums/l.al10');

    // The Back control on the top panel returns to the artist.
    const back = [...container.querySelectorAll<HTMLElement>('.jukie-back')].at(-1)!;
    tap(back);
    await vi.waitFor(() => expect(app.services.router.pathname).toBe('/library/artists/r.ar1'), WAIT);

    expect(diagnostics.map((d) => `${d.code} ${d.message}`)).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('has a Now Playing button on the player bar, which is how a phone gets there', async () => {
    const button = () => container.querySelector<HTMLElement>('.jukie-player [aria-label="Now playing"]')!;
    expect(button()).not.toBeNull();
    expect(app.services.router.pathname).toBe('/library');

    tap(button());
    await vi.waitFor(() => expect(app.services.router.pathname).toBe('/now-playing'), WAIT);
    await vi.waitFor(() => expect(text(container)).toMatch(/Nothing playing/), WAIT);
    expect(diagnostics).toEqual([]);
  });

  it('switches to the other view of the app without losing the library or the song playing', async () => {
    await app.services.player.play(app.services.library.tracks, 4);
    const title = app.services.player.currentTrack!.title;

    app.services.settings.setSkin(skin === 'remochi' ? 'onyx' : 'remochi');
    const other = skin === 'remochi' ? '.onyx.jukie-skin-onyx' : '.jukie-skin-remochi';
    await vi.waitFor(() => expect(container.querySelector(other)).not.toBeNull(), WAIT);
    await vi.waitFor(() => expect(text(container)).toContain('Road Trip'), WAIT);

    expect(app.services.player.currentTrack!.title).toBe(title);
    expect(app.services.library.tracks.length).toBeGreaterThan(0);
    expect(app.services.settings.skin).toBe(skin === 'remochi' ? 'onyx' : 'remochi');
    expect(diagnostics).toEqual([]);
  });

  it('shows the login screen when signed out', async () => {
    await app.services.auth.logout();
    await vi.waitFor(() => expect(text(container)).toContain('Sign in with Apple Music'), WAIT);
    expect(text(container)).toContain('An unofficial Apple Music client');
    expect(app.services.library.tracks).toEqual([]);
  });
});

/** What the Remochi view takes from Pyxis's visual identity, and that Onyx takes none of it. */
describe('the Pyxis identity in the Remochi view', () => {
  const tile = (label: string) => container.querySelector(`[aria-label="${label}"]`)!;

  it('heads each section as a pane: its name, its count in a badge, and commands as words', async () => {
    await start('remochi');
    await visit('/library/songs', /Songs\s*\(?68/i);
    const strip = container.querySelector('.jukie-strip')!;
    expect(strip.querySelector('.mochi-header-content')!.textContent).toBe('Songs');
    expect(strip.querySelector('.mochi-badge')!.textContent).toContain('68');
    expect(strip.querySelector('[aria-label="Search"]')!.textContent).toContain('Search');
    expect(strip.querySelector('.jukie-tile')).toBeNull();
  });

  it('puts what is playing at the top of the menu, and the playing song in a tinted row', async () => {
    await start('remochi');
    await visit('/library/songs', /Songs\s*\(?68/i);
    // The menu's top is the app's name until something plays.
    const chip = () => container.querySelector<HTMLElement>('[data-duyo-kind="jukie.NowPlayingTile"]')!;
    expect(chip().style.display).toBe('none');
    await vi.waitFor(() => expect(container.querySelector('[data-letter]')).not.toBeNull(), WAIT);

    tap(container.querySelector('[data-letter]')!.firstElementChild as HTMLElement);
    await vi.waitFor(() => expect(chip().style.display).not.toBe('none'), WAIT);
    const playing = app.services.player.currentTrack!;
    expect(chip().textContent).toContain(playing.title);
    expect(chip().textContent).toContain(playing.artist);
    expect(container.querySelector('.jukie-row-active')).not.toBeNull();
  });

  it('shows what is on as the accent light on the bar, and the position along its edge', async () => {
    await start('remochi');
    await app.services.player.play(app.services.library.tracks, 0);
    await vi.waitFor(() => expect(container.querySelector('.jukie-edge')).not.toBeNull(), WAIT);

    expect(tile('Shuffle').classList.contains('jukie-on')).toBe(false);
    app.services.player.toggleShuffle();
    await vi.waitFor(() => expect(tile('Shuffle').classList.contains('jukie-on')).toBe(true), WAIT);

    app.services.player.cycleRepeat(); // all
    app.services.player.cycleRepeat(); // one
    await vi.waitFor(() => expect(tile('Repeat').classList.contains('jukie-on-one')).toBe(true), WAIT);
    expect(tile('Play or pause').classList.contains('jukie-tile-accent')).toBe(true);
  });

  it('lights the Now Playing button while that page is open', async () => {
    await start('remochi');
    const button = () => tile('Now playing');
    expect(button().classList.contains('jukie-on')).toBe(false);
    await visit('/now-playing', /Nothing playing/);
    await vi.waitFor(() => expect(button().classList.contains('jukie-on')).toBe(true), WAIT);
    await visit('/library/songs', /Songs\s*\(?68/i);
    await vi.waitFor(() => expect(button().classList.contains('jukie-on')).toBe(false), WAIT);
  });

  it('is only the Remochi view: Onyx keeps its own header and none of the strip', async () => {
    await start('onyx');
    await visit('/library/songs', /Songs\s*\(?68/i);
    expect(container.querySelector('.onyx-header')).not.toBeNull();
    for (const remochiOnly of ['.jukie-strip', '.jukie-tile', '.jukie-edge', '.jukie-hero']) {
      expect(container.querySelector(remochiOnly)).toBeNull();
    }
  });
});

describe('the Remochi view\'s theme', () => {
  const theme = () => app.root!.resolvedTheme;
  const toggle = () => [...descendants(app.root!)].find((c) => c.name === 'dark')!;

  it('is switched by the Dark mode toggle in Settings, and the toggle follows the theme', async () => {
    await start('remochi');
    await visit('/settings', /Appearance/);
    await vi.waitFor(() => expect(theme()).toBe('dark'), WAIT);
    expect(toggle().value).toBe(true);

    // The toggle raises onChange when it is flipped; the view turns it into the theme.
    toggle().doChange({ value: false });
    await vi.waitFor(() => expect(theme()).toBe('light'), WAIT);

    toggle().doChange({ value: true });
    await vi.waitFor(() => expect(theme()).toBe('dark'), WAIT);

    // And the other way round: the theme changed from elsewhere moves the toggle.
    app.root!.setTheme('light');
    await vi.waitFor(() => expect(toggle().value).toBe(false), WAIT);
  });

  // jsdom has no layout, so it cannot reproduce the loop itself (the test above passed with it):
  // this pins the workaround in widgets/Menu.tsx. Real check: flip Dark mode in a browser.
  it('marks the current page without the attribute that loops Remochi\'s menu on a theme change', async () => {
    await start('remochi');
    await visit('/settings', /Appearance/);
    const menu = container.querySelector('.jukie-nav')!;
    await vi.waitFor(() => expect(menu.querySelector('.mochi-sliding-menu-item--active [aria-current="true"]')?.textContent).toBe('Settings'), WAIT);
    expect(menu.querySelector('[aria-current="page"]')).toBeNull();
  });

  it('leaves the menu as words, with no icons', async () => {
    await start('remochi');
    const menu = container.querySelector('.jukie-nav')!;
    expect(menu.querySelectorAll('.mochi-sliding-menu-item').length).toBeGreaterThan(5);
    expect(menu.querySelector('.mochi-sliding-menu-item [aria-hidden="true"][style*="background-image"]')).toBeNull();
    expect(menu.querySelector('.mochi-sliding-menu-item img')).toBeNull();
  });
});
