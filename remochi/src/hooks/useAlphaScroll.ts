import { useMemo, useRef } from 'react';

// Drives an AlphaScroller against an already-sorted list: figures out which
// item is the first one under each letter, hands back a ref callback to
// attach to that item's row, and a scrollTo(letter) to jump there.
export function useAlphaScroll<T>(items: T[], getLabel: (item: T) => string) {
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const letterForItem = useMemo(() => {
    const map = new Map<T, string>();
    const seenLetters = new Set<string>();
    for (const item of items) {
      const label = getLabel(item);
      const letter = label && /[A-Za-z]/.test(label[0]) ? label[0].toUpperCase() : '#';
      if (!seenLetters.has(letter)) {
        seenLetters.add(letter);
        map.set(item, letter);
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  function getRowRef(item: T) {
    const letter = letterForItem.get(item);
    if (!letter) return undefined;
    return (el: HTMLElement | null) => { refs.current[letter] = el; };
  }

  // The letter to show a section divider for, only on the item that starts
  // its group — undefined for every other item.
  function getGroupLetter(item: T): string | undefined {
    return letterForItem.get(item);
  }

  function scrollTo(letter: string) {
    refs.current[letter]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return { getRowRef, getGroupLetter, scrollTo };
}
