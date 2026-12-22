/*
 * A stand-in for MusicKit JS v3, for `npm run dev:mock`: a small library, a player that
 * keeps time, and the same events and call shapes the app uses. Not for production.
 *
 * Open the app with ?signedin=1 to skip the sign-in screen.
 */
(function () {
  const HUES = [8, 28, 48, 150, 190, 215, 265, 300, 330];
  const art = (seed) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 100 100'>` +
        `<rect width='100' height='100' fill='hsl(${HUES[seed % HUES.length]} 55% 45%)'/>` +
        `<circle cx='50' cy='50' r='${18 + (seed % 5) * 6}' fill='hsl(${HUES[(seed + 3) % HUES.length]} 60% 70%)' opacity='.8'/></svg>`,
    );
  const artwork = (seed) => ({ url: art(seed), width: 300, height: 300 });

  const ARTISTS = ['99 Balloons', 'Aurora Lane', 'Blue Harbor', 'Cobalt Sky', 'Delta Echo', 'Ember Hollow', 'Zenith Park'];
  const GENRES = ['Rock', 'Pop', 'Jazz', 'Electronic'];
  const WORDS = ['Morning', 'Static', 'Lantern', 'Orbit', 'Velvet', 'Harbor', 'Paper', 'Signal', 'Drift', 'Ember', 'Glass', 'Tide'];

  const songs = [];
  const albums = [];
  ARTISTS.forEach((artistName, a) => {
    for (let al = 0; al < 2 + (a % 2); al++) {
      const albumId = `l.al${a}${al}`;
      const albumName = `${WORDS[(a * 3 + al) % WORDS.length]} ${['Hours', 'Light', 'Lines'][al % 3]}`;
      const albumTracks = [];
      for (let t = 0; t < 4; t++) {
        const n = songs.length;
        const song = {
          id: `i.s${n}`,
          type: 'library-songs',
          attributes: {
            name: `${WORDS[(n * 5) % WORDS.length]} ${['Song', 'Part', 'Dream', 'Road'][t]}`,
            artistName,
            albumName,
            artwork: artwork(a * 3 + al),
            durationInMillis: 150000 + ((n * 7919) % 120000),
            trackNumber: t + 1,
            discNumber: 1,
            genreNames: [GENRES[(a + al) % GENRES.length]],
            playParams: { id: `i.s${n}`, kind: 'song', isLibrary: true },
          },
        };
        songs.push(song);
        albumTracks.push(song);
      }
      albums.push({
        id: albumId,
        type: 'library-albums',
        attributes: { name: albumName, artistName, artwork: artwork(a * 3 + al), trackCount: albumTracks.length, releaseDate: `${1998 + a * 3 + al}-05-01` },
        relationships: { tracks: { data: albumTracks } },
        artist: artistName,
      });
    }
  });

  const artists = ARTISTS.map((name, a) => ({
    id: `r.ar${a}`,
    type: 'library-artists',
    attributes: { name },
    relationships: { albums: { data: albums.filter((al) => al.artist === name) } },
  }));

  const playlists = ['Road Trip', 'Late Night', 'Focus'].map((name, p) => {
    const tracks = songs.filter((_, i) => i % (p + 3) === 0).slice(0, 12);
    return {
      id: `p.pl${p}`,
      type: 'library-playlists',
      attributes: { name, description: { standard: p === 0 ? 'Songs for the long way round' : '' }, artwork: artwork(p + 4), trackCount: tracks.length },
      relationships: { tracks: { data: tracks } },
    };
  });

  const ok = (data) => ({ data });
  const one = (list, id) => ok({ data: list.filter((x) => x.id === id) });
  const match = (list, term) => list.filter((x) => (x.attributes.name || '').toLowerCase().includes(term.toLowerCase()));

  function music(path, params = {}) {
    return new Promise((resolve) => {
      setTimeout(() => resolve(route(path, params)), 120);
    });
  }

  function route(path, params) {
    const page = (list) => ok({ data: list.slice(params.offset || 0, (params.offset || 0) + (params.limit || 100)) });
    if (path === '/v1/me/storefront') return ok({ data: [{ id: 'us' }] });
    if (path === '/v1/me/library/songs') return page(songs);
    if (path === '/v1/me/library/albums') return page(albums);
    if (path === '/v1/me/library/artists') return page(artists);
    if (path === '/v1/me/library/playlists') return page(playlists);
    let m;
    if ((m = path.match(/^\/v1\/me\/library\/albums\/(.+)$/))) return one(albums, m[1]);
    if ((m = path.match(/^\/v1\/me\/library\/artists\/(.+)$/))) return one(artists, m[1]);
    if ((m = path.match(/^\/v1\/me\/library\/playlists\/(.+)$/))) return one(playlists, m[1]);
    if (path === '/v1/me/library/search') {
      return ok({
        results: {
          'library-songs': { data: match(songs, params.term) },
          'library-albums': { data: match(albums, params.term) },
          'library-artists': { data: match(artists, params.term) },
        },
      });
    }
    if (/^\/v1\/catalog\/[^/]+\/search$/.test(path)) {
      const hit = artists.find((a) => a.attributes.name === params.term);
      const seed = hit ? artists.indexOf(hit) : 0;
      return ok({
        results: {
          artists: { data: match(artists, params.term).map((a) => ({ ...a, attributes: { ...a.attributes, artwork: artwork(seed + 2) } })) },
          songs: { data: [] },
          albums: { data: [] },
        },
      });
    }
    return ok({ data: [] });
  }

  const listeners = {};
  const emit = (name, payload) => (listeners[name] || []).slice().forEach((fn) => fn(payload));

  const mk = {
    developerToken: 'mock-token',
    musicUserToken: null,
    isAuthorized: new URLSearchParams(location.search).get('signedin') === '1',
    get authorizationStatus() {
      return mk.isAuthorized ? 'authorized' : 'unauthorized';
    },
    api: { music },
    isPlaying: false,
    nowPlayingItem: null,
    playbackState: 0,
    currentPlaybackTime: 0,
    shuffleMode: 0,
    repeatMode: 0,
    queue: { items: [], position: 0 },
    addEventListener(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
    },
    removeEventListener(name, fn) {
      listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
    },
    authorize() {
      return new Promise((resolve) =>
        setTimeout(() => {
          mk.isAuthorized = true;
          mk.musicUserToken = 'mock-user-token';
          emit('authorizationStatusDidChange', {});
          resolve('mock-user-token');
        }, 300),
      );
    },
    async unauthorize() {
      mk.isAuthorized = false;
      mk.pause();
      emit('authorizationStatusDidChange', {});
    },
    async setQueue({ songs: ids, startPosition = 0, startPlaying }) {
      mk.queue = { items: ids.map((id) => songs.find((s) => s.id === id)).filter(Boolean), position: startPosition };
      mk.select(startPosition);
      if (startPlaying) await mk.play();
      return mk.queue;
    },
    select(index) {
      mk.queue.position = index;
      mk.nowPlayingItem = mk.queue.items[index] || null;
      mk.currentPlaybackTime = 0;
      emit('nowPlayingItemDidChange', { item: mk.nowPlayingItem || undefined });
    },
    async play() {
      mk.isPlaying = true;
      mk.playbackState = 2;
      emit('playbackStateDidChange', { state: 2 });
    },
    pause() {
      mk.isPlaying = false;
      mk.playbackState = 3;
      emit('playbackStateDidChange', { state: 3 });
    },
    async skipToNextItem() {
      if (mk.queue.position + 1 < mk.queue.items.length) mk.select(mk.queue.position + 1);
    },
    async skipToPreviousItem() {
      if (mk.queue.position > 0) mk.select(mk.queue.position - 1);
    },
    async seekToTime(seconds) {
      mk.currentPlaybackTime = seconds;
    },
  };

  // The clock runs while "playing", and the queue moves on at the end of a song.
  setInterval(() => {
    if (!mk.isPlaying || !mk.nowPlayingItem) return;
    mk.currentPlaybackTime += 0.25;
    if (mk.currentPlaybackTime * 1000 >= mk.nowPlayingItem.attributes.durationInMillis) mk.skipToNextItem();
  }, 250);

  window.MusicKit = {
    configure: () => mk,
    getInstance: () => mk,
  };
  window.__mockMusicKit = mk;
})();
