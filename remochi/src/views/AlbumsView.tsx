import { Fragment, useState } from 'react';
import { List, ListItem, Spinner, Divider } from 'remochi';
import { MdAlbum } from 'react-icons/md';
import { useLibrary } from '@/store/LibraryStore';
import { useSettings } from '@/store/SettingsStore';
import { usePlayer } from '@/store/PlayerStore';
import { usePanelStack, usePanelIndex } from '@/store/PanelStack';
import { useAlphaScroll } from '@/hooks/useAlphaScroll';
import LibraryHeader from '@/components/LibraryHeader';
import GridTile from '@/components/GridTile';
import ListItemThumb from '@/components/ListItemThumb';
import AlphaScroller from '@/components/AlphaScroller';
import LetterDivider from '@/components/LetterDivider';
import EmptyState from '@/components/EmptyState';
import AlbumDetailView from '@/views/AlbumDetailView';
import bgEmptyAlbums from '@/assets/img/bg_empty_albums.png';

export default function AlbumsView() {
  const { albums, loading } = useLibrary();
  const { libraryView } = useSettings();
  const { state: playerState } = usePlayer();
  const [query, setQuery] = useState('');
  const { pushPanel } = usePanelStack();
  const panelIndex = usePanelIndex();

  function playStateFor(album: { title: string; artist: string }): 'playing' | 'paused' | undefined {
    const t = playerState.currentTrack;
    if (!t || t.album !== album.title || t.artist !== album.artist) return undefined;
    return playerState.isPlaying ? 'playing' : 'paused';
  }

  function open(album: { id: string }) {
    pushPanel(panelIndex, `/library/albums/${album.id}`, <AlbumDetailView id={album.id} />);
  }

  const filtered = query
    ? albums.filter((a) => a.title.toLowerCase().includes(query.toLowerCase()))
    : albums;
  const sorted = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  const { getRowRef, getGroupLetter, scrollTo } = useAlphaScroll(sorted, (a) => a.title);

  return (
    <div style={{ position: 'relative' }}>
      <LibraryHeader title="Albums" count={albums.length} onQueryChange={setQuery} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="large" />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState image={bgEmptyAlbums} message={query ? 'No matching albums' : 'No Albums'} />
      ) : libraryView === 'grid' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 16,
          padding: '0 32px 16px',
        }}>
          {sorted.map((album) => {
            const letter = getGroupLetter(album);
            return (
              <Fragment key={album.id}>
                {letter && <LetterDivider letter={letter} style={{ gridColumn: '1 / -1', padding: '8px 0 0' }} />}
                <GridTile
                  ref={getRowRef(album)}
                  title={album.title}
                  subtitle={album.artist}
                  artUrl={album.artUrl}
                  fallbackIcon={<MdAlbum />}
                  onClick={() => open(album)}
                  playState={playStateFor(album)}
                />
              </Fragment>
            );
          })}
        </div>
      ) : (
        <List>
          {sorted.map((album) => {
            const letter = getGroupLetter(album);
            return (
              <Fragment key={album.id}>
                {letter && <LetterDivider letter={letter} />}
                <div ref={getRowRef(album)}>
                  <ListItem onSelect={(selected) => { if (selected) open(album); }}>
                    <ListItemThumb
                      title={album.title}
                      subtitle={album.artist}
                      artUrl={album.artUrl}
                      fallbackIcon={<MdAlbum />}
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
