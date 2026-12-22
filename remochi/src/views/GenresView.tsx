import { useState } from 'react';
import { List, ListItem, Spinner, Divider } from 'remochi';
import { useLibrary } from '@/store/LibraryStore';
import { usePanelStack, usePanelIndex } from '@/store/PanelStack';
import LibraryHeader from '@/components/LibraryHeader';
import GenreDetailView from '@/views/GenreDetailView';

export default function GenresView() {
  const { genres, loading } = useLibrary();
  const [query, setQuery] = useState('');
  const { pushPanel } = usePanelStack();
  const panelIndex = usePanelIndex();

  function open(genre: { id: string; name: string }) {
    pushPanel(panelIndex, `/library/genres/${genre.id}`, <GenreDetailView id={genre.id} name={genre.name} />);
  }

  const filtered = query
    ? genres.filter((g) => g.name.toLowerCase().includes(query.toLowerCase()))
    : genres;

  return (
    <div>
      <LibraryHeader title="Genres" count={genres.length} onQueryChange={setQuery} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="normal" />
        </div>
      ) : (
        <List>
          {filtered.map((g) => (
            <ListItem key={g.id} onSelect={(selected) => { if (selected) open(g); }}>
              {g.name}
              <span style={{ opacity: 0.5, fontSize: 12, marginLeft: 8 }}>{g.trackCount} songs</span>
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
}
