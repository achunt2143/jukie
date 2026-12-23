# Jukie, the music app for Pyxis: plan

Written 2026-12-22.

**Status.** Built (Jukie on `feature/pyxis-music`; the Pyxis side on `release/alpha8`): `org.pyxis.media` in Echo with its permissions and bridge
entries (unit tests pass; not yet run on an image), and Jukie publishing to it. Not built: everything else, including
anything on screen that reads it (quick settings, lock screen, media keys).

## What it is

Jukie is Pyxis's own music app. It plays the music on your machine and your Apple Music library in one place, leaves room
for more services, and tells the rest of the system what is playing so that other surfaces can show and control it.

Four rules shape it:

1. **Everything goes over the service bus.** No side channels between Jukie, the shell and the system.
2. **Files are reached through Echo only.** Jukie never gets more of the disk than it needs.
3. **Simple things are done simply.** Play, pause, skip and "what's on" are fixed verbs on the bus. No model is involved.
4. **A surface gets the least it needs.** Publishing what you play, reading it and controlling it are separate rights.

## The shape

```
 Jukie (pyxis:// web app, Duyo + Remochi)
   player core: one queue, one active engine
   sources:  local  |  apple music  |  (later streamers)
        |                    |
        | files, now playing | MusicKit JS
        v
 Echo   org.pyxis.filesystem   music scope, range reads        (extend)
        org.pyxis.media        now playing and transport       (new)
        org.pyxis.audio        volume, outputs, levels         (extend)
        org.pyxis.settings     pyxis.wallpaper.music           (new key)
        |
        v
 Shell  quick settings card, lock screen, Daylight wallpaper
 Evo    media keys
```

## 1. Sources

A source is one interface, so a new streamer is one new module and no changes to the screens:

| Part | Meaning |
| --- | --- |
| `id` | `local`, `apple`, ... Track, album and artist ids are prefixed with it (`apple:l.abc`, `local:Albums/x/01.flac`). |
| `capabilities` | what it can do: library, search, playlists, seek, lyrics |
| library | songs, albums, artists, playlists, search |
| engine | load, play, pause, seek, position, ended |

The player core owns the queue. Each queue item names its source, and the core picks that source's engine. A queue may mix
sources; moving between engines will have a short gap, and that is accepted. There is no gapless promise at first.

## 2. Now playing: `org.pyxis.media`

A system service in Echo. Apps cannot register `org.pyxis.*` names, so this cannot live in Jukie.

| Method | Right needed | Does |
| --- | --- | --- |
| `update` | `media` | the calling app says what it is playing |
| `release` | `media` | the calling app stops being a player |
| `getNowPlaying` | `media.control` (privileged) | what the active player is playing |
| `command` | `media.control` (privileged) | `play`, `pause`, `toggle`, `next`, `previous`, `seek`, `stop` |

| Signal | Who hears it |
| --- | --- |
| `NowPlayingChanged` | holders of `media.control` |
| `CommandRequested` | only the app it names |

**Arbitration.** One player is active. An app that starts playing takes over, and the one before it is told to pause.

**Position** is not streamed. A player sends it when something changes; readers work it out from the position, when it was
taken and the rate.

**Security.**

- The app's identity is stamped by the bridge, never taken from the page.
- A player can publish but cannot read or control other players.
- Text is length-capped and drawn as text.
- Artwork must be a small `data:` image. No URLs, so the shell never fetches anything an app chose.
- Commands are a fixed list. The only argument is a number, for `seek`.
- A player that closes or crashes is dropped.
- The lock screen follows its own setting (`pyxis.lock.media`: hidden, controls, full).

**Smart without a model.** All of these are plain rules on top of the service:

- media keys on the keyboard
- a now playing card in quick settings and on the lock screen
- pause when headphones are unplugged
- music dips under notification sounds
- "play <artist>" from desktop search, sent to the default music app as one more verb (`playFromSearch`)

## 3. Audio controls on the bus

`org.pyxis.audio` already has volume, mute and output choice. To add:

