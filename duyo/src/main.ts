import '@duyojs/duyo/onyx/css';
import '@duyojs/duyo/remochi/css';
import './app.css';

import { bootApp } from './boot';

const app = bootApp(document.getElementById('root')!);

// Handy in devtools: jukie.services.player.currentTrack, jukie.runtime.diagnostics
Object.assign(window, { jukie: { runtime: app.runtime, services: app.services, app } });

// Kinds register once per page; a code change reloads rather than re-registering.
import.meta.hot?.on('vite:beforeUpdate', () => location.reload());
