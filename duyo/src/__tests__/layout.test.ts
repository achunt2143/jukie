import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** The shell's layout lives in CSS, which the jsdom tests do not lay out, so its contracts are read. */
describe('app.css', () => {
  it('shows what only a phone needs (the Now Playing button) on narrow windows alone', () => {
    // hidden by default...
    expect(/\.jukie-narrow-only\s*\{([^}]*)\}/.exec(css)?.[1]).toMatch(/display:\s*none\s*!important/);
    // ...and shown inside the same breakpoint the sidebar disappears at
    const narrow = /@media \(max-width: 768px\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(narrow).toMatch(/\.jukie-narrow-only\s*\{[^}]*display:\s*inline-flex\s*!important/);
    expect(narrow).toMatch(/\.jukie-nav\s*\{[^}]*display:\s*none/);
  });
});
