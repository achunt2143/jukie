# Jukie for Duyo

Jukie, the unofficial Apple Music client, as a [Duyo](https://github.com/achunt2143/duyo) app. It is the
[`remochi/`](../remochi) React app ported piece by piece, with two views of the same app:

- **Remochi**, the primary one: the webOS look of the React app, built from `remochi.*` kinds.
- **Onyx**, the second: the same screens, URLs and behaviour in the light-grey Enyo 2 look, built from `onyx.*` kinds.

Choose between them in **Settings → Interface**. The switch is live: the library stays loaded and the song keeps playing.

## Run it

```bash
npm install
cp .env.example .env.local     # then put your Apple Music developer token in it
npm run dev                    # http://localhost:5174
```

No Apple Music account to hand? `npm run dev:mock` swaps MusicKit for a stand-in library
([`dev/mock-musickit.js`](dev/mock-musickit.js)) and opens every screen without signing in; add `?signedin=1` to skip the
login screen. The tests run against the same stand-in.

| | |
| --- | --- |
| `npm run dev` / `dev:mock` | the app, against Apple Music / against the stand-in |
| `npm run typecheck` | `duyo-views --check` (specs valid, generated types current), then `tsc` |
| `npm run build` | typecheck, then the production bundle |
| `npm test` | 60 tests: the panel logic, the services, the whole app in both views, the Pyxis identity and the theme |
| `npm run views` | regenerate the `*.view.gen.ts` files (the dev server and `build` do it too) |

The developer token is read from `VITE_MUSICKIT_DEV_TOKEN` in `.env.local` (gitignored, like the repo's other `*.local.*`
secrets) instead of living in the source. Vite inlines it into the client bundle, as a MusicKit developer token always is.

## How the React app became a Duyo app

| React app (`remochi/`) | Here |
| --- | --- |
| `api/*`, `types/*`, MusicKit declarations | Unchanged, in [`src/api`](src/api) and [`src/types`](src/types). This was the solid part. |
| Context stores (`AuthStore`, `LibraryStore`, `PlayerStore`, `SettingsStore`) | Non-visual Duyo kinds with published properties, in [`src/services`](src/services): `jukie.Auth`, `jukie.Library`, `jukie.Player`, `jukie.Settings`. They belong to no screen, so a view can come and go without losing the library or interrupting playback. |
| `react-router` | `jukie.Router` over the History API, plus [`panels.ts`](src/services/panels.ts) for the drill-down stack |
| `NavDrawerStore`, `useMediaQuery` | The drawer is the `open` property of a `remochi.SlidingMenu`; `jukie.Viewport` publishes `narrow` |
| `components/*` (`TrackList`, `GridTile`, `DetailHero`, `AlphaScroller`, `SpriteIcon`, …) | The `jukie.*` pack in [`src/widgets`](src/widgets): kinds with plain-data published properties, drawn for whichever view is on screen |
| `views/*.tsx` | A `.view.json` design and a code-behind for each screen, in [`src/skins`](src/skins) and [`src/screens`](src/screens) |
| `App.tsx`, `AuthGate`, `PanelHost` | `Jukie.<View>.App` (picks loading, login or shell), `Shell` (sidebar, screen, player, drawer) |

```
src/
├── api/ types/             the plumbing, as it was
├── services/               state as Duyo kinds: Auth, Library, Player, Settings, Router, Viewport; panel logic
├── widgets/                the jukie.* pack: TrackList, EntityList, DetailHero, Scrubber, NowPlaying, …
├── screens/                behaviour, written once: what each screen does, for both views
├── skins/remochi/          designs (*.view.json) in remochi.* and jukie.* kinds, and pyxis.css — the primary view
├── skins/onyx/             designs in onyx.* and jukie.* kinds
├── boot.ts  main.ts        packs, runtime, services, and which view to draw
└── app.css                 shell layout and the --jukie-* colours each view gives the shared widgets
```

**Design as data, behaviour as code.** Each screen's layout is a `*.view.json` (Songs, Settings, …) that people, tools and
the Duyo Designer can edit. What it *does* is a code-behind in `src/screens`, written once. Each view pairs the two with
`view(spec, behaviour satisfies CodeBehind)`, so TypeScript checks the behaviour against the handlers and named components
that view's spec uses, from the types `duyo-views` writes beside it. Rename a handler in one spec and the build says so.

**Two views, one app.** Both views share the services, the `jukie.*` widgets and the behaviour. They differ where the
designs differ: the shell (Remochi slides panels over each other in a `RepanelStack`; Onyx shows one panel at a time with
a Back control, and opens its narrow-window navigation as a modal popup), the controls, and the headers.

## On Pyxis

Where the Pyxis bridge (`window.pyxis`) is present, [`pyxis/nowPlaying.ts`](src/pyxis/nowPlaying.ts) tells
`org.pyxis.media` what is playing and obeys its play, pause, skip and seek. The plan for Jukie as Pyxis's music app is
[`docs/pyxis-music-plan.md`](../docs/pyxis-music-plan.md).

## The Remochi view looks like Pyxis

The Remochi view follows the design of Pyxis's PIM apps (Notes, Contacts, Tasks), so it sits beside them. Jukie's layout
(sidebar, panels, player), its player controls and its teardrop album art are its own.
[`pyxis.css`](src/skins/remochi/pyxis.css) does it, under `.jukie-skin-remochi`, with one rule:

**Remochi's own components keep Remochi's own shapes**, as its design doc has them. Toggles, sliders, dropdowns, items, dialogs,
panels (and their scallop) and the drawer are stock; there are no `--mochi-corner*` overrides.

| In the PIM apps | In Jukie |
| --- | --- |
| Flat, matte panes in three tones | The sidebar is the rail, a panel under another is the stream, what is in front is the sheet |
| Mochi Light capitals for titles, Bold Oblique for names | Screen and hero titles; song, album and artist names |
| A count in a `Badge`, commands as capped words | Every pane's head: `( Menu )`, `( Search )`, `( Back )` |
| `NubbinDivider` between groups | Between the sidebar's groups, and under an album's or artist's hero |
| No icons in menus | The sidebar and drawer are words |
| The current row tinted, with a bar at its edge | The current page and the playing song |
| A ruled ledge | The player, with the playing position along its edge |

The bar overlays the screen, so what sits under it matters: the stack of panels **ends where the bar begins** (each panel's drag
handle is on its bottom edge, and would otherwise be under the controls), and screens that scroll pass under it and scroll clear.

On a phone the sidebar is a drawer, so the player bar carries a **Now Playing** button (the leftmost tile; lit while you are on that
page) in both views. It is `jukie-narrow-only`: hidden on wide windows, where the sidebar has the link.

The same care goes into what is *beside* things: the sidebar ends above the bar too (it grows with the playlists, and scrolls
under a fade); stacked panels are opaque, because each is partly over the one behind; a panel with another over it lays its
content out in the width that shows (the stack's `peek`, 320px, mirrored as `--jukie-peek`); the artist/album hero is a
container query on its own width, so it stacks in a narrow panel on any screen; and long names in lists end in an ellipsis.

It follows Remochi's light and dark themes. The `--px-*` values are `@pyxis/app-sdk`'s `identity.css`; a test
(`pyxis.test.ts`) pins the corner, the spinner's colours and Mochi's faces to them, and checks that nothing it restyles
reaches outside the Remochi view or reshapes a Remochi component. The Onyx view keeps its own look.

## Notes for Duyo

Found while porting; none stops anything working.

- **Published names that clash with a `Component` member are dropped silently.** `path`, `show` and the like are
  already `in` every component, so declaring them under `published` creates no accessor and raises no diagnostic. The
  router publishes `pathname`, `PageHeader` has `appearOn`, and `NavItem` has `to` for that reason.
- **`duyo-views` writes an unused `Instance` import for a spec with no named components**, which fails
  `noUnusedLocals`. `Loading`, `BackBar` and `NowPlaying` each name one component to avoid it.
- **Vite's dev server needs `optimizeDeps.include` for React** when `@duyojs/duyo` comes from npm, because it ships TSX
  that imports React and Vite only discovers that at run time (see [`vite.config.ts`](vite.config.ts)). Inside the Duyo
  repo the workspace links hide this.
- It depends on `@duyojs/duyo@^1.4.0` and `remochi@^0.7.0`.

## A note for Remochi

`SlidingMenu` (0.6.0 and 0.7.0) measures its `[aria-current="page"]` item in a layout effect with no dependency list. Here,
flipping the theme with such an item in the menu looped React (`Maximum update depth exceeded`) and blanked the app.
[`Menu.tsx`](src/widgets/Menu.tsx) works around it by not passing `isActive`. jsdom does not reproduce it, so check a
Remochi upgrade by flipping Dark mode in a browser.

## What changed on purpose

- The position is read every 250 ms while playing (the React app polled every animation frame). The clock and scrubber
  only move once a second.
- Dragging the scrubber no longer fights MusicKit's own clock for the position.
- The Now Playing covers measure their container even when the screen opens with nothing playing (the React version
  never attached its `ResizeObserver` in that case).
- `musickit.d.ts` puts the playback methods on the instance, where MusicKit JS v3 has them and where `player.ts` already
  called them; the old declaration did not type-check.
- Artist artwork lookups redraw the list at most every 150 ms instead of once per artist.

Not done: the `jukie.*` kinds have no generated types (`this.$.list` in a code-behind is a plain `Component`, where
`remochi.*` ones are typed), and the real Apple sign-in has not been exercised (the app reaches Apple's login screen with a
real token; everything after it was run against the stand-in).
