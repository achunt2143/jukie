import { useEffect, useState } from 'react';
import { Spinner, Divider } from 'remochi';
import { MdQueueMusic } from 'react-icons/md';
import type { Playlist } from '@/types/music';
import { getPlaylistById } from '@/api';
import DetailHero from '@/components/DetailHero';
import TrackList from '@/components/TrackList';

interface Props {
  id: string;
}

export default function PlaylistDetailView({ id }: Props) {
  const [playlist, setPlaylist] = useState<Playlist | null>(null);

  useEffect(() => {
    setPlaylist(null);
    getPlaylistById(id).then(setPlaylist);
  }, [id]);

  if (!playlist) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
        <Spinner active styleType="dark" size="large" />
      </div>
    );
  }

  return (
    <div>
      <DetailHero
        title={playlist.name}
        subtitle={playlist.description || `${playlist.trackCount} tracks`}
        artUrl={playlist.artUrl}
        fallbackIcon={<MdQueueMusic />}
      />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      <TrackList tracks={playlist.tracks ?? []} />
    </div>
  );
}
