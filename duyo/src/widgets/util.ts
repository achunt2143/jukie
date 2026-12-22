import type { Component } from '@duyojs/duyo';

/** 187000 -> "3:07" */
export function fmt(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The heading letter of a name; anything that doesn't start with A-Z falls under "#". */
export function letterOf(label: string): string {
  return label && /[A-Za-z]/.test(label[0]!) ? label[0]!.toUpperCase() : '#';
}

/**
 * For an already-sorted list: the letter to draw a divider for, on the first item under each
 * letter only (the index of that item -> its letter).
 */
export function groupStarts<T>(items: readonly T[], label: (item: T) => string): Map<number, string> {
  const starts = new Map<number, string>();
  const seen = new Set<string>();
  items.forEach((item, index) => {
    const letter = letterOf(label(item));
    if (seen.has(letter)) return;
    seen.add(letter);
    starts.set(index, letter);
  });
  return starts;
}

/** Scrolls a list kind to the first row under `letter` (rows mark themselves with `data-letter`). */
export function scrollToLetter(node: Component, letter: string): void {
  const row = document.querySelector<HTMLElement>(`[data-duyo-id="${node.id}"] [data-letter="${letter}"]`);
  row?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

/**
 * The Remochi theme a node is drawn in, found from its ThemeWrapper (the view's root is one by
 * inheritance, so its kind is not named `remochi.ThemeWrapper`). Anything else is light.
 */
export function themeOf(node: Component): 'dark' | 'light' {
  for (let c = node.parent; c; c = c.parent) {
    if (c.resolved.ancestry.includes('remochi.ThemeWrapper')) return c.get('resolvedTheme') === 'light' ? 'light' : 'dark';
  }
  return 'light';
}
