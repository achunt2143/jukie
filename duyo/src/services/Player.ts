import { kind, type Component } from '@duyojs/duyo';

import * as playerApi from '../api/player';
import type { PlayParams, Track } from '../types/music';

/**
 * PlayerService: MusicKit JS v3 events as the single source of truth (the old PlayerStore).
 *
 * v3 event shapes (from the official docs):
 *   nowPlayingItemDidChange  -> callback({ item: MediaItem | undefined })
 *   playbackStateDidChange   -> callback({ state: MusicKit.PlaybackStates })
 *
 * All MK properties live on mk directly: mk.currentPlaybackTime, mk.isPlaying, mk.nowPlayingItem.
 */
export interface PlayerService extends Component {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  positionMs: number;
  shuffle: boolean;
  repeat: 'none' | 'one' | 'all';
  attach(): Promise<void>;
  /** Plays `tracks[index]`, with the whole list as the queue so skip next/prev work. */
  play(tracks: Track[], index: number): Promise<void>;
  togglePlayPause(): void;
  next(): void;
  previous(): void;
  /** Drag feedback: moves the position without seeking. */
  scrub(positionMs: number): void;
  seek(positionMs: number): void;
  toggleShuffle(): void;
  cycleRepeat(): void;
}

/** How often the position is read while playing. The scrubber and clock move once a second. */
const TICK_MS = 250;

const PLAYING = 2; // MusicKit.PlaybackStates.playing

function mkItemToTrack(item: MusicKit.MediaItem): Track {
  const a = item.attributes;
  const pp = (a as unknown as { playParams?: PlayParams }).playParams;
  return {
    id: item.id,
    title: a.name,
    artist: a.artistName,
    album: a.albumName,
    albumArtUrl: a.artwork?.url.replace('{w}', '300').replace('{h}', '300'),
    durationMs: a.durationInMillis,
    playParams: pp,
  };
}

kind({
  name: 'jukie.Player',
  published: {
    currentTrack: null,
    queue: [],
    queueIndex: 0,
    isPlaying: false,
    positionMs: 0,
    shuffle: false,
    repeat: 'none',
  },

  /** Follows MusicKit's own events. Safe to call once MusicKit is configured. */
  async attach() {
    try {
      // playbackStateDidChange: { state: MusicKit.PlaybackStates }
      const onPlaybackState = (event: unknown) => {
        if (this.destroyed) return;
        this.setIsPlaying((event as { state: number }).state === PLAYING);
      };

      // nowPlayingItemDidChange: { item: MediaItem | undefined }
      const onNowPlaying = (event: unknown) => {
        if (this.destroyed) return;
        const item = (event as { item?: MusicKit.MediaItem }).item;
        if (!item) {
          this.setCurrentTrack(null);
          this.setIsPlaying(false);
          this.setPositionMs(0);
          return;
        }
        const track = mkItemToTrack(item);
        const index = (this.queue as Track[]).findIndex((t) => t.id === track.id);
        this.setCurrentTrack(track);
        this.setPositionMs(0);
        if (index >= 0) this.setQueueIndex(index);
      };

      await playerApi.addPlayerListener('playbackStateDidChange', onPlaybackState);
      await playerApi.addPlayerListener('nowPlayingItemDidChange', onNowPlaying);
      this.onDestroy(() => {
        void playerApi.removePlayerListener('playbackStateDidChange', onPlaybackState);
        void playerApi.removePlayerListener('nowPlayingItemDidChange', onNowPlaying);
      });
    } catch {
      // MusicKit is not available yet; the auth service reports why.
    }
  },

  create() {
    this.inherited(arguments);
    this.onDestroy(() => clearInterval(this.ticker));
  },

  /** Polls mk.currentPlaybackTime while playing. */
  isPlayingChanged(_previous: boolean, playing: boolean) {
    clearInterval(this.ticker);
    this.ticker = null;
    if (!playing) return;
    this.ticker = setInterval(() => {
      playerApi.getCurrentTime().then((ms) => {
        if (!this.destroyed && this.isPlaying && !isNaN(ms) && !this.scrubbing) this.setPositionMs(ms);
      });
    }, TICK_MS);
  },

  async play(tracks: Track[], index: number) {
    const track = tracks[index]!;
    // Optimistic: show the track in the player bar immediately, then let MusicKit's events
    // take over as the source of truth.
    this.setCurrentTrack(track);
    this.setPositionMs(0);
    this.setIsPlaying(true);
    this.setQueue(tracks);
    this.setQueueIndex(Math.max(0, tracks.findIndex((t) => t.id === track.id)));
    await playerApi.playTrack(track, tracks, index);
  },

  togglePlayPause() {
    if (this.isPlaying) void playerApi.pause();
    else void playerApi.resume();
  },

  next() {
    void playerApi.skipNext();
  },

  previous() {
    void playerApi.skipPrev();
  },

  scrub(positionMs: number) {
    this.scrubbing = true;
    this.setPositionMs(positionMs);
  },

  seek(positionMs: number) {
    this.scrubbing = false;
    void playerApi.seek(positionMs);
  },

  toggleShuffle() {
    const next = !this.shuffle;
    this.setShuffle(next);
    void playerApi.setShuffle(next);
  },

  cycleRepeat() {
    const next = this.repeat === 'none' ? 'all' : this.repeat === 'all' ? 'one' : 'none';
    this.setRepeat(next);
    void playerApi.setRepeat(next);
  },
});
