import { adapt } from '@duyojs/duyo/react';
import { useRef } from 'react';
import * as R from 'remochi';

import { services, type Skin } from '../services';
import type { Track } from '../types/music';
import { fmt } from './util';

interface Props {
  positionMs: number;
  durationMs: number;
  skin: Skin;
  onScrub: (ms: number) => void;
  onSeek: (ms: number) => void;
}

function ScrubberView({ positionMs, durationMs, skin, onScrub, onSeek }: Props) {
  const isSeeking = useRef(false);
  // null = not currently dragging; number = ms position during drag
  const seekMs = useRef<number | null>(null);

  const sliderValue = durationMs > 0 ? Math.min(100, (positionMs / durationMs) * 100) : 0;
  const shown = isSeeking.current && seekMs.current !== null
    ? Math.min(100, (seekMs.current / (durationMs || 1)) * 100)
    : sliderValue;

  // remochi's Slider only reads `value` on mount (no effect syncing it afterward), so it never
  // visually tracks playback on its own: remount it once a second to pick up the new position.
  // The key is only allowed to change while NOT seeking, so the drag-start transition itself
  // never changes the key (which would remount the Slider and kill the gesture instantly,
  // along with its window-level mouse listeners).
  const scrubKey = useRef(0);
  if (!isSeeking.current) scrubKey.current = Math.floor(positionMs / 1000);

  const onChange = (v: number) => {
    const ms = (v / 100) * durationMs;
    seekMs.current = ms; // always update, even when ms === 0
    if (isSeeking.current) onScrub(ms);
  };

  const begin = () => {
    isSeeking.current = true;
    seekMs.current = positionMs; // capture current position as drag start
  };

  const end = () => {
    isSeeking.current = false;
    // seekMs.current may be 0 (valid!) so check for null explicitly
    if (seekMs.current !== null) onSeek(seekMs.current);
    seekMs.current = null;
  };

  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
      {skin === 'remochi' && durationMs > 0 && <div className="jukie-edge" style={{ width: `${sliderValue}%` }} />}
      <span style={{ fontSize: 12, opacity: 0.6, minWidth: 36, textAlign: 'right' }}>{fmt(positionMs)}</span>
      <div style={{ flex: 1 }} onMouseDown={begin} onMouseUp={end}>
        {skin === 'onyx' ? (
          <input
            className="jukie-range"
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={shown}
            aria-label="Position"
            onChange={(e) => onChange(Number(e.target.value))}
          />
        ) : (
          <R.Slider key={scrubKey.current} width="100%" value={shown} onChange={onChange} />
        )}
      </div>
      <span style={{ fontSize: 12, opacity: 0.6, minWidth: 36 }}>{durationMs > 0 ? fmt(durationMs) : '--:--'}</span>
    </div>
  );
}

/**
 * The playback position: the time, a slider and the length. Dragging follows the finger or
 * pointer and seeks when it lets go. It reads and drives the player service.
 */
export const scrubber = adapt({
  name: 'jukie.Scrubber',
  component: ScrubberView,
  props: () => ({
    positionMs: services.player.get('positionMs'),
    durationMs: (services.player.get('currentTrack') as Track | null)?.durationMs ?? 0,
    skin: services.settings.get('skin'),
    onScrub: (ms: number) => services.player.scrub(ms),
    onSeek: (ms: number) => services.player.seek(ms),
  }),
});
