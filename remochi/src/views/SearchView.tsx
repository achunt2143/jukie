import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header, Input, Divider, Spinner, List, ListItem, Subheader } from 'remochi';
import { MdPerson, MdAlbum, MdMenu } from 'react-icons/md';
import type { SearchResults } from '@/types/music';
import { search } from '@/api';
import TrackList from '@/components/TrackList';
import ListItemThumb from '@/components/ListItemThumb';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useNavDrawer } from '@/store/NavDrawerStore';

export default function SearchView() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const isNarrow = useMediaQuery('(max-width: 768px)');
  const { open: openDrawer } = useNavDrawer();

  async function runSearch() {
    if (!query.trim()) { setResults(null); return; }
    setLoading(true);
    const r = await search(query);
    setResults(r);
    setLoading(false);
  }

  return (
    <div>
      <Header content="Search">
        {isNarrow && (
          <button
            onClick={openDrawer}
            aria-label="Open menu"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--mochi-text)' }}
          >
            <MdMenu />
          </button>
        )}
      </Header>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      <div style={{ padding: '0 32px 16px' }}>
        <Input
          type="search"
          placeholder="Search Apple Music… (press Enter)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') runSearch(); }}
          style={{ width: '100%' }}
        />
      </div>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="normal" />
        </div>
      )}
      {results && !loading && (
        <>
          {results.artists.length > 0 && (
            <>
              <Subheader content="Artists" />
              <List>
                {results.artists.map((a) => (
                  <ListItem key={a.id} onSelect={(selected) => { if (selected) navigate(`/library/artists/${a.id}`); }}>
                    <ListItemThumb title={a.name} subtitle="" artUrl={a.artUrl} round fallbackIcon={<MdPerson />} />
                  </ListItem>
                ))}
              </List>
            </>
          )}
          {results.albums.length > 0 && (
            <>
              <Subheader content="Albums" />
              <List>
                {results.albums.map((a) => (
                  <ListItem key={a.id} onSelect={(selected) => { if (selected) navigate(`/library/albums/${a.id}`); }}>
                    <ListItemThumb title={a.title} subtitle={a.artist} artUrl={a.artUrl} fallbackIcon={<MdAlbum />} />
                  </ListItem>
                ))}
              </List>
            </>
          )}
          {results.tracks.length > 0 && (
            <>
              <Subheader content="Songs" />
              <TrackList tracks={results.tracks} />
            </>
          )}
          {!results.tracks.length && !results.albums.length && !results.artists.length && (
            <p style={{ padding: '0 32px', opacity: 0.5 }}>No results for "{query}"</p>
          )}
        </>
      )}
    </div>
  );
}
