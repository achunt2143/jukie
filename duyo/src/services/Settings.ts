import { kind, type Component } from '@duyojs/duyo';

export type LibraryViewMode = 'list' | 'grid';
export type Skin = 'remochi' | 'onyx';

const VIEW_KEY = 'jukie.libraryViewMode';
const SKIN_KEY = 'jukie.skin';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private windows); the setting then lasts for the session.
  }
}

/**
 * SettingsService: what the user chose, kept in localStorage (the old SettingsStore).
 *
 *   libraryView  how Albums and Artists are drawn: a list or a grid
 *   skin         which view of the app is on screen: Remochi (the primary one) or Onyx
 */
export interface SettingsService extends Component {
  libraryView: LibraryViewMode;
  skin: Skin;
}

kind({
  name: 'jukie.Settings',
  published: {
    libraryView: { default: 'list', allowed: ['list', 'grid'] },
    skin: { default: 'remochi', allowed: ['remochi', 'onyx'] },
  },

  create() {
    this.inherited(arguments);
    this.setLibraryView(read(VIEW_KEY) === 'grid' ? 'grid' : 'list');
    this.setSkin(read(SKIN_KEY) === 'onyx' ? 'onyx' : 'remochi');
  },

  libraryViewChanged(_previous: string, mode: string) {
    write(VIEW_KEY, mode);
  },

  skinChanged(_previous: string, skin: string) {
    write(SKIN_KEY, skin);
  },
});
