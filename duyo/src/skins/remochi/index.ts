/**
 * The Remochi view of Jukie, the primary one: every screen as a `.view.json` design in
 * `remochi.*` and `jukie.*` kinds, with the behaviour it shares with the Onyx view.
 *
 * `satisfies CodeBehind` makes TypeScript check each behaviour against the handlers and
 * named components its spec uses, from the types `duyo-views` writes beside the spec.
 */
import { view } from '@duyojs/duyo';

import './pyxis.css';

import { app, login } from '../../screens/app';
import { albumDetail, artistDetail, genreDetail, nowPlaying, playlistDetail, searchScreen, settings } from '../../screens/details';
import { albums, artists, genres, libraryMenu, playlists, songs } from '../../screens/library';
import { backBar, nav, playerBar } from '../../screens/nav';
import { shell } from '../../screens/shell';

import albumDetailSpec from './AlbumDetail.view.json';
import type { CodeBehind as AlbumDetailBehavior } from './AlbumDetail.view.gen.js';
import albumsSpec from './Albums.view.json';
import type { CodeBehind as AlbumsBehavior } from './Albums.view.gen.js';
import appSpec from './App.view.json';
import type { CodeBehind as AppBehavior } from './App.view.gen.js';
import artistDetailSpec from './ArtistDetail.view.json';
import type { CodeBehind as ArtistDetailBehavior } from './ArtistDetail.view.gen.js';
import artistsSpec from './Artists.view.json';
import type { CodeBehind as ArtistsBehavior } from './Artists.view.gen.js';
import backBarSpec from './BackBar.view.json';
import type { CodeBehind as BackBarBehavior } from './BackBar.view.gen.js';
import genreDetailSpec from './GenreDetail.view.json';
import type { CodeBehind as GenreDetailBehavior } from './GenreDetail.view.gen.js';
import genresSpec from './Genres.view.json';
import type { CodeBehind as GenresBehavior } from './Genres.view.gen.js';
import libraryMenuSpec from './Library.view.json';
import type { CodeBehind as LibraryBehavior } from './Library.view.gen.js';
import loadingSpec from './Loading.view.json';
import loginSpec from './Login.view.json';
import type { CodeBehind as LoginBehavior } from './Login.view.gen.js';
import navSpec from './Nav.view.json';
import type { CodeBehind as NavBehavior } from './Nav.view.gen.js';
import nowPlayingSpec from './NowPlaying.view.json';
import type { CodeBehind as NowPlayingBehavior } from './NowPlaying.view.gen.js';
import playerBarSpec from './PlayerBar.view.json';
import type { CodeBehind as PlayerBarBehavior } from './PlayerBar.view.gen.js';
import playlistDetailSpec from './PlaylistDetail.view.json';
import type { CodeBehind as PlaylistDetailBehavior } from './PlaylistDetail.view.gen.js';
import playlistsSpec from './Playlists.view.json';
import type { CodeBehind as PlaylistsBehavior } from './Playlists.view.gen.js';
import searchSpec from './Search.view.json';
import type { CodeBehind as SearchBehavior } from './Search.view.gen.js';
import settingsSpec from './Settings.view.json';
import type { CodeBehind as SettingsBehavior } from './Settings.view.gen.js';
import shellSpec from './Shell.view.json';
import type { CodeBehind as ShellBehavior } from './Shell.view.gen.js';
import songsSpec from './Songs.view.json';
import type { CodeBehind as SongsBehavior } from './Songs.view.gen.js';

view(appSpec, app satisfies AppBehavior);
view(loadingSpec);
view(loginSpec, login satisfies LoginBehavior);
view(shellSpec, shell satisfies ShellBehavior);
view(navSpec, nav satisfies NavBehavior);
view(playerBarSpec, playerBar satisfies PlayerBarBehavior);
view(backBarSpec, backBar satisfies BackBarBehavior);

view(libraryMenuSpec, libraryMenu satisfies LibraryBehavior);
view(songsSpec, songs satisfies SongsBehavior);
view(albumsSpec, albums satisfies AlbumsBehavior);
view(artistsSpec, artists satisfies ArtistsBehavior);
view(genresSpec, genres satisfies GenresBehavior);
view(playlistsSpec, playlists satisfies PlaylistsBehavior);

view(albumDetailSpec, albumDetail satisfies AlbumDetailBehavior);
view(artistDetailSpec, artistDetail satisfies ArtistDetailBehavior);
view(genreDetailSpec, genreDetail satisfies GenreDetailBehavior);
view(playlistDetailSpec, playlistDetail satisfies PlaylistDetailBehavior);

view(searchSpec, searchScreen satisfies SearchBehavior);
view(nowPlayingSpec, nowPlaying satisfies NowPlayingBehavior);
view(settingsSpec, settings satisfies SettingsBehavior);
