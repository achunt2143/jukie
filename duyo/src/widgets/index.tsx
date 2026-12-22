import { createPack } from '@duyojs/duyo/react';

import { alphaScroller } from './AlphaScroller';
import { detailHero } from './DetailHero';
import { emptyState } from './EmptyState';
import { entityList } from './EntityList';
import { icon } from './Icon';
import { libraryHeader, pageHeader } from './LibraryHeader';
import { navItem, nowPlayingTile, settingsRow } from './Menu';
import { nowPlaying } from './NowPlaying';
import { scrubber } from './Scrubber';
import { trackList } from './TrackList';

/**
 * Jukie's own kinds, the way `remochi.*` and `onyx.*` are theirs: lists, headers and the
 * player's controls that screens are built from. They are written once and draw themselves
 * for whichever view of the app is on screen (the `skin` setting).
 *
 * They are an ordinary pack, so a spec can use `jukie.TrackList` beside `remochi.Header`.
 */
export const jukiePack = createPack('jukie', [
  icon,
  trackList,
  entityList,
  detailHero,
  alphaScroller,
  emptyState,
  libraryHeader,
  pageHeader,
  scrubber,
  nowPlaying,
  navItem,
  nowPlayingTile,
  settingsRow,
]);
