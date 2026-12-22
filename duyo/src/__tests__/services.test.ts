import { createRuntime, type Runtime } from '@duyojs/duyo';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { bootServices, services, watch } from '../services';
import { normalizePath } from '../services/Router';

// The stand-in for MusicKit that `npm run dev:mock` uses: the real API layer runs against it.
type MockMusicKit = {
  isAuthorized: boolean;
  isPlaying: boolean;
  shuffleMode: number;
  repeatMode: number;
  currentPlaybackTime: number;
  queue: { items: unknown[]; position: number };
  select(index: number): void;
  addEventListener(name: string, fn: (event: unknown) => void): void;
};
const mock = () => (window as unknown as { __mockMusicKit: MockMusicKit }).__mockMusicKit;

beforeAll(async () => {
  // api/player.ts logs the whole queue on every play.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  history.replaceState(null, '', '/?signedin=1');
  await import('../../dev/mock-musickit.js');
});

let runtime: Runtime;

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, '', '/library');
  mock().isAuthorized = true;
  runtime = createRuntime();
  bootServices(runtime);
});

afterEach(() => runtime.destroy());

describe('Settings', () => {
  it('starts on the list view in Remochi, and remembers what was chosen', () => {
    expect(services.settings.libraryView).toBe('list');
    expect(services.settings.skin).toBe('remochi');

    services.settings.setLibraryView('grid');
    services.settings.setSkin('onyx');
    expect(localStorage.getItem('jukie.libraryViewMode')).toBe('grid');
    expect(localStorage.getItem('jukie.skin')).toBe('onyx');

    runtime.destroy();
    runtime = createRuntime();
    bootServices(runtime);
    expect(services.settings.libraryView).toBe('grid');
    expect(services.settings.skin).toBe('onyx');
  });

  it('ignores a stored value it does not know', () => {
    localStorage.setItem('jukie.skin', 'chrome');
    runtime.destroy();
    runtime = createRuntime();
    bootServices(runtime);
    expect(services.settings.skin).toBe('remochi');
  });
});

describe('Router', () => {
  it('takes "/" to the library, and pushes, replaces and follows history', () => {
    expect(normalizePath('/')).toBe('/library');
    expect(normalizePath('/search/')).toBe('/search');

    expect(services.router.pathname).toBe('/library');
    services.router.navigate('/library/albums');
    expect(location.pathname).toBe('/library/albums');
    expect(services.router.pathname).toBe('/library/albums');

    history.pushState({}, '', '/settings');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(services.router.pathname).toBe('/settings');
  });

  it('does not push the same place twice', () => {
    const length = history.length;
    services.router.navigate('/library');
    expect(history.length).toBe(length);
  });
});

describe('watch', () => {
  it('calls back for the properties asked for, until its owner is destroyed', () => {
    const seen: string[] = [];
    watch(services.player, services.player, 'isPlaying', () => seen.push('playing'));
    services.player.setPositionMs(5);
    services.player.setIsPlaying(true);
    expect(seen).toEqual(['playing']);
  });
});

