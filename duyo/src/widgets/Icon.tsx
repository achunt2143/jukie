import { adapt } from '@duyojs/duyo/react';
import {
  MdAlbum,
  MdArrowBack,
  MdGraphicEq,
  MdMenu,
  MdMusicNote,
  MdPerson,
  MdQueueMusic,
  MdSearch,
  MdSettings,
} from 'react-icons/md';

import { IMAGES, SHEETS, type ImageName, type SheetName } from './images';
import { themeOf } from './util';

export const GLYPHS = {
  album: MdAlbum,
  back: MdArrowBack,
  eq: MdGraphicEq,
  menu: MdMenu,
  note: MdMusicNote,
  person: MdPerson,
  queue: MdQueueMusic,
  search: MdSearch,
  settings: MdSettings,
} as const;

export type GlyphName = keyof typeof GLYPHS;

export interface IconSpec {
  glyph?: GlyphName | '';
  sheet?: SheetName | '';
  frame?: number;
  image?: ImageName | '';
  width?: number;
  height?: number;
  theme?: 'dark' | 'light';
}

/**
 * An icon of any of the three kinds the app uses: a Material glyph, a webOS sprite frame or a
 * plain image. Used by the `jukie.Icon` kind and, as `icon`, by kinds that take a React node.
 */
export function IconView({ glyph, sheet, frame = 0, image, width, height, theme = 'dark' }: IconSpec) {
  if (sheet) {
    const s = SHEETS[sheet];
    const w = width ?? s.displayWidth;
    const h = height ?? s.displayHeight;
    const src = typeof s.src === 'string' ? s.src : s.src[theme];
    // Scaled from the height: the y-offset (frame * h) has to land exactly on each scaled
    // frame's own height, or frames bleed into each other. Width follows the same scale.
    const scale = h / s.frameHeight;
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: w,
          height: h,
          backgroundImage: `url(${src})`,
          backgroundSize: `${s.frameWidth * scale}px ${s.frameHeight * s.totalFrames * scale}px`,
          backgroundPosition: `0 -${frame * h}px`,
          backgroundRepeat: 'no-repeat',
        }}
      />
    );
  }
  if (image) {
    return <img src={IMAGES[image]} alt="" width={width ?? 18} height={height ?? 18} />;
  }
  if (glyph) {
    const Glyph = GLYPHS[glyph];
    return <Glyph size={width} />;
  }
  return null;
}

/** `{ glyph | sheet+frame | image }`, drawn inline. */
export const icon = adapt({
  name: 'jukie.Icon',
  component: IconView,
  published: { glyph: '', sheet: '', frame: 0, image: '', width: undefined, height: undefined },
  hostStyle: { display: 'inline-flex', alignItems: 'center' },
  props: (node) => ({
    glyph: node.glyph,
    sheet: node.sheet,
    frame: node.frame,
    image: node.image,
    width: node.width,
    height: node.height,
    theme: themeOf(node),
  }),
});
