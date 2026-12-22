import bgEmptyAlbums from '../assets/img/bg_empty_albums.png';
import bgEmptyArtists from '../assets/img/bg_empty_artists.png';
import bgEmptySongs from '../assets/img/bg_empty_songs.png';
import bgFlowCover from '../assets/img/bg_flow_cover.png';
import navIconDark from '../assets/img/bg_navigation_item_icon.png';
import navIconLight from '../assets/img/bg_navigation_item_icon_light.png';
import btnControlsNext from '../assets/img/btn_controls_next.png';
import btnControlsPlay from '../assets/img/btn_controls_play.png';
import btnControlsPrev from '../assets/img/btn_controls_prev.png';
import btnControlsRepeat from '../assets/img/btn_controls_repeat.png';
import btnControlsShuffle from '../assets/img/btn_controls_shuffle.png';
import btnSearchClose from '../assets/img/btn_search_close.png';
import menuIconSearch from '../assets/img/menu-icon-search.png';
import pauseAlbumArtItem from '../assets/img/pause_albumartitem.png';
import playAlbumArtItem from '../assets/img/play_albumartitem.png';

/** The webOS artwork, by the names a spec uses (`image: "prev"`, `image: "emptySongs"`). */
export const IMAGES = {
  emptySongs: bgEmptySongs,
  emptyAlbums: bgEmptyAlbums,
  emptyArtists: bgEmptyArtists,
  flowCover: bgFlowCover,
  prev: btnControlsPrev,
  next: btnControlsNext,
  search: menuIconSearch,
  searchClose: btnSearchClose,
  playBadge: playAlbumArtItem,
  pauseBadge: pauseAlbumArtItem,
} as const;

export type ImageName = keyof typeof IMAGES;

export interface Sheet {
  /** One image for both themes, or one per theme. */
  src: string | { dark: string; light: string };
  frameWidth: number;
  frameHeight: number;
  totalFrames: number;
  /** Rendered size. The whole sheet scales with it. */
  displayWidth: number;
  displayHeight: number;
}

/**
 * webOS sprite sheets: one image of stacked frames, shown a frame at a time.
 *
 *   nav      Songs, Artists, Albums, Genre (unused: dropped from the nav), Playlist, Playlist (pressed)
 *   play     0 = play, 1 = pause
 *   shuffle  0 = off, 1 = on (already colour-coded)
 *   repeat   0 = off, 1 = repeat all, 2 = repeat one
 */
export const SHEETS = {
  nav: {
    src: { dark: navIconDark, light: navIconLight },
    frameWidth: 28,
    frameHeight: 36,
    totalFrames: 6,
    displayWidth: 16,
    displayHeight: 20,
  },
  play: { src: btnControlsPlay, frameWidth: 32, frameHeight: 32, totalFrames: 2, displayWidth: 20, displayHeight: 20 },
  shuffle: { src: btnControlsShuffle, frameWidth: 32, frameHeight: 32, totalFrames: 2, displayWidth: 18, displayHeight: 18 },
  repeat: { src: btnControlsRepeat, frameWidth: 32, frameHeight: 32, totalFrames: 3, displayWidth: 18, displayHeight: 18 },
} as const satisfies Record<string, Sheet>;

export type SheetName = keyof typeof SHEETS;

/** Frames of the `nav` sheet. */
export const NAV_FRAMES = { songs: 0, artists: 1, albums: 2, genre: 3, playlist: 4, playlistPressed: 5 } as const;
