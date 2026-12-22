import { Fragment } from 'react';
import { List, ListItem } from 'remochi';
import type { Track } from '@/types/music';
import { usePlayer } from '@/store/PlayerStore';
import * as playerApi from '@/api/player';
import LetterDivider from '@/components/LetterDivider';
import playAlbumArtItem from '@/assets/img/play_albumartitem.png';
import pauseAlbumArtItem from '@/assets/img/pause_albumartitem.png';

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

interface Props {
  tracks: Track[];
  onTrackClick?: (track: Track, index: number) => void;
  getRowRef?: (track: Track) => ((el: HTMLElement | null) => void) | undefined;
  getGroupLetter?: (track: Track) => string | undefined;
}

export default function TrackList({ tracks, onTrackClick, getRowRef, getGroupLetter }: Props) {
  const { state, dispatch } = usePlayer();

  return (
    <List>
      {tracks.map((track, i) => {
        const active = state.currentTrack?.id === track.id;
        const letter = getGroupLetter?.(track);
        return (
          <Fragment key={track.id}>
            {letter && <LetterDivider letter={letter} />}
            <div ref={getRowRef?.(track)}>
              <ListItem
                onSelect={(selected) => {
                  if (!selected) return;
                  // Optimistic: show track info in PlayerBar immediately
                  dispatch({ type: 'SET_CURRENT_TRACK', track });
                  dispatch({ type: 'SET_QUEUE', queue: tracks });
                  if (onTrackClick) {
                    onTrackClick(track, i);
                  } else {
                    playerApi.playTrack(track, tracks, i);
                  }
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 32 }}>
                  <span style={{ flex: 1, color: active ? 'var(--mochi-primary)' : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {track.title}
                  </span>
                  <span style={{ opacity: 0.5, fontSize: 12 }}>{track.artist}</span>
                  {active && (
                    <img
                      src={state.isPlaying ? pauseAlbumArtItem : playAlbumArtItem}
                      alt=""
                      width={18}
                      height={18}
                      style={{ borderRadius: '50%', background: 'var(--mochi-primary)' }}
                    />
                  )}
                  <span style={{ opacity: 0.4, fontSize: 12 }}>{fmt(track.durationMs)}</span>
                </div>
              </ListItem>
            </div>
          </Fragment>
        );
      })}
    </List>
  );
}
