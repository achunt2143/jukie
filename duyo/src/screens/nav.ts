import type { Component } from '@duyojs/duyo';

import { services, watch } from '../services';
import type { Playlist, Track } from '../types/music';
import { NAV_FRAMES } from '../widgets/images';
import { descendants, type Behavior } from './common';

const PLAYLIST_PREFIX = '/library/playlists/';

const navItems = (view: Component) => [...descendants(view)].filter((c) => c.kind === 'jukie.NavItem');

/**
 * The navigation menu: the library's sections, the user's playlists, and search, now playing
 * and settings. It is a kind of its own because it is used twice: as the sidebar, and inside
 * the drawer a narrow window slides out.
 */
export const nav = {
  create() {
    this.inherited(arguments);
    watch(this, services.router, 'pathname', () => this.markActive());
    watch(this, services.library, 'playlists', () => this.showPlaylists());
    watch(this, services.player, 'currentTrack', () => this.showTrack());
    this.showPlaylists();
    this.showTrack();
  },

  go(sender: Component) {
    services.router.navigate(sender.to);
    return true;
  },

  openNowPlaying() {
    services.router.navigate('/now-playing');
    return true;
  },

  /** Music playing puts the track at the top of the menu, in place of the app's name. */
  showTrack() {
    const track = services.player.currentTrack as Track | null;
    this.$.brand!.setShowing(!track);
    this.$.nowPlaying!.setShowing(Boolean(track));
    if (!track) return;
    this.$.nowPlaying!.setTitle(track.title);
    this.$.nowPlaying!.setSubtitle(track.artist);
    this.$.nowPlaying!.setArtUrl(track.albumArtUrl);
  },

  showPlaylists() {
    const group = this.$.playlistGroup!;
    const playlists = services.library.playlists as Playlist[];
    group.destroyComponents();
    group.setShowing(playlists.length > 0);
    group.createComponents(
      playlists.map((p) => ({
        kind: 'jukie.NavItem',
        content: p.name,
        to: `${PLAYLIST_PREFIX}${p.id}`,
        sheet: 'nav',
        frame: NAV_FRAMES.playlist,
        ontap: 'go',
      })),
      { owner: this },
    );
    this.markActive();
  },

  markActive() {
    const path = services.router.pathname;
    for (const item of navItems(this)) {
      const active = item.to === path;
      item.setActive(active);
      if (item.to.startsWith(PLAYLIST_PREFIX)) {
        item.setFrame(active ? NAV_FRAMES.playlistPressed : NAV_FRAMES.playlist);
      }
    }
  },
} satisfies Behavior;

/** The player's controls, and the icons that show what they will do. */
export const playerBar = {
  create() {
    this.inherited(arguments);
    watch(this, services.player, ['isPlaying', 'shuffle', 'repeat'], () => this.showState());
    watch(this, services.router, 'pathname', () => this.showState());
    this.showState();
  },

  showState() {
    const player = services.player;
    // The Now Playing button (phone widths only) is lit while you are on that page.
    const onNowPlaying = services.router.pathname === '/now-playing';
    this.$.nowPlaying?.addRemoveClass('jukie-on', onNowPlaying);
    this.$.nowPlaying?.setActive?.(onNowPlaying);
    this.$.playIcon!.setFrame(player.isPlaying ? 1 : 0);
    this.$.shuffleIcon!.setFrame(player.shuffle ? 1 : 0);
    this.$.repeatIcon!.setFrame(player.repeat === 'none' ? 0 : player.repeat === 'all' ? 1 : 2);
    // The Remochi view also shows what is on as the accent's light on the bar's edge.
    this.$.shuffle?.addRemoveClass('jukie-on', player.shuffle);
    this.$.repeat?.addRemoveClass('jukie-on', player.repeat !== 'none');
    this.$.repeat?.addRemoveClass('jukie-on-one', player.repeat === 'one');
  },

  /** Phone widths have no sidebar to find Now Playing in, so the bar has a way there. */
  openNowPlaying() {
    services.router.navigate('/now-playing');
  },

  previous() {
    services.player.previous();
  },

  togglePlay() {
    services.player.togglePlayPause();
  },

  next() {
    services.player.next();
  },

  cycleRepeat() {
    services.player.cycleRepeat();
  },

  toggleShuffle() {
    services.player.toggleShuffle();
  },
} satisfies Behavior;

/** A panel's way back, drawn only on panels after the first. */
export const backBar = {
  back() {
    this.bubble('onPopPanel', {});
    return true;
  },
} satisfies Behavior;
