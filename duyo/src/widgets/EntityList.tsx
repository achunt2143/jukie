import { adapt } from '@duyojs/duyo/react';
import { Fragment, type ReactNode } from 'react';

import { services, type Skin } from '../services';
import type { Track } from '../types/music';
import { IconView, type GlyphName } from './Icon';
import { IMAGES } from './images';
import { LetterBreak, Row, RowList } from './look';
import { groupStarts, scrollToLetter } from './util';

/** One album, artist, playlist or genre, as plain data. */
export interface Entity {
  id: string;
  title: string;
  subtitle?: string;
  artUrl?: string;
}

interface Props {
  items: Entity[];
  layout: 'list' | 'grid';
  grouped: boolean;
  thumbs: boolean;
  round: boolean;
  fallback: GlyphName;
  playMatch: 'none' | 'album' | 'artist';
  current: Track | null;
  playing: boolean;
  skin: Skin;
  onOpen: (item: Entity) => void;
}

function Art({ src, fallback, size, radius, fontSize }: { src?: string; fallback: GlyphName; size?: number; radius: string | number; fontSize: number }) {
  return (
    <div
      style={{
        position: 'relative',
        width: size ?? '100%',
        height: size,
        aspectRatio: size ? undefined : '1',
        borderRadius: radius,
        overflow: 'hidden',
        background: 'var(--jukie-surface)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize,
        color: 'var(--jukie-muted)',
      }}
    >
      {src ? <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <IconView glyph={fallback} />}
    </div>
  );
}

/** What a list row shows: a thumbnail, then the title with its subtitle after it (under it in Remochi). */
function RowContent({ item, thumbs, round, fallback, skin }: { item: Entity; thumbs: boolean; round: boolean; fallback: GlyphName; skin: Skin }) {
  if (skin === 'remochi') {
    return (
      <div className="jukie-line">
        {thumbs && <Art src={item.artUrl} fallback={fallback} size={42} radius={round ? '50%' : 'var(--px-corner-40)'} fontSize={18} />}
        <div className="jukie-line-text">
          <div className="jukie-line-title">{item.title}</div>
          {item.subtitle ? <div className="jukie-line-sub">{item.subtitle}</div> : null}
        </div>
      </div>
    );
  }
  const text = (
    <div style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
      {item.title}
      {item.subtitle ? <span style={{ opacity: 0.5, fontSize: 12, marginLeft: 8 }}>{item.subtitle}</span> : null}
    </div>
  );
  if (!thumbs) return text;
  return (
    // The old row said `alignItems: 'top'`, which is not CSS and draws as top-aligned.
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <Art src={item.artUrl} fallback={fallback} size={40} radius={round ? '50%' : 4} fontSize={18} />
      {text}
    </div>
  );
}

/** A grid tile: teardrop art (round on three corners, one pulled in), title, subtitle. */
function Tile({ item, fallback, playState, onOpen }: { item: Entity; fallback: GlyphName; playState?: 'playing' | 'paused'; onOpen: () => void }) {
  return (
    <div className="jukie-card" onClick={onOpen} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ position: 'relative' }}>
        <Art src={item.artUrl} fallback={fallback} radius="50% 4% 50% 50%" fontSize={32} />
        {playState && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50% 4% 50% 50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.25)',
            }}
          >
            <img src={playState === 'playing' ? IMAGES.pauseBadge : IMAGES.playBadge} alt="" style={{ width: '45%', height: '45%' }} />
          </div>
        )}
      </div>
      <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
      <div style={{ fontSize: 12, opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.subtitle}</div>
    </div>
  );
}

function playStateFor(item: Entity, p: Props): 'playing' | 'paused' | undefined {
  const t = p.current;
  if (!t) return undefined;
  const matches =
    p.playMatch === 'album' ? t.album === item.title && t.artist === item.subtitle :
    p.playMatch === 'artist' ? t.artist === item.title :
    false;
  return matches ? (p.playing ? 'playing' : 'paused') : undefined;
}

function EntityListView(p: Props) {
  const starts = p.grouped ? groupStarts(p.items, (i) => i.title) : new Map<number, string>();

  if (p.layout === 'grid') {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 16,
          padding: '0 32px 16px',
        }}
      >
        {p.items.map((item, i) => {
          const letter = starts.get(i);
          return (
            <Fragment key={item.id}>
              {letter && <LetterBreak skin={p.skin} letter={letter} style={{ gridColumn: '1 / -1', padding: '8px 0 0' }} />}
              <div data-letter={letter}>
                <Tile item={item} fallback={p.fallback} playState={playStateFor(item, p)} onOpen={() => p.onOpen(item)} />
              </div>
            </Fragment>
          );
        })}
      </div>
    );
  }

  const rows: ReactNode[] = p.items.map((item, i) => {
    const letter = starts.get(i);
    return (
      <Fragment key={item.id}>
        {letter && <LetterBreak skin={p.skin} letter={letter} />}
        <div data-letter={letter}>
          <Row skin={p.skin} onSelect={() => p.onOpen(item)}>
            <RowContent item={item} thumbs={p.thumbs} round={p.round} fallback={p.fallback} skin={p.skin} />
          </Row>
        </div>
      </Fragment>
    );
  });
  return <RowList skin={p.skin}>{rows}</RowList>;
}

/**
 * Albums, artists, playlists or genres as a list or a grid of tiles, optionally under letter
 * dividers. Tapping one raises `onOpen` with `{ id, item }`. `playMatch` says how a tile finds
 * out that its music is playing (an album by title and artist, an artist by name), and shows
 * the play/pause badge on it.
 */
export const entityList = adapt({
  name: 'jukie.EntityList',
  component: EntityListView,
  published: {
    items: [],
    layout: { default: 'list', allowed: ['list', 'grid'] },
    grouped: false,
    thumbs: true,
    round: false,
    fallback: { default: 'album', allowed: ['album', 'person', 'queue', 'note'] },
    playMatch: { default: 'none', allowed: ['none', 'album', 'artist'] },
  },
  events: { onOpen: '' },
  members: {
    scrollToLetter(letter: string) {
      scrollToLetter(this, letter);
    },
  },
  props: (node) => ({
    items: node.items,
    layout: node.layout,
    grouped: node.grouped,
    thumbs: node.thumbs,
    round: node.round,
    fallback: node.fallback,
    playMatch: node.playMatch,
    current: node.playMatch === 'none' ? null : services.player.get('currentTrack'),
    playing: node.playMatch === 'none' ? false : services.player.get('isPlaying'),
    skin: services.settings.get('skin'),
    onOpen: (item: Entity) => node.doOpen({ id: item.id, item }),
  }),
});