- **Media keys.** Evo binds the XF86 audio keys: play and skip go to `org.pyxis.media`, volume goes to `org.pyxis.audio`.
  There is no binding for them today.
- **Output removed.** A signal when the default output goes away, which pauses the active player.
- **Levels** for the wallpaper (below).
- Per-app volume, later.

## 4. Local files, through Echo

Two gaps in `org.pyxis.filesystem` today: an app gets either its own data or your whole home (`filesystem:user`), and a
read is one reply of at most 8 MiB.

- **A `music` scope:** `~/Music` and nothing else, read-only, behind a new `filesystem.music` right.
- **Range reads:** `readFile` takes `offset` and `length` and also answers with the file's size.
- **Playback:** Jukie reads a track in pieces, makes a blob URL and plays that in `<audio>`. The next track is read ahead.
- **Library index:** tags are read from the start and end of each file, and kept in Jukie's own data. A file is read again
  only when its size or time changes. Scans happen on open and on request.
- **Formats:** FLAC, Opus, Ogg, WAV, MP3 and AAC. ALAC does not play in Gecko. MP3 and AAC need checking on the image.

## 5. The wallpaper flows with the music

- **Setting:** `pyxis.wallpaper.music`, on or off, **off by default**.
- **In effect only** when something is playing, `pyxis.wallpaper.motion` is `flow` and `pyxis.animations` is `full`.
- **Where the levels come from:** Echo measures PipeWire's monitor and sends a few numbers (low, mid, high) about 20 times a
  second, only while the shell asks. Jukie cannot do this itself: protected Apple Music audio gives Web Audio silence.
  Measuring at the output works for every source, and only numbers leave Echo, never sound.
- **What it does:** changes drift speed and glow by small amounts. No flashing.
- **A cheaper first step:** tint the scene from the album art and move a little faster while playing. No audio measuring.

## 6. Apple Music on Pyxis: what has to be proved first

None of these can be checked off the device, and any one of them could change the plan.

| Question | Why it may fail | Fallback |
| --- | --- | --- |
| Does protected playback work in Vela? | It needs the Widevine module, downloaded per app profile | None for Apple Music; local playback is unaffected |
| Does MusicKit JS load from a `pyxis://` page? | A remote script on a custom scheme | Ship a small hosted page as the player |
| Does Apple sign-in work? | It opens a popup; app windows have no browser chrome | The broker sign-in that Jukie 2.2.0 uses |
| Where does the developer token come from? | It is baked into the build and expires within six months | A token endpoint on the broker |

## Order of work

| Phase | What | Repos | Done when |
| --- | --- | --- | --- |
| 0 | Device spike for section 6, plus local formats | jukie | each row answered on an image |
| 1 | Jukie as a Pyxis app: manifest, React 19, `@pyxis/app-sdk` theme and settings, the source interface with Apple Music behind it | jukie, pyxis-experience | it installs and runs on an image |
| 2 | Local music: `music` scope, range reads, local source, indexer | pyxis, jukie | a folder of files browses and plays |
| 3 | Now playing: `org.pyxis.media`, bridge, SDK, media keys, quick settings, lock screen | pyxis, pyxis-experience, jukie | the keyboard and quick settings drive Jukie |
| 4 | Wallpaper: the setting, levels, Daylight | pyxis, pyxis-experience | the desktop moves with the music, and stops when told |
| 5 | Desktop search verbs, output-removed pause, more streamers | all | |

Phase 3's Echo service is built first because it can be tested on any machine, and phases 1, 4 and 5 depend on it.
Phase 0 needs an image, so it should be run as soon as one is being built.

**Branches.** Pyxis work belongs to alpha 8 and goes on `release/alpha8` (alpha 7 is published).

## Open decisions

| Question | Assumed until told otherwise |
| --- | --- |
| What does the lock screen show? | Title, artist and controls |
| Is Jukie built into the image, or installed from a package? | Built in |
| Is the folder only `~/Music`, or can folders be added? | `~/Music` only, at first |
| Does Jukie stay in its own repository? | Yes; the image builds it from there |
