import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PANEL_PEEK } from '../screens/shell';

// Vitest does not process CSS imports, so the file is read as text (tests run from the app's root).
const css = readFileSync(resolve(process.cwd(), 'src/skins/remochi/pyxis.css'), 'utf8');

/** Reads a custom property's value out of the stylesheet's first declaration of it. */
const token = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();

/**
 * The values are Pyxis's (@pyxis/app-sdk identity.css, identity.ts, and Evo's identity.rs): the
 * waterdrop, the spinner's colours and Mochi's faces. A drift here means Jukie has stopped
 * matching the system it is meant to sit beside.
 */
describe('pyxis.css', () => {
  it('is the waterdrop: round but for a nearly sharp top-right, scaled for small things', () => {
    expect(token('--px-corner')).toBe('16px 4px 16px 16px');
    expect(token('--px-corner-40')).toBe('12px 3px 12px 12px');
    expect(token('--px-corner-20')).toBe('7px 2px 7px 7px');
  });

  it("has the remochi spinner's colours, sampled from its GIF", () => {
    expect(token('--px-spinner-red')).toBe('#ff4a4a');
    expect(token('--px-spinner-blue')).toBe('#69cdff');
    expect(token('--px-spinner-yellow')).toBe('#ffb80d');
  });

  it("sets Mochi's faces for display, interface and the one emphasised word", () => {
    expect(token('--px-font-display')).toContain("'Mochi Light'");
    expect(token('--px-font-ui')).toContain("'Mochi Medium'");
    expect(token('--px-font-accent')).toContain("'Mochi Bold Oblique'");
    expect(token('--px-font-display-tracking')).toBe('0.14em');
  });

  it("leaves Remochi's own components in Remochi's own shapes", () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');

    // Its corner tokens are what reshape toggles, dropdowns, items, dialogs and panels at once.
    expect(rules).not.toMatch(/--mochi-corner|--mochi-scallop/);

    // And nothing rounds a Remochi component directly: the waterdrop is for Jukie's own pieces.
    const reshaped = [...rules.matchAll(/([^{}@;][^{}]*?)\{([^{}]*)\}/g)]
      // (an accent light drawn on a component, as `::before`, is not the component's shape)
      .filter(([, selector, body]) => /border-radius/.test(body!) && !/::(before|after)/.test(selector!))
      .map(([, selector]) => selector!.trim())
      .filter((selector) => /\.mochi-|\.repanel|\[role=|data-duyo-kind=['"]remochi\./.test(selector));
    expect(reshaped).toEqual([]);
  });

  it("ends the panel stack where the player bar begins, so the panels' handles are not under the controls", () => {
    // Each panel's grabber is on its bottom edge. The bar overlays the screen, so a stack that ran
    // to the bottom of it would put every handle beneath the controls.
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rules).toMatch(
      /\.jukie-main > \[data-duyo-kind='remochi\.RepanelStack'\]\s*\{[^}]*height:\s*calc\(100% - var\(--jukie-bar-h\)\)/,
    );
  });

  it('ends the sidebar above the bar too, with room to scroll its last item clear of the fade', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const nav = /\.jukie-skin-remochi \.jukie-nav\s*\{([^}]*)\}/.exec(rules)?.[1] ?? '';
    expect(nav).toMatch(/height:\s*calc\(100% - var\(--jukie-bar-h\)\)/);
    expect(nav).toMatch(/padding:[^;]*\b3[6-9]px\b|padding:[^;]*\b[4-9]\dpx\b/);
  });

  it('draws panels in a stack opaque, because each is partly over the one behind it', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const panel = /\.jukie-skin-remochi \.mochi-panel\s*\{([^}]*)\}/.exec(rules)?.[1] ?? '';
    expect(panel).toMatch(/background:/);
    expect(panel).not.toMatch(/transparent|rgba|opacity/);
  });

  it("lays a covered panel's content out in the width that shows, the stack's peek", () => {
    expect(token('--jukie-peek')).toBe(`${PANEL_PEEK}px`);
  });

  it("lets a list item's content shrink, so a long title ends in an ellipsis and is not cut off", () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(/\.jukie-skin-remochi \.mochi-list-item-content\s*\{([^}]*)\}/.exec(rules)?.[1]).toMatch(/min-width:\s*0/);
  });

  it('keeps everything it restyles under the Remochi view, bar the tokens and the portaled drawer', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const selectors = [...rules.matchAll(/(?:^|[};])\s*([^{}@;\s][^{}]*?)\s*\{/g)].map((m) => m[1]!.trim());
    expect(selectors.length).toBeGreaterThan(40);
    const loose = selectors.filter((s) => !s.includes('.jukie-skin-remochi') && !s.startsWith(':root') && s !== '.mochi-sliding-menu');
    expect(loose).toEqual([]);
  });
});
