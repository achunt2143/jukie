import { adapt } from '@duyojs/duyo/react';
import * as R from 'remochi';

import { services, type Skin } from '../services';
import { IconView, type GlyphName } from './Icon';

interface Props {
  title: string;
  subtitle: string;
  artUrl?: string;
  fallback: GlyphName;
  skin: Skin;
}

function Teardrop({ artUrl, fallback }: { artUrl?: string; fallback: GlyphName }) {
  // teardrop: round on three corners, one corner pulled in — the classic Mochi/webOS avatar
  // shape, not a plain circle or squircle (the shape is in app.css)
  return (
    <div className="jukie-teardrop">
      {artUrl ? <img src={artUrl} alt="" /> : <IconView glyph={fallback} />}
    </div>
  );
}

function Heading({ title, subtitle, skin }: { title: string; subtitle: string; skin: Skin }) {
  if (skin === 'onyx') {
    return (
      <>
        <div className="jukie-hero-title">{title}</div>
        <div className="jukie-hero-subtitle">{subtitle}</div>
      </>
    );
  }
  return (
    <>
      <R.Header content={title} />
      <R.Subheader content={subtitle} />
    </>
  );
}

/**
 * The art beside its title, or above it when the room is narrow. "Narrow" is the hero's own
 * width (a container query in app.css), not the window's: on a desktop a stacked panel is
 * still only about 320px wide, and a title beside the art has no room there.
 */
function DetailHeroView({ title, subtitle, artUrl, fallback, skin }: Props) {
  return (
    <div className={skin === 'remochi' ? 'jukie-hero-box jukie-hero' : 'jukie-hero-box'}>
      <div className="jukie-hero-row">
        <Teardrop artUrl={artUrl} fallback={fallback} />
        <div className="jukie-hero-text">
          <Heading title={title} subtitle={subtitle} skin={skin} />
        </div>
      </div>
    </div>
  );
}

/** The art, title and subtitle that open an album, artist or playlist. */
export const detailHero = adapt({
  name: 'jukie.DetailHero',
  component: DetailHeroView,
  published: {
    title: '',
    subtitle: '',
    artUrl: undefined,
    fallback: { default: 'album', allowed: ['album', 'person', 'queue', 'note'] },
  },
  props: (node) => ({
    title: node.title,
    subtitle: node.subtitle,
    artUrl: node.artUrl,
    fallback: node.fallback,
    skin: services.settings.get('skin'),
  }),
});
