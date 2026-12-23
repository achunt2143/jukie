import { createRuntime, type Runtime } from '@duyojs/duyo';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { bootServices, services } from '../services';
import type { Track } from '../types/music';
import { connectNowPlaying, type Bus } from './nowPlaying';

const track: Track = { id: '1', title: 'Velvet Song', artist: 'Aurora Lane', album: 'Orbit Hours', durationMs: 200_000 };

let runtime: Runtime;
let calls: Array<[string, Record<string, unknown>]>;
let ask: (data: unknown) => void;
let bus: Bus;

beforeEach(() => {
  runtime = createRuntime();
  bootServices(runtime);
  calls = [];
  bus = {
    callService: async (_service, method, params = {}) => void calls.push([method, params]),
    addEventListener: (_service, _event, callback) => {
      ask = callback;
      return () => {};
    },
  };
});

afterEach(() => runtime.destroy());

const last = () => calls.at(-1)!;

describe('now playing on Pyxis', () => {
  it('says nothing until there is a track, then what is playing, and lets go after', () => {
    connectNowPlaying(bus);
    expect(calls).toEqual([]);

    services.player.setCurrentTrack(track);
    services.player.setIsPlaying(true);
    expect(last()[0]).toBe('update');
    expect(last()[1]).toMatchObject({ status: 'playing', title: 'Velvet Song', duration: 200, position: 0 });
    // The bridge stamps the app's id; the page does not claim one.
    expect(last()[1]).not.toHaveProperty('appId');

    services.player.setCurrentTrack(null);
    expect(last()[0]).toBe('release');
  });

  it('sends the position after a seek, not as the song plays along', () => {
    connectNowPlaying(bus);
    services.player.setCurrentTrack(track);
    const sent = calls.length;

    services.player.setPositionMs(500);
    expect(calls).toHaveLength(sent);
    services.player.setPositionMs(90_000);
    expect(last()[1]).toMatchObject({ position: 90 });
  });

  it('does what Pyxis asks, and only changes state when it needs to', () => {
    connectNowPlaying(bus);
    const toggle = vi.spyOn(services.player, 'togglePlayPause').mockImplementation(() => {});
    const next = vi.spyOn(services.player, 'next').mockImplementation(() => {});
    const seek = vi.spyOn(services.player, 'seek').mockImplementation(() => {});

    ask({ verb: 'pause' }); // already paused
    expect(toggle).not.toHaveBeenCalled();
    ask({ verb: 'play' });
    expect(toggle).toHaveBeenCalledTimes(1);
    ask({ verb: 'next' });
    expect(next).toHaveBeenCalled();
    ask({ verb: 'seek', position: 12 });
    expect(seek).toHaveBeenCalledWith(12_000);
  });
});
