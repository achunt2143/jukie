import { adapt } from '@duyojs/duyo/react';
import type { ReactNode } from 'react';
import * as R from 'remochi';

import { services, type Skin } from '../services';
import { IconView, type GlyphName } from './Icon';
import type { ImageName, SheetName } from './images';
import { themeOf } from './util';

const join = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ') || undefined;

interface NavItemProps {
  skin: Skin;
  sheet: SheetName | '';
  frame: number;
  image: ImageName | '';
  glyph: GlyphName | '';
  theme: 'dark' | 'light';
  active: boolean;
  label: string;
  // `host: 'props'`: Duyo's class, style, identity and tap arrive as props to pass on.
  className?: string;
  [host: string]: unknown;
}

function NavItemView({ skin, sheet, frame, image, glyph, theme, active, label, className, ...host }: NavItemProps) {
  const icon = <IconView sheet={sheet} frame={frame} image={image} glyph={glyph} theme={theme} />;
  if (skin === 'onyx') {
    return (
      <div {...host} className={join('onyx-item', 'onyx-tap-highlight', 'jukie-nav-item', active && 'jukie-nav-active', className)} role="button" tabIndex={0}>
        <span className="jukie-nav-icon">{icon}</span>
        <span>{label}</span>
      </div>
    );
  }
  return (
    // Not `isActive`: it puts aria-current="page" on the button, and Remochi 0.6 and 0.7's SlidingMenu
    // measures that element after every render, which loops React and blanks the app when the theme
    // changes. The class gives the same look; the span still tells a screen reader where you are.
    <R.SlidingMenuItem {...host} className={join(active && 'mochi-sliding-menu-item--active', className)}>
      <span aria-current={active ? 'true' : undefined}>{label}</span>
    </R.SlidingMenuItem>
  );
}

/**
 * A row of the navigation menu: an icon (a webOS sprite frame, a plain image or a Material
 * glyph), a label and whether it is the page on screen. Tapping raises `ontap`, and the menu
 * that owns it navigates to its `to`.
 */
export const navItem = adapt({
  name: 'jukie.NavItem',
  component: NavItemView,
  published: { to: '', active: false, sheet: '', frame: 0, image: '', glyph: '' },
  host: 'props',
  props: (node) => ({
    skin: services.settings.get('skin'),
    sheet: node.sheet,
    frame: node.frame,
    image: node.image,
    glyph: node.glyph,
    theme: themeOf(node),
    active: node.active,
    label: node.content,
  }),
});

interface TileProps {
  skin: Skin;
  title: string;
  subtitle: string;
  artUrl?: string;
}

function NowPlayingTileView({ skin, title, subtitle, artUrl }: TileProps) {
  if (skin === 'onyx') {
    return (
      <div className="onyx-item onyx-tap-highlight jukie-now-tile">
        {artUrl ? <img src={artUrl} alt="" width={40} height={40} style={{ borderRadius: 6, objectFit: 'cover' }} /> : <IconView glyph="note" />}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
          <div style={{ fontSize: 12, opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtitle}</div>
        </div>
      </div>
    );
  }
  return (
    <R.Item
      title={title}
      subtitle={subtitle}
      icon={
        artUrl ? (
          <img src={artUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--px-corner-40, 8px)' }} />
        ) : (
          <IconView glyph="note" />
        )
      }
    />
  );
}

/** The menu's top when music is playing: the track and its artist beside the album art. */
export const nowPlayingTile = adapt({
  name: 'jukie.NowPlayingTile',
  component: NowPlayingTileView,
  published: { title: '', subtitle: '', artUrl: undefined },
  props: (node) => ({
    skin: services.settings.get('skin'),
    title: node.title,
    subtitle: node.subtitle,
    artUrl: node.artUrl,
  }),
});

function SettingsRowView({ skin, title, right }: { skin: Skin; title: string; right: ReactNode }) {
  if (skin === 'onyx') {
    return (
      <div className="onyx-item jukie-setting-row">
        <span>{title}</span>
        <span className="jukie-setting-controls">{right}</span>
      </div>
    );
  }
  return <R.Item title={title} rightContent={right} />;
}

/** One line of the settings screen: a title on the left and whatever controls are inside it on the right. */
export const settingsRow = adapt({
  name: 'jukie.SettingsRow',
  component: SettingsRowView,
  published: { title: '' },
  props: (node, ctx) => ({
    skin: services.settings.get('skin'),
    title: node.title,
    // The children are the controls, so Duyo draws them (and keeps them live) on the right.
    // A row with only `content` shows it there as text, as the old About rows did.
    right: ctx.childNodes.length > 0 ? ctx.children : node.content || undefined,
    children: undefined,
  }),
});
