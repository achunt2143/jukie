import { useState } from 'react';
import { Divider, Spinner } from 'remochi';
import { useLibrary } from '@/store/LibraryStore';
import { useAlphaScroll } from '@/hooks/useAlphaScroll';
import LibraryHeader from '@/components/LibraryHeader';
import TrackList from '@/components/TrackList';
import AlphaScroller from '@/components/AlphaScroller';
import EmptyState from '@/components/EmptyState';
import bgEmptySongs from '@/assets/img/bg_empty_songs.png';

export default function SongsView() {
  const { tracks, loading } = useLibrary();
  const [query, setQuery] = useState('');

  const filtered = query
    ? tracks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()))
    : tracks;
  const sorted = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  const { getRowRef, getGroupLetter, scrollTo } = useAlphaScroll(sorted, (t) => t.title);

  return (
    <div style={{ position: 'relative' }}>
      <LibraryHeader title="Songs" count={tracks.length} onQueryChange={setQuery} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
          <Spinner active styleType="dark" size="normal" />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState image={bgEmptySongs} message={query ? 'No matching songs' : 'No Songs'} />
      ) : (
        <TrackList tracks={sorted} getRowRef={getRowRef} getGroupLetter={getGroupLetter} />
      )}
      <AlphaScroller onSelect={scrollTo} />
    </div>
  );
}