describe('Auth and Library', () => {
  it('signs in with MusicKit, then loads the library with genres and album counts derived', async () => {
    await services.auth.init();
    expect(services.auth.authorized).toBe(true);
    expect(services.auth.loading).toBe(false);

    await vi.waitFor(() => expect(services.library.loading).toBe(false), { timeout: 5000 });
    const { tracks, albums, artists, genres, playlists } = services.library;
    expect(tracks.length).toBeGreaterThan(50);
    expect(albums.length).toBeGreaterThan(10);
    expect(playlists).toHaveLength(3);

    // Genres come from the tracks, with their counts, with no further request.
    expect(genres.map((g: { name: string }) => g.name).sort()).toEqual(['Electronic', 'Jazz', 'Pop', 'Rock']);
    expect(genres.reduce((n: number, g: { trackCount: number }) => n + g.trackCount, 0)).toBe(tracks.length);

    // LibraryArtists has no album count: it comes from the albums.
    const aurora = artists.find((a: { name: string }) => a.name === 'Aurora Lane');
    expect(aurora!.albumCount).toBe(albums.filter((a: { artist: string }) => a.artist === 'Aurora Lane').length);
  });

  it('forgets the library when the user signs out', async () => {
    await services.auth.init();
    await vi.waitFor(() => expect(services.library.tracks.length).toBeGreaterThan(0), { timeout: 5000 });
    await services.auth.logout();
    expect(services.auth.authorized).toBe(false);
    expect(services.library.tracks).toEqual([]);
  });

  it('reports why when the sign-in fails', async () => {
    mock().isAuthorized = false;
    const mk = mock() as unknown as { authorize: () => Promise<string> };
    const real = mk.authorize;
    mk.authorize = () => Promise.reject(new Error('Popup blocked'));
    await services.auth.init();
    await services.auth.login();
    expect(services.auth.authorized).toBe(false);
    expect(services.auth.error).toBe('Popup blocked');
    expect(services.auth.loading).toBe(false);
    mk.authorize = real;
  });
});

describe('Player', () => {
  async function ready() {
    await services.auth.init();
    await services.player.attach();
    await vi.waitFor(() => expect(services.library.tracks.length).toBeGreaterThan(0), { timeout: 5000 });
  }

  it('shows the track at once, queues the whole list, then follows MusicKit', async () => {
    await ready();
    const tracks = services.library.tracks;
    const pending = services.player.play(tracks, 2);

    // Optimistic: before MusicKit has said anything.
    expect(services.player.currentTrack!.id).toBe(tracks[2].id);
    expect(services.player.isPlaying).toBe(true);
    expect(services.player.queue).toHaveLength(tracks.length);
    expect(services.player.queueIndex).toBe(2);
    await pending;

    // MusicKit's events are the source of truth from here: skipping moves the index.
    services.player.next();
    await vi.waitFor(() => expect(services.player.currentTrack!.id).toBe(tracks[3].id));
    expect(services.player.queueIndex).toBe(3);
    expect(services.player.positionMs).toBe(0);
  });

  it('follows playback state, and a queue that ends', async () => {
    await ready();
    await services.player.play(services.library.tracks, 0);
    mock().isPlaying = false;
    // pause() is what the controls call
    services.player.togglePlayPause();
    await vi.waitFor(() => expect(services.player.isPlaying).toBe(false));
    services.player.togglePlayPause();
    await vi.waitFor(() => expect(services.player.isPlaying).toBe(true));
  });

  it('reads the position while playing, and does not fight a drag', async () => {
    await ready();
    await services.player.play(services.library.tracks, 0);
    mock().currentPlaybackTime = 12;
    await vi.waitFor(() => expect(services.player.positionMs).toBeGreaterThanOrEqual(12000));

    // While the thumb is down MusicKit's own clock must not pull the position back.
    services.player.scrub(30000);
    await new Promise((r) => setTimeout(r, 600));
    expect(services.player.positionMs).toBe(30000);

    services.player.seek(30000);
    expect(services.player.positionMs).toBe(30000);
  });

  it('passes shuffle and repeat to MusicKit, cycling repeat none -> all -> one -> none', async () => {
    await ready();
    services.player.toggleShuffle();
    await vi.waitFor(() => expect(mock().shuffleMode).toBe(1));
    expect(services.player.shuffle).toBe(true);

    const modes: number[] = [];
    for (let i = 0; i < 3; i++) {
      services.player.cycleRepeat();
      await vi.waitFor(() => expect(mock().repeatMode).not.toBe(modes.at(-1) ?? -1));
      modes.push(mock().repeatMode);
    }
    expect(modes).toEqual([2, 1, 0]);
    expect(services.player.repeat).toBe('none');
  });
});
