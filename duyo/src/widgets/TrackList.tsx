import { adapt } from '@duyojs/duyo/react';
import { Fragment } from 'react';

import { services, type Skin } from '../services';
import type { Track } from '../types/music';
import { IMAGES } from './images';
import { LetterBreak, Row, RowList } from './look';
import { fmt, groupStarts, scrollToLetter } from './util';

interface Props {
  tracks: Track[];
  grouped: boolean;
  currentId: string | undefined;
  playing: boolean;
  skin: Skin;
  onTap: (track: Track, index: number) => void;
}

function TrackListView({ tracks, grouped, currentId, playing, skin, onTap }: Props) {
  const starts = grouped ? groupStarts(tracks, (t) => t.title) : new Map<number, string>();

  return (
    <RowList skin={skin}>
      {tracks.map((track, i) => {
        const active = currentId === track.id;
        const letter = starts.get(i);
        return (
          <Fragment key={track.id}>
            {letter && <LetterBreak skin={skin} letter={letter} />}
            <div data-letter={letter} className={active ? 'jukie-row-active' : undefined}>
              <Row skin={skin} onSelect={() => onTap(track, i)}>
                {skin === 'onyx' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 32 }}>
                    <span
                      style={{
                        flex: 1,
                        color: active ? 'var(--jukie-accent)' : undefined,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {track.title}
                    </span>
                    <span style={{ opacity: 0.5, fontSize: 12 }}>{track.artist}</span>
                    {active && (
                      <img
                        src={playing ? IMAGES.pauseBadge : IMAGES.playBadge}
                        alt=""
                        width={18}
                        height={18}
                        style={{ borderRadius: '50%', background: 'var(--jukie-accent)' }}
                      />
                    )}
                    <span style={{ opacity: 0.4, fontSize: 12 }}>{fmt(track.durationMs)}</span>
                  </div>
                ) : (
                  <div className="jukie-line">
                    <div className="jukie-line-text">
                      <div className="jukie-line-title">{track.title}</div>
                      <div className="jukie-line-sub">{track.artist}</div>
                    </div>
                    {active && (
                    <img
                      src={playing ? IMAGES.pauseBadge : IMAGES.playBadge}
                      alt=""
                      width={18}
                      height={18}
                      style={{ borderRadius: '50%', background: 'var(--jukie-accent)' }}
                    />
                  )}
                    <span className="jukie-line-stamp">{fmt(track.durationMs)}</span>
                  </div>
                )}
              </Row>
            </div>
          </Fragment>
        );
      })}
    </RowList>
  );
}

/**
 * Songs as rows: title, artist, length, and the play/pause badge on the one that is playing.
 * Tapping a row plays it with the whole list as the queue, then raises `onTrackTap` with
 * `{ track, index }`. With `grouped`, a list sorted by title gets a letter before each run
 * and `scrollToLetter(letter)` jumps to one.
 */
export const trackList = adapt({
  name: 'jukie.TrackList',
  component: TrackListView,
  published: { tracks: [], grouped: false },
  events: { onTrackTap: '' },
  members: {
    scrollToLetter(letter: string) {
      scrollToLetter(this, letter);
    },
  },
  props: (node) => ({
    tracks: node.tracks,
    grouped: node.grouped,
    // Read from the services here, not in the component, so Duyo knows to redraw on change.
    currentId: (services.player.get('currentTrack') as Track | null)?.id,
    playing: services.player.get('isPlaying'),
    skin: services.settings.get('skin'),
    onTap: (track: Track, index: number) => {
      void services.player.play(node.tracks, index);
      node.doTrackTap({ track, index });
    },
  }),
});
