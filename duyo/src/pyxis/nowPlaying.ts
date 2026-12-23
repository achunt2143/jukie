import { services, watch } from '../services';
import type { Track } from '../types/music';

/**
 * Tells Pyxis what Jukie is playing, and does what Pyxis asks: `org.pyxis.media` over the
 * bridge (`window.pyxis`). Outside Pyxis there is no bridge and this does nothing.
 *
 * Position is not streamed. It is sent when the track or play state changes, and when it
 * moves somewhere playing alone would not have taken it (a seek).
 */
export interface Bus {
  callService(service: string, method: string, params?: Record<string, unknown>): Promise<unknown>;
  addEventListener(service: string, event: string, callback: (data: unknown) => void): () => void;
}

interface Command {
  verb: 'play' | 'pause' | 'next' | 'previous' | 'seek' | 'stop';
  /** Seconds, for `seek`. */
  position?: number;
}

/** How far the position may stray from what was last sent before it is sent again. */
const DRIFT_MS = 2000;

/** Echo takes a small `data:` image or nothing: never a URL for the shell to fetch. */
async function coverData(url: string): Promise<string | undefined> {
  try {
    const blob = await (await fetch(url)).blob();
    if (!/^image\/(png|jpeg|webp)$/.test(blob.type)) return undefined;
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

/** Publishes the player until the returned function is called. */
export function connectNowPlaying(bus: Bus): () => void {
  const player = services.player;
  let live = true;
  let announced = false;
  let sent = { position: 0, at: 0, playing: false };
  let cover: { url?: string; data?: string } = {};

  const call = (method: string, params: Record<string, unknown>) =>
    bus.callService('media', method, params).catch((error) => console.debug(`[pyxis] media.${method}:`, error));

  function publish() {
    const track = player.currentTrack as Track | null;
    if (!track) {
      if (announced) void call('release', {});
      announced = false;
      return;
    }
    announced = true;
    sent = { position: player.positionMs, at: Date.now(), playing: player.isPlaying };
    void call('update', {
      status: player.isPlaying ? 'playing' : 'paused',
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: cover.url === track.albumArtUrl ? cover.data : undefined,
      duration: track.durationMs / 1000,
      position: player.positionMs / 1000,
      can: ['play', 'pause', 'next', 'previous', 'seek'],
    });
  }

  /** A new track goes out at once, and again when its cover has been read. */
  function trackChanged() {
    publish();
    const url = (player.currentTrack as Track | null)?.albumArtUrl;
    if (!url || url === cover.url) return;
    cover = { url };
    void coverData(url).then((data) => {
      if (!live || cover.url !== url || !data) return;
      cover.data = data;
      publish();
    });
  }

  function positionChanged() {
    if (!announced) return;
    const expected = sent.position + (sent.playing ? Date.now() - sent.at : 0);
    if (Math.abs(player.positionMs - expected) > DRIFT_MS) publish();
  }

  const off = [
    bus.addEventListener('media', 'CommandRequested', (data) => {
      const { verb, position } = data as Command;
      if (verb === 'play' && !player.isPlaying) player.togglePlayPause();
      else if ((verb === 'pause' || verb === 'stop') && player.isPlaying) player.togglePlayPause();
      else if (verb === 'next') player.next();
      else if (verb === 'previous') player.previous();
      else if (verb === 'seek' && typeof position === 'number') player.seek(position * 1000);
    }),
  ];
  // `watch` lasts as long as the player; `live` ends it sooner.
  watch(player, player, 'currentTrack', () => live && trackChanged());
  watch(player, player, 'isPlaying', () => live && publish());
  watch(player, player, 'positionMs', () => live && positionChanged());
  trackChanged();

  return () => {
    live = false;
    off.forEach((stop) => stop());
    if (announced) void call('release', {});
  };
}

/** Connects when the bridge is there, or as soon as it arrives. */
export function connectToPyxis(): void {
  const bridge = () => (window as unknown as { pyxis?: Bus }).pyxis;
  const connect = () => {
    const bus = bridge();
    if (bus) connectNowPlaying(bus);
  };
  if (bridge()) connect();
  else window.addEventListener('pyxisReady', connect, { once: true });
}
