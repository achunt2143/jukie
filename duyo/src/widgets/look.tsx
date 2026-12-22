import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import * as R from 'remochi';

import type { Skin } from '../services';
import { GLYPHS, type GlyphName } from './Icon';

/**
 * The few pieces the data-driven widgets draw differently in each view of the app: a list, a
 * row in it, and the letter that starts a run of names. Everything else about a widget is the
 * same in Remochi and Onyx, and takes its colours from the `--jukie-*` variables each view sets.
 */

export function RowList({ skin, children }: { skin: Skin; children: ReactNode }) {
  return skin === 'onyx' ? <div className="jukie-rows">{children}</div> : <R.List>{children}</R.List>;
}

export function Row({ skin, onSelect, children }: { skin: Skin; onSelect: () => void; children: ReactNode }) {
  if (skin === 'onyx') {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') onSelect();
    };
    return (
      <div className="onyx-item onyx-tap-highlight" role="button" tabIndex={0} onClick={onSelect} onKeyDown={onKey}>
        {children}
      </div>
    );
  }
  return <R.ListItem onSelect={(selected) => { if (selected) onSelect(); }}>{children}</R.ListItem>;
}

export function LetterBreak({ skin, letter, style }: { skin: Skin; letter: string; style?: CSSProperties }) {
  if (skin === 'onyx') {
    return (
      <div className="onyx-divider-alpha" style={style}>
        <div className="onyx-divider-alpha-caption">{letter}</div>
      </div>
    );
  }
  return (
    <div className="jukie-letter" style={style}>
      <h4>{letter}</h4>
    </div>
  );
}

/** A bare button that shows a Material glyph: the menu, search and back controls. */
export function GlyphButton({
  glyph,
  label,
  onClick,
  size = 22,
}: {
  glyph: GlyphName;
  label: string;
  onClick: () => void;
  size?: number;
}) {
  const Glyph = GLYPHS[glyph];
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontSize: size,
        color: 'var(--jukie-text)',
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        padding: 0,
      }}
    >
      <Glyph />
    </button>
  );
}
