import type { Component, ComponentDefinition, ComponentEvent } from '@duyojs/duyo';

import { services, watch } from '../services';
import { PanelController, panelKey, screenFor, type PanelEntry, type Screen } from '../services/panels';
import { DETAIL_VIEW, LIST_VIEW, SCREEN_VIEW, viewKind, type Behavior } from './common';

interface Panel {
  key: string;
  node: Component;
}

/**
 * How much of a panel shows once another is over it, in px. The stack's `peek`, and (as
 * `--jukie-peek` in pyxis.css) what the panel's content is laid out to fit.
 */
export const PANEL_PEEK = 320;

/** What a panel shows: its section's list, or one item of it. */
function panelContent(skin: string, entry: PanelEntry): ComponentDefinition {
  if (entry.id === undefined) return { kind: viewKind(skin, LIST_VIEW[entry.section]) };
  return {
    kind: viewKind(skin, DETAIL_VIEW[entry.section]),
    itemId: entry.id,
    ...(entry.name ? { itemName: entry.name } : {}),
  };
}

/**
 * What both views of the shell do: follow the URL, show the screen it names, keep the panel
 * stack in step with it, and answer what the screens raise (the shell owns the menu, the URL
 * and the stack). A view adds how its menu opens and how its stack is drawn.
 */
const common = {
  create() {
    this.inherited(arguments);
    this.panelNodes = [] as Panel[];
    this.panelControl = new PanelController({
      render: (entries) => this.drawPanels(entries),
      navigate: (path) => services.router.navigate(path),
      location: () => services.router.pathname,
    });
    watch(this, services.router, 'pathname', () => this.follow());
    this.follow();
  },

  /** The URL changed: show its screen. */
  follow() {
    const pathname = services.router.pathname;
    // The menu closes whenever the route changes, so no menu item has to remember to.
    this.closeMenu();
    const screen = screenFor(pathname);
    if (screen !== this.screen) this.showScreen(screen);
    if (screen === 'panels') (this.panelControl as PanelController).follow(pathname);
  },

  showScreen(screen: Screen) {
    const main = this.$.main!;
    main.destroyComponents();
    this.screen = screen;
    this.panelNodes = [];
    (this.panelControl as PanelController).reset();

    if (screen === 'panels') this.openStack();
    else main.createComponent({ kind: viewKind(this.skin, SCREEN_VIEW[screen]) });
  },

  goTo(_sender: Component, event: ComponentEvent) {
    services.router.navigate(event.path);
    return true;
  },

  openPanel(sender: Component, event: ComponentEvent) {
    const from = this.panelIndexOf(event.originator ?? sender);
    const control = this.panelControl as PanelController;
    control.push(from < 0 ? control.panels.length - 1 : from, {
      key: panelKey(event.section, event.id),
      section: event.section,
      id: event.id,
      ...(event.name ? { name: event.name } : {}),
    });
    return true;
  },

  popPanel(sender: Component, event: ComponentEvent) {
    const from = this.panelIndexOf(event.originator ?? sender);
    if (from > 0) (this.panelControl as PanelController).pop(from - 1);
    return true;
  },
} satisfies Behavior;

/**
 * The Remochi shell: sidebar, the screen the URL names, the player bar, and a drawer for the
 * sidebar on a narrow window. Artists, Albums, Genres and Playlists share one RepanelStack,
 * so a drill-down (an album opened from an artist) piles up a third panel instead of
 * replacing the list.
 */
export const shell = {
  ...common,

  openMenu() {
    this.$.drawer!.setOpen(true);
    return true;
  },

  closeMenu() {
    this.$.drawer!.setOpen(false);
  },

  openStack() {
    // Below 768px (measured against the stack's own width, not the window's) it collapses to
    // one full-screen panel at a time; RepanelStack's default, spelled out.
    this.$.main!.createComponent(
      {
        kind: 'remochi.RepanelStack',
        name: 'stack',
        narrowFit: true,
        narrowFitWidth: 768,
        narrowBehavior: 'single',
        peek: PANEL_PEEK,
        onActiveIndexChange: 'stackMoved',
      },
      { owner: this },
    );
  },

  /** Brings the stack to `entries`: keeps the panels it already has, drops the rest, adds the new. */
  drawPanels(entries: PanelEntry[]) {
    const stack = this.$.stack;
    if (!stack) return;
    const panels = this.panelNodes as Panel[];

    let keep = 0;
    while (keep < panels.length && keep < entries.length && panels[keep]!.key === entries[keep]!.key) keep++;
    for (const gone of panels.splice(keep)) gone.node.destroy();

    for (let i = keep; i < entries.length; i++) {
      const entry = entries[i]!;
      panels.push({
        key: entry.key,
        node: stack.createComponent(
          {
            kind: 'remochi.Repanel',
            components: [
              {
                classes: 'jukie-panel',
                // Narrow mode hides the stack's own grabber, so without a Back control there
                // would be no way back on a narrow window.
                components: [...(i > 0 ? [{ kind: viewKind(this.skin, 'BackBar') }] : []), panelContent(this.skin, entry)],
              },
            ],
          },
          { owner: this },
        ),
      });
    }
    stack.setActiveIndex(Math.max(0, entries.length - 1));
  },

  /** Dragging the grabber back to an earlier panel closes the ones above it. */
  stackMoved(_sender: Component, event: ComponentEvent) {
    const panels = this.panelNodes as Panel[];
    if (event.reason === 'grabber' && event.index < panels.length - 1) {
      (this.panelControl as PanelController).pop(event.index);
    }
  },

  /** Which panel of the stack a component is in, or -1. */
  panelIndexOf(component: Component | undefined) {
    const panels = this.panelNodes as Panel[];
    for (let c = component; c; c = c.parent) {
      const index = panels.findIndex((p) => p.node === c);
      if (index >= 0) return index;
    }
    return -1;
  },
} satisfies Behavior;

/**
 * The Onyx shell: the same screens and the same URLs, drawn the way Onyx draws things. A
 * narrow window gets the navigation in a modal popup, and the drill-down shows one panel
 * at a time with a Back control (there is no stack of panels in Onyx to slide over).
 */
export const onyxShell = {
  ...common,

  openMenu() {
    this.$.drawer!.setShowing(true);
    return true;
  },

  closeMenu() {
    this.$.drawer!.setShowing(false);
  },

  /** One panel at a time: the stack is state, and only its top is on screen. */
  openStack() {},

  drawPanels(entries: PanelEntry[]) {
    const main = this.$.main!;
    const top = entries[entries.length - 1];
    main.destroyComponents();
    if (!top) return;
    main.createComponent({
      classes: 'jukie-panel',
      components: [
        ...(entries.length > 1 ? [{ kind: viewKind(this.skin, 'BackBar') }] : []),
        panelContent(this.skin, top),
      ],
    });
  },

  /** Only the top panel is drawn, and everything raised from it comes from there. */
  panelIndexOf() {
    return (this.panelControl as PanelController).panels.length - 1;
  },
} satisfies Behavior;
