import { adapt } from '@duyojs/duyo/react';

const LETTERS = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function AlphaScrollerView({ onSelect }: { onSelect: (letter: string) => void }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        right: 8,
        top: '50%',
        transform: 'translateY(-50%)',
        gap: 1,
        zIndex: 10,
      }}
    >
      {LETTERS.map((l) => (
        <button
          key={l}
          onClick={() => onSelect(l)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            padding: '1px 4px',
            color: 'var(--jukie-accent)',
            lineHeight: 1.2,
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** A to Z down the edge of the screen. Tapping a letter raises `onSelectLetter` with `{ letter }`. */
export const alphaScroller = adapt({
  name: 'jukie.AlphaScroller',
  component: AlphaScrollerView,
  events: { onSelectLetter: '' },
  props: (node) => ({ onSelect: (letter: string) => node.doSelectLetter({ letter }) }),
});
