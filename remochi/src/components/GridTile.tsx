import { forwardRef } from 'react';
import playAlbumArtItem from '@/assets/img/play_albumartitem.png';
import pauseAlbumArtItem from '@/assets/img/pause_albumartitem.png';

interface Props {
  title: string;
  subtitle: string;
  artUrl?: string;
  fallbackIcon: React.ReactNode;
  onClick: () => void;
  // Set when this tile's album/artist matches the current track, to overlay
  // the webOS play/pause "album art item" badge — mirrors the ▶ Badge shown
  // on the active row in TrackList, just at grid-tile scale.
  playState?: 'playing' | 'paused';
}

const GridTile = forwardRef<HTMLDivElement, Props>(function GridTile(
  { title, subtitle, artUrl, fallbackIcon, onClick, playState },
  ref,
) {
  return (
    <div ref={ref} onClick={onClick} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '1',
        // teardrop: round on three corners, one pulled in — plain circles
        // are reserved for the small 40px list-row thumbnails
        borderRadius: '50% 4% 50% 50%',
        overflow: 'hidden',
        background: 'var(--mochi-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 32,
        color: 'var(--mochi-text-muted)',
      }}>
        {artUrl
          ? <img src={artUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : fallbackIcon}
        {playState && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.25)',
          }}>
            <img
              src={playState === 'playing' ? pauseAlbumArtItem : playAlbumArtItem}
              alt=""
              style={{ width: '45%', height: '45%' }}
            />
          </div>
        )}
      </div>
      <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
      <div style={{ fontSize: 12, opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtitle}</div>
    </div>
  );
});

export default GridTile;
