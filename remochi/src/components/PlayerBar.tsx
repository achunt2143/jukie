import { useRef } from 'react';
import { Button, Slider } from 'remochi';
import { usePlayer } from '@/store/PlayerStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import * as playerApi from '@/api/player';
import SpriteIcon from '@/components/SpriteIcon';
import btnControlsPlay from '@/assets/img/btn_controls_play.png';
import btnControlsRepeat from '@/assets/img/btn_controls_repeat.png';
import btnControlsShuffle from '@/assets/img/btn_controls_shuffle.png';
import btnControlsPrev from '@/assets/img/btn_controls_prev.png';
import btnControlsNext from '@/assets/img/btn_controls_next.png';

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function PlayerBar() {
  const { state, dispatch } = usePlayer();
  const { currentTrack, isPlaying, positionMs, shuffle, repeat } = state;
  const isNarrow = useMediaQuery('(max-width: 768px)');

  const isSeeking = useRef(false);
  // null = not currently dragging; number = ms position during drag
  const seekMs = useRef<number | null>(null);

  const duration = currentTrack?.durationMs ?? 0;
  const sliderValue = duration > 0
    ? Math.min(100, (positionMs / duration) * 100)
    : 0;

  // remochi's Slider only reads `value` on mount (no effect syncing it
  // afterward), so it never visually tracks playback on its own — remount it
  // once a second to pick up the new position. The key is only allowed to
  // change while NOT seeking, so the drag-start transition itself never
  // changes the key (which would remount the Slider and kill the gesture
  // instantly, along with its window-level mouse listeners).
  const scrubKey = useRef(0);
  if (!isSeeking.current) {
    scrubKey.current = Math.floor(positionMs / 1000);
  }

  const scrubber = (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
      <span style={{ fontSize: 12, opacity: 0.6, minWidth: 36, textAlign: 'right' }}>{fmt(positionMs)}</span>
      <div
        style={{ flex: 1 }}
        onMouseDown={() => {
          isSeeking.current = true;
          seekMs.current = positionMs; // capture current position as drag start
        }}
        onMouseUp={() => {
          isSeeking.current = false;
          // seekMs.current may be 0 (valid!) so check for null explicitly
          if (seekMs.current !== null) {
            playerApi.seek(seekMs.current);
          }
          seekMs.current = null;
        }}
      >
        <Slider
          key={scrubKey.current}
          width="100%"
          value={
            isSeeking.current && seekMs.current !== null
              ? Math.min(100, (seekMs.current / (duration || 1)) * 100)
              : sliderValue
          }
          onChange={(v: number) => {
            const ms = (v / 100) * duration;
            seekMs.current = ms; // always update, even when ms === 0
            if (isSeeking.current) {
              dispatch({ type: 'MK_TIME', positionMs: ms });
            }
          }}
        />
      </div>
      <span style={{ fontSize: 12, opacity: 0.6, minWidth: 36 }}>
        {duration > 0 ? fmt(duration) : '--:--'}
      </span>
    </div>
  );

  const shuffleButton = (
    <Button
      onClick={() => {
        const next = !shuffle;
        dispatch({ type: 'TOGGLE_SHUFFLE' });
        playerApi.setShuffle(next);
      }}
    >
      {/* webOS sprite: frame 0 = off, frame 1 = on — already color-coded */}
      <SpriteIcon src={btnControlsShuffle} frame={shuffle ? 1 : 0} frameWidth={32} frameHeight={32} totalFrames={2} displayWidth={18} displayHeight={18} />
    </Button>
  );

  const transportButtons = (
    <>
      <Button onClick={() => playerApi.skipPrev()}>
        <img src={btnControlsPrev} alt="Previous" width={18} height={18} />
      </Button>
      <Button onClick={() => {
        if (isPlaying) playerApi.pause();
        else playerApi.resume();
      }}>
        {/* webOS sprite: frame 0 = play, frame 1 = pause */}
        <SpriteIcon src={btnControlsPlay} frame={isPlaying ? 1 : 0} frameWidth={32} frameHeight={32} totalFrames={2} displayWidth={20} displayHeight={20} />
      </Button>
      <Button onClick={() => playerApi.skipNext()}>
        <img src={btnControlsNext} alt="Next" width={18} height={18} />
      </Button>
      <Button
        onClick={() => {
          const next = repeat === 'none' ? 'all' : repeat === 'all' ? 'one' : 'none';
          dispatch({ type: 'CYCLE_REPEAT' });
          playerApi.setRepeat(next);
        }}
      >
        {/* webOS sprite: frame 0 = off, frame 1 = repeat all, frame 2 = repeat one —
            already encodes the on/off state as color, so no variant="blue" needed here */}
        <SpriteIcon
          src={btnControlsRepeat}
          frame={repeat === 'none' ? 0 : repeat === 'all' ? 1 : 2}
          frameWidth={32}
          frameHeight={32}
          totalFrames={3}
          displayWidth={18}
          displayHeight={18}
        />
      </Button>
    </>
  );

  return (
    <div style={{
      gridArea: 'player',
      borderTop: '1px solid var(--mochi-border)',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      padding: isNarrow ? '8px 12px' : '10px 24px',
    }}>
      {/* {currentTrack && (
        <div style={{ textAlign: 'center', overflow: 'hidden' }}>
          <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
            {currentTrack.title}
          </div>
          <div style={{ fontSize: 12, opacity: 0.6, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
            {currentTrack.artist}
          </div>
        </div>
      )} */}

      {isNarrow ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center' }}>{scrubber}</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            {shuffleButton}
            {transportButtons}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {transportButtons}
          </div>
          {scrubber}
          {shuffleButton}
        </div>
      )}
    </div>
  );
}
