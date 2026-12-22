import { adapt } from '@duyojs/duyo/react';
import { useState, type ReactNode } from 'react';
import * as R from 'remochi';

import { services, type Skin } from '../services';
import { GlyphButton } from './look';
import { IMAGES } from './images';

interface BarProps {
  skin: Skin;
  title: string;
  /** How many there are, shown after the title. */
  count?: number;
  children?: ReactNode;
}

/** The title bar: the title (and what to put beside it) in each view's own header. */
function Bar({ skin, title, count, children }: BarProps) {
  if (skin === 'onyx') {
    return (
      <div className="onyx-header">
        <div className="onyx-header-inner">
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {count === undefined ? title : `${title} (${count})`}
          </span>
          {children}
        </div>
      </div>
    );
  }
  // As the head of a Pyxis pane: Remochi's Header, with the count in a Badge and the
  // commands as capped words.
  return (
    <div className="jukie-strip">
      <R.Header content={title}>
        {count === undefined ? null : <R.Badge content={count} />}
        {children}
      </R.Header>
    </div>
  );
}

/** A header command: a capped word in Remochi, a glyph in Onyx. */
function Command({ skin, glyph, word, label, onClick }: { skin: Skin; glyph: 'menu' | 'search'; word: string; label: string; onClick: () => void }) {
  if (skin === 'onyx') return <GlyphButton glyph={glyph} label={label} onClick={onClick} size={glyph === 'search' ? 20 : undefined} />;
  return <R.Button aria-label={label} onClick={onClick}>{word}</R.Button>;
}

interface LibraryHeaderProps {
  title: string;
  count: number;
  placeholder: string;
  narrow: boolean;
  skin: Skin;
  onQuery: (value: string) => void;
  onMenu: () => void;
}

function LibraryHeaderView({ title, count, placeholder, narrow, skin, onQuery, onMenu }: LibraryHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
    onQuery('');
  }

  function typed(value: string) {
    setQuery(value);
    onQuery(value);
  }

  // Only list panels use this header (detail panels use the hero), so this is exactly where
  // the drawer trigger belongs: never on a sub-panel, which only has its own Back control.
  const menuButton = narrow && <Command skin={skin} glyph="menu" word="Menu" label="Open menu" onClick={onMenu} />;
  const hint = placeholder || `Search ${title.toLowerCase()}…`;

  if (searchOpen) {
    const onKeyDown = (e: { key: string }) => {
      if (e.key === 'Escape') closeSearch();
    };
    return (
      <div
        className={skin === 'remochi' ? 'jukie-strip jukie-strip-search' : undefined}
        style={skin === 'remochi' ? undefined : { height: 64, padding: narrow ? '0 16px' : '0 32px', display: 'flex', alignItems: 'center', gap: 12 }}
      >
        {menuButton}
        {skin === 'onyx' ? (
          <div className="onyx-input-decorator" style={{ flex: 1 }}>
            <input
              className="onyx-input"
              autoFocus
              type="search"
              placeholder={hint}
              value={query}
              onChange={(e) => typed(e.target.value)}
              onKeyDown={onKeyDown}
            />
          </div>
        ) : (
          <R.Input
            autoFocus
            type="search"
            placeholder={hint}
            value={query}
            onChange={(e: { target: { value: string } }) => typed(e.target.value)}
            onKeyDown={onKeyDown}
            style={{ flex: 1 }}
          />
        )}
        {skin === 'onyx' ? (
          <button onClick={closeSearch} aria-label="Close search" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <img src={IMAGES.searchClose} alt="" width={14} height={14} />
          </button>
        ) : (
          <R.Button aria-label="Close search" onClick={closeSearch}>
            Done
          </R.Button>
        )}
      </div>
    );
  }

  return (
    <Bar skin={skin} title={title} count={count}>
      {menuButton}
      <Command skin={skin} glyph="search" word="Search" label="Search" onClick={() => setSearchOpen(true)} />
    </Bar>
  );
}

/**
 * The header of a list screen: its title with a count, a search control that turns the bar
 * into a search field, and on a narrow window the button that opens the menu drawer. Typing
 * raises `onQuery` with `{ value }`; the menu button raises `onMenu`.
 */
export const libraryHeader = adapt({
  name: 'jukie.LibraryHeader',
  component: LibraryHeaderView,
  published: { title: '', count: 0, placeholder: '' },
  events: { onQuery: '', onMenu: '' },
  props: (node) => ({
    title: node.title,
    count: node.count,
    placeholder: node.placeholder,
    narrow: services.viewport.get('narrow'),
    skin: services.settings.get('skin'),
    onQuery: (value: string) => node.doQuery({ value }),
    onMenu: () => node.doMenu({}),
  }),
});

interface PageHeaderProps {
  title: string;
  /** `always` draws the bar on every window; `narrow` only when the window is narrow. */
  appearOn: 'always' | 'narrow';
  narrow: boolean;
  skin: Skin;
  onMenu: () => void;
}

function PageHeaderView({ title, appearOn, narrow, skin, onMenu }: PageHeaderProps) {
  if (appearOn === 'narrow' && !narrow) return null;
  return (
    <Bar skin={skin} title={title}>
      {narrow && <Command skin={skin} glyph="menu" word="Menu" label="Open menu" onClick={onMenu} />}
    </Bar>
  );
}

/** The header of a screen that has no list: its title, and on a narrow window the menu button (`onMenu`). */
export const pageHeader = adapt({
  name: 'jukie.PageHeader',
  component: PageHeaderView,
  published: { title: '', appearOn: { default: 'always', allowed: ['always', 'narrow'] } },
  events: { onMenu: '' },
  props: (node) => ({
    title: node.title,
    appearOn: node.appearOn,
    narrow: services.viewport.get('narrow'),
    skin: services.settings.get('skin'),
    onMenu: () => node.doMenu({}),
  }),
});
