import { adapt } from '@duyojs/duyo/react';
import { useEffect, useRef, useState } from 'react';

import { services } from '../services';
import type { Track } from '../types/music';
import { IconView } from './Icon';
import { IMAGES } from './images';

const MAX_CURRENT_SIZE = 320;
const MIN_CURRENT_SIZE = 140;
const SIDE_RATIO = 0.625; // matches the old fixed 200/320 side-to-current ratio
const GAP = 16;

type Role = 'prev' | 'current' | 'next';

// Keyed by track.id and absolutely positioned so that when the active track changes, a cover
// that shifts role (current -> prev, next -> current) is the *same* DOM node with new
// position/size: CSS transitions animate that move instead of an instant swap in place.
function Cover({
  track,
  role,
  size,
  offset,
  onClick,
  overlay,
}: {
  track: Track;
  role: Role;
  size: number;
  offset: number;
  onClick?: () => void;
  overlay?: 'playing' | 'paused';
}) {
  const x = role === 'prev' ? -offset : role === 'next' ? offset : 0;
  const faded = role !== 'current';

  return (
    <div
      className="jukie-cover"
      onClick={onClick}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: size,
        height: size,
        transform: `translate(-50%, -50%) translateX(${x}px)`,
        transition:
          'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), width 0.4s cubic-bezier(0.4, 0, 0.2, 1), height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.4s ease, box-shadow 0.4s ease',
        borderRadius: 12,
        overflow: 'hidden',
        background: 'var(--jukie-surface)',
        boxShadow: faded ? undefined : '0 12px 40px rgba(0,0,0,0.35)',
        opacity: faded ? 0.45 : 1,
        cursor: onClick ? 'pointer' : undefined,
        zIndex: role === 'current' ? 1 : 0,
      }}
    >
      <img src={track.albumArtUrl || IMAGES.flowCover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      {overlay && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.25)' }}>
          <img src={overlay === 'playing' ? IMAGES.pauseBadge : IMAGES.playBadge} alt="" style={{ width: '30%', height: '30%' }} />
        </div>
      )}
    </div>
  );
}

interface Props {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  narrow: boolean;
}

function NowPlayingView({ currentTrack, queue, queueIndex, isPlaying, narrow }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => setContainerWidth(entries[0]!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [currentTrack === null]);

  const prevTrack = queue[queueIndex - 1];
  const nextTrack = queue[queueIndex + 1];

  // Sizes derive from the measured container width so prev/next peek in from the edges
  // (clipped by the container's own overflow:hidden) rather than overflowing or vanishing
  // entirely once the viewport can't fit all three covers at full size.
  const currentSize = containerWidth > 0
    ? Math.min(MAX_CURRENT_SIZE, Math.max(MIN_CURRENT_SIZE, containerWidth * 0.5))
    : MAX_CURRENT_SIZE;
  const sideSize = currentSize * SIDE_RATIO;
  const sideOffset = currentSize / 2 + GAP + sideSize / 2;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 32,
        minHeight: `calc(100vh - 80px - 16px${narrow ? ' - 64px' : ''})`,
        padding: 32,
        textAlign: 'center',
      }}
    >
      {currentTrack ? (
        <>
          <div>
            <div className="jukie-now-title" style={{ fontSize: 26, fontWeight: 700 }}>{currentTrack.title}</div>
            <div className="jukie-accent-word" style={{ fontSize: 16, marginTop: 4 }}>{currentTrack.artist}</div>
            <div style={{ fontSize: 13, opacity: 0.5, marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <IconView glyph="note" /> {currentTrack.album}
            </div>
          </div>

          <div ref={containerRef} style={{ position: 'relative', width: '100%', maxWidth: 760, height: currentSize, overflow: 'hidden' }}>
            {prevTrack && (
              <Cover key={prevTrack.id} track={prevTrack} role="prev" size={sideSize} offset={sideOffset} onClick={() => services.player.previous()} />
            )}
            <Cover
              key={currentTrack.id}
              track={currentTrack}
              role="current"
              size={currentSize}
              offset={sideOffset}
              onClick={() => services.player.togglePlayPause()}
              overlay={isPlaying ? 'playing' : 'paused'}
            />
            {nextTrack && (
              <Cover key={nextTrack.id} track={nextTrack} role="next" size={sideSize} offset={sideOffset} onClick={() => services.player.next()} />
            )}
          </div>
        </>
      ) : (
        <div style={{ opacity: 0.6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <img src={IMAGES.flowCover} alt="" width={200} height={200} style={{ borderRadius: 12 }} />
          <div style={{ fontSize: 18 }}>Nothing playing</div>
        </div>
      )}
    </div>
  );
}

/**
 * The now-playing screen's body: the track's title, artist and album over a row of covers,
 * the current one large with the queue's previous and next peeking in. Tapping the current
 * cover plays or pauses; the others skip. It reads and drives the player service.
 */
export const nowPlaying = adapt({
  name: 'jukie.NowPlaying',
  component: NowPlayingView,
  props: () => ({
    currentTrack: services.player.get('currentTrack'),
    queue: services.player.get('queue'),
    queueIndex: services.player.get('queueIndex'),
    isPlaying: services.player.get('isPlaying'),
    narrow: services.viewport.get('narrow'),
  }),
});
