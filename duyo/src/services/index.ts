import { kind, type Component, type Runtime } from '@duyojs/duyo';

import type { AuthService } from './Auth';
import type { LibraryService } from './Library';
import type { PlayerService } from './Player';
import type { RouterService } from './Router';
import type { SettingsService } from './Settings';
import type { ViewportService } from './Viewport';

// Each file declares its kind when it loads.
import './Auth';
import './Library';
import './Player';
import './Router';
import './Settings';
import './Viewport';

export type { AuthService, LibraryService, PlayerService, RouterService, SettingsService, ViewportService };
export type { LibraryViewMode, Skin } from './Settings';

/**
 * The app's long-lived state, as Enyo apps kept theirs: non-visual components with
 * published properties. They belong to no screen, so skins can come and go without
 * losing the library or interrupting playback.
 */
export interface Services {
  runtime: Runtime;
  auth: AuthService;
  library: LibraryService;
  player: PlayerService;
  router: RouterService;
  settings: SettingsService;
  viewport: ViewportService;
}

kind({
  name: 'jukie.Services',
  components: [
    { name: 'auth', kind: 'jukie.Auth' },
    { name: 'library', kind: 'jukie.Library' },
    { name: 'player', kind: 'jukie.Player' },
    { name: 'router', kind: 'jukie.Router' },
    { name: 'settings', kind: 'jukie.Settings' },
    { name: 'viewport', kind: 'jukie.Viewport' },
  ],
});

/** Filled by `bootServices`; screens and widgets read their state from here. */
export const services = {} as Services;

/**
 * Creates the services on `runtime` and wires them to each other: the library loads when
 * the user signs in and is forgotten when they sign out.
 */
export function bootServices(runtime: Runtime): Services {
  const root = runtime.create({ kind: 'jukie.Services' });
  Object.assign(services, {
    runtime,
    auth: root.$.auth,
    library: root.$.library,
    player: root.$.player,
    router: root.$.router,
    settings: root.$.settings,
    viewport: root.$.viewport,
  });

  const syncLibrary = () => (services.auth.authorized ? services.library.load() : services.library.reset());
  watch(root, services.auth, 'authorized', syncLibrary);

  return services;
}

/**
 * Calls `fn` whenever one of `keys` changes on `target`, until `owner` is destroyed.
 * This is how a screen follows a service: `watch(this, services.player, 'currentTrack', ...)`.
 */
export function watch(owner: Component, target: Component, keys: string | string[], fn: () => void): void {
  const wanted = Array.isArray(keys) ? keys : [keys];
  const off = services.runtime.subscribeScoped(({ target: changed, key, destroyed }) => {
    // A component being destroyed is not a change to what it held.
    if (destroyed) return;
    if (changed === target && (key === undefined || wanted.includes(key))) fn();
  });
  owner.onDestroy(off);
}
