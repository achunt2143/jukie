import { useEffect, useState } from 'react';
import { Spinner, Divider, List, ListItem } from 'remochi';
import { MdPerson, MdAlbum } from 'react-icons/md';
import type { Artist } from '@/types/music';
import { getArtistById } from '@/api';
import { usePanelStack, usePanelIndex } from '@/store/PanelStack';
import DetailHero from '@/components/DetailHero';
import ListItemThumb from '@/components/ListItemThumb';
import AlbumDetailView from '@/views/AlbumDetailView';

interface Props {
  id: string;
}

export default function ArtistDetailView({ id }: Props) {
  const { pushPanel } = usePanelStack();
  const panelIndex = usePanelIndex();
  const [artist, setArtist] = useState<Artist | null>(null);

  useEffect(() => {
    setArtist(null);
    getArtistById(id).then(setArtist);
  }, [id]);

  if (!artist) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
        <Spinner active styleType="dark" size="large" />
      </div>
    );
  }

  return (
    <div>
      <DetailHero
        title={artist.name}
        subtitle={`${artist.albumCount} albums`}
        artUrl={artist.artUrl}
        fallbackIcon={<MdPerson />}
      />
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />
      <List>
        {(artist.albums ?? []).map((album) => (
          <ListItem
            key={album.id}
            onSelect={(selected) => {
              if (selected) pushPanel(panelIndex, `/library/albums/${album.id}`, <AlbumDetailView id={album.id} />);
            }}
          >
            <ListItemThumb
              title={album.title}
              subtitle={String(album.year ?? '')}
              artUrl={album.artUrl}
              fallbackIcon={<MdAlbum />}
            />
          </ListItem>
        ))}
      </List>
    </div>
  );
}
