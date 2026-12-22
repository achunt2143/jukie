import { adapt } from '@duyojs/duyo/react';

import { IMAGES, type ImageName } from './images';

function EmptyStateView({ image, message }: { image: ImageName; message: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        padding: '64px 32px',
        opacity: 0.6,
      }}
    >
      <img src={IMAGES[image]} alt="" width={96} height={96} />
      <div style={{ fontSize: 14 }}>{message}</div>
    </div>
  );
}

/** The webOS "nothing here" picture with a line under it. `image` is `emptySongs`, `emptyAlbums` or `emptyArtists`. */
export const emptyState = adapt({
  name: 'jukie.EmptyState',
  component: EmptyStateView,
  published: { image: { default: 'emptySongs', allowed: ['emptySongs', 'emptyAlbums', 'emptyArtists'] }, message: '' },
  props: (node) => ({ image: node.image, message: node.message }),
});
