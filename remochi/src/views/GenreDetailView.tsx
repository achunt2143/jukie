import { useEffect, useState } from 'react';
import { Header, Spinner, Divider } from 'remochi';
import type { Track } from '@/types/music';
import { getTracksByGenre } from '@/api';
import TrackList from '@/components/TrackList';

interface Props {
  id: string;
  name?: string;
}

export default function GenreDetailView({ id, name }: Props) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getTracksByGenre(id).then((t) => { setTracks(t); setLoading(false); });
  }, [id]);

  return (
    <div>
      <Header content={name ?? 'Genre'} />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
          <Spinner active styleType="dark" size="large" />
        </div>
      ) : (
        <TrackList tracks={tracks} />
      )}
    </div>
  );
}
