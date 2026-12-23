import { createRuntime, defaultKindRegistry, type Component, type Runtime, type RuntimeOptions } from '@duyojs/duyo';
import { createOnyxPack } from '@duyojs/duyo/onyx';
import { basePack, createRenderer, installPack, renderInto } from '@duyojs/duyo/react';
import { createRemochiPack } from '@duyojs/duyo/remochi';

import { connectToPyxis } from './pyxis/nowPlaying';
import { viewKind } from './screens/common';
import { bootServices, services, watch, type Services, type Skin } from './services';
import './skins/onyx';
import './skins/remochi';
import { jukiePack } from './widgets';

// The Remochi view has a remochi.ThemeWrapper at its root, and the Onyx view puts the `onyx`
// class on its own root, so neither pack touches the page itself.
const packs = [basePack, createRemochiPack({ theme: false }), createOnyxPack({ body: false }), jukiePack];
for (const pack of packs) installPack(defaultKindRegistry, pack, { skipExisting: true });

export interface App {
  runtime: Runtime;
  services: Services;
  /** The root of the view on screen. */
  readonly root: Component | undefined;
  /** Draws the other view of the app, keeping every service as it is. */
  show(skin: Skin): void;
  unmount(): void;
}

/**
 * Starts Jukie in `container`: the services (the library, the player, who is signed in),
 * then the view the user last chose, in whichever of the two designs that is.
 */
export function bootApp(container: Element, options: { onDiagnostic?: RuntimeOptions['onDiagnostic'] } = {}): App {
  const runtime = createRuntime({
    onDiagnostic: options.onDiagnostic ?? ((d) => console.warn(`[duyo] ${d.code} ${d.path ?? ''}: ${d.message}`, d.hint ?? '')),
  });

  // The app's state lives in services, outside any view of the app, so switching views
  // loses none of it and playback carries on.
  bootServices(runtime);
  connectToPyxis();

  const renderer = createRenderer(packs);
  let mounted: { unmount(): void } | undefined;
  let root: Component | undefined;

  function show(skin: Skin) {
    mounted?.unmount();
    root?.destroy();
    root = runtime.create({ kind: viewKind(skin, 'App') });
    mounted = renderInto(root, renderer, container);
  }

  // Choosing the other view in Settings swaps the whole tree. It waits a tick so the tap that
  // chose it has finished with the tree it is about to replace.
  watch(services.settings, services.settings, 'skin', () => {
    queueMicrotask(() => show(services.settings.skin));
  });

  show(services.settings.skin);
  void services.auth.init().then(() => services.player.attach());

  return {
    runtime,
    services,
    get root() {
      return root;
    },
    show,
    unmount() {
      mounted?.unmount();
      runtime.destroy();
    },
  };
}
