import { useEffect, useState } from 'react';
import { Spinner, Divider } from 'remochi';
import { MdAlbum } from 'react-icons/md';
import type { Album } from '@/types/music';
import { getAlbumById } from '@/api';
import DetailHero from '@/components/DetailHero';
import TrackList from '@/components/TrackList';

interface Props {
  id: string;
}

export default function AlbumDetailView({ id }: Props) {
  const [album, setAlbum] = useState<Album | null>(null);

  useEffect(() => {
    setAlbum(null);
    getAlbumById(id).then(setAlbum);
  }, [id]);

  if (!album) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
        <Spinner active styleType="dark" size="large" />
      </div>
    );
  }

  return (
    <div>
      <DetailHero
        title={album.title}
        subtitle={`${album.artist}${album.year ? ` · ${album.year}` : ''} · ${album.trackCount} tracks`}
        artUrl={album.artUrl}
        fallbackIcon={<MdAlbum />}
      />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      <TrackList tracks={album.tracks ?? []} />
    </div>
  );
}
