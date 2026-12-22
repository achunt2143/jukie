import { Fragment, useEffect, useState } from 'react';
import { List, ListItem, Spinner, Divider } from 'remochi';
import { MdPerson } from 'react-icons/md';
import { useLibrary } from '@/store/LibraryStore';
import { useSettings } from '@/store/SettingsStore';
import { usePlayer } from '@/store/PlayerStore';
import { usePanelStack, usePanelIndex } from '@/store/PanelStack';
import { useAlphaScroll } from '@/hooks/useAlphaScroll';
import { getMusicKit } from '@/api/musickit';
import { getCatalogArtistArtUrl } from '@/api/library';
import type { Artist } from '@/types/music';
import LibraryHeader from '@/components/LibraryHeader';
import GridTile from '@/components/GridTile';
import ListItemThumb from '@/components/ListItemThumb';
import AlphaScroller from '@/components/AlphaScroller';
import LetterDivider from '@/components/LetterDivider';
import EmptyState from '@/components/EmptyState';
import ArtistDetailView from '@/views/ArtistDetailView';
import bgEmptyArtists from '@/assets/img/bg_empty_artists.png';

const ART_LOOKUP_CONCURRENCY = 6;

export default function ArtistsView() {
  const { artists, loading } = useLibrary();
  const { libraryView } = useSettings();
  const { state: playerState } = usePlayer();
  const [query, setQuery] = useState('');
  const [artUrls, setArtUrls] = useState<Record<string, string>>({});
  const { pushPanel } = usePanelStack();
  const panelIndex = usePanelIndex();

  function open(artist: { id: string }) {
    pushPanel(panelIndex, `/library/artists/${artist.id}`, <ArtistDetailView id={artist.id} />);
  }

  function playStateFor(artist: { name: string }): 'playing' | 'paused' | undefined {
    const t = playerState.currentTrack;
    if (!t || t.artist !== artist.name) return undefined;
    return playerState.isPlaying ? 'playing' : 'paused';
  }

  // Artist artwork isn't in the library API — look it up from the catalog per
  // artist, in the background, without blocking the list from rendering.
  // getCatalogArtistArtUrl caches by name, so re-running this (StrictMode's
  // dev double-invoke, or revisiting the page) is cheap — deliberately not
  // tracking "already requested" ourselves, since marking work as done before
  // it's actually fetched is exactly what let StrictMode's cancel-then-remount
  // cycle skip almost everything the first time around.
  useEffect(() => {
    if (artists.length === 0) return;
    let cancelled = false;
    const queue = [...artists];

    (async () => {
      const mk = await getMusicKit();

      async function worker() {
        while (queue.length > 0 && !cancelled) {
          const artist = queue.shift() as Artist;
          const url = await getCatalogArtistArtUrl(mk, artist.name);
          if (!cancelled && url) {
            setArtUrls((prev) => ({ ...prev, [artist.id]: url }));
          }
        }
      }

      await Promise.all(Array.from({ length: ART_LOOKUP_CONCURRENCY }, worker));
    })();

    return () => { cancelled = true; };
  }, [artists]);

  const filtered = query
    ? artists.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()))
    : artists;
  const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  const { getRowRef, getGroupLetter, scrollTo } = useAlphaScroll(sorted, (a) => a.name);

  return (
    <div style={{ position: 'relative' }}>
      <LibraryHeader title="Artists" count={artists.length} onQueryChange={setQuery} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="normal" />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState image={bgEmptyArtists} message={query ? 'No matching artists' : 'No Artists'} />
      ) : libraryView === 'grid' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 16,
          padding: '0 32px 16px',
        }}>
          {sorted.map((a) => {
            const letter = getGroupLetter(a);
            return (
              <Fragment key={a.id}>
                {letter && <LetterDivider letter={letter} style={{ gridColumn: '1 / -1', padding: '8px 0 0' }} />}
                <GridTile
                  ref={getRowRef(a)}
                  title={a.name}
                  subtitle={`${a.albumCount} albums`}
                  artUrl={artUrls[a.id] ?? a.artUrl}
                  fallbackIcon={<MdPerson />}
                  onClick={() => open(a)}
                  playState={playStateFor(a)}
                />
              </Fragment>
            );
          })}
        </div>
      ) : (
        <List>
          {sorted.map((a) => {
            const letter = getGroupLetter(a);
            return (
              <Fragment key={a.id}>
                {letter && <LetterDivider letter={letter} />}
                <div ref={getRowRef(a)}>
                  <ListItem onSelect={(selected) => { if (selected) open(a); }}>
                    <ListItemThumb
                      title={a.name}
                      subtitle={`${a.albumCount} albums`}
                      artUrl={artUrls[a.id] ?? a.artUrl}
                      round
                      fallbackIcon={<MdPerson />}
                    />
                  </ListItem>
                </div>
              </Fragment>
            );
          })}
        </List>
      )}
      <AlphaScroller onSelect={scrollTo} />
    </div>
  );
}
