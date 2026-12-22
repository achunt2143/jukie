import { useState } from 'react';
import { List, ListItem, Spinner, Divider } from 'remochi';
import { MdQueueMusic } from 'react-icons/md';
import { useLibrary } from '@/store/LibraryStore';
import { usePanelStack, usePanelIndex } from '@/store/PanelStack';
import LibraryHeader from '@/components/LibraryHeader';
import ListItemThumb from '@/components/ListItemThumb';
import PlaylistDetailView from '@/views/PlaylistDetailView';

export default function PlaylistsView() {
  const { playlists, loading } = useLibrary();
  const [query, setQuery] = useState('');
  const { pushPanel } = usePanelStack();
  const panelIndex = usePanelIndex();

  function open(playlist: { id: string }) {
    pushPanel(panelIndex, `/library/playlists/${playlist.id}`, <PlaylistDetailView id={playlist.id} />);
  }

  const filtered = query
    ? playlists.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : playlists;

  return (
    <div>
      <LibraryHeader title="Playlists" count={playlists.length} onQueryChange={setQuery} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="normal" />
        </div>
      ) : (
        <List>
          {filtered.map((p) => (
            <ListItem key={p.id} onSelect={(selected) => { if (selected) open(p); }}>
              <ListItemThumb
                title={p.name}
                subtitle={`${p.trackCount} songs`}
                artUrl={p.artUrl}
                fallbackIcon={<MdQueueMusic />}
              />
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
}
