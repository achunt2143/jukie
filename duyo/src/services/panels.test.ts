import { describe, expect, it, vi } from 'vitest';

import { PanelController, panelKey, popTo, pushPanel, reconcile, resolveBase, screenFor, type PanelEntry } from './panels';

const list = (section: PanelEntry['section']): PanelEntry => ({ key: `/library/${section}`, section });
const item = (section: PanelEntry['section'], id: string): PanelEntry => ({ key: panelKey(section, id), section, id });

describe('resolveBase', () => {
  it('rebuilds the single panel that owns a URL, never a list beneath it', () => {
    expect(resolveBase('/library/albums')).toEqual([list('albums')]);
    expect(resolveBase('/library/albums/l.al10')).toEqual([item('albums', 'l.al10')]);
    expect(resolveBase('/library/playlists/p.pl0')).toEqual([item('playlists', 'p.pl0')]);
  });

  it('decodes the id, as the router does', () => {
    expect(resolveBase('/library/artists/a%20b')).toEqual([{ key: '/library/artists/a%20b', section: 'artists', id: 'a b' }]);
  });

  it('knows nothing of other URLs or sections', () => {
    expect(resolveBase('/search')).toBeNull();
    expect(resolveBase('/library')).toBeNull();
    expect(resolveBase('/library/songs')).toBeNull();
    expect(resolveBase('/library/podcasts/1')).toBeNull();
  });
});

describe('the stack', () => {
  it('drops everything after the panel that pushed, so a revealed parent replaces its stale child', () => {
    const stack = [list('artists'), item('artists', '1'), item('albums', '9')];
    expect(pushPanel(stack, 1, item('albums', '2')).map((p) => p.key)).toEqual(['/library/artists', '/library/artists/1', '/library/albums/2']);
    expect(pushPanel(stack, 0, item('artists', '5')).map((p) => p.key)).toEqual(['/library/artists', '/library/artists/5']);
  });

  it('pops back to an index', () => {
    expect(popTo([list('artists'), item('artists', '1')], 0)).toEqual([list('artists')]);
  });

  it('follows a URL it already has by going back to it, and an unknown one by rebuilding or staying', () => {
    const stack = [list('artists'), item('artists', '1'), item('albums', '9')];
    expect(reconcile(stack, '/library/artists/1')).toHaveLength(2);
    expect(reconcile(stack, '/library/genres/genre-0')).toEqual([item('genres', 'genre-0')]);
    expect(reconcile(stack, '/search')).toEqual(stack);
  });
});

describe('screenFor', () => {
  it('names the screen a URL shows', () => {
    expect(screenFor('/library')).toBe('library');
    expect(screenFor('/library/songs')).toBe('songs');
    expect(screenFor('/library/albums/1')).toBe('panels');
    expect(screenFor('/search')).toBe('search');
    expect(screenFor('/now-playing')).toBe('now-playing');
    expect(screenFor('/settings')).toBe('settings');
    expect(screenFor('/nowhere')).toBe('library');
  });
});

describe('PanelController', () => {
  /** A router that tells the controller about every change, as the real one does. */
  function setup(start = '/library/artists') {
    let url = start;
    const render = vi.fn();
    const controller: PanelController = new PanelController({
      render,
      location: () => url,
      navigate: (path) => {
        url = path;
        controller.follow(path);
      },
    });
    controller.follow(url);
    render.mockClear();
    return { controller, render, url: () => url };
  }

  it('draws what a first load asks for', () => {
    const { controller } = setup();
    expect(controller.panels).toEqual([list('artists')]);
  });

  it('pushes a panel and moves the URL, without drawing the echo of its own navigation twice', () => {
    const { controller, render, url } = setup();
    controller.push(0, item('artists', '1'));
    expect(url()).toBe('/library/artists/1');
    expect(controller.panels.map((p) => p.key)).toEqual(['/library/artists', '/library/artists/1']);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('piles up drill-downs across sections', () => {
    const { controller } = setup();
    controller.push(0, item('artists', '1'));
    controller.push(1, item('albums', '9'));
    expect(controller.panels.map((p) => p.key)).toEqual(['/library/artists', '/library/artists/1', '/library/albums/9']);
  });

  it('pops to an earlier panel and moves the URL there', () => {
    const { controller, url } = setup();
    controller.push(0, item('artists', '1'));
    controller.push(1, item('albums', '9'));
    controller.pop(0);
    expect(url()).toBe('/library/artists');
    expect(controller.panels).toEqual([list('artists')]);
  });

  it('follows the browser: back to a known URL trims the stack, forward to a lost one rebuilds just that panel', () => {
    const { controller } = setup();
    controller.push(0, item('artists', '1'));
    controller.push(1, item('albums', '9'));
    controller.follow('/library/artists/1');
    expect(controller.panels).toHaveLength(2);
    controller.follow('/library/albums/9');
    expect(controller.panels).toEqual([item('albums', '9')]);
  });

  it('keeps its panels when the URL belongs to another screen', () => {
    const { controller } = setup();
    controller.push(0, item('artists', '1'));
    controller.follow('/search');
    expect(controller.panels).toHaveLength(2);
  });

  it('does not mistake a later, genuine visit to a URL for its own navigation', () => {
    const { controller, render } = setup('/library/artists/1');
    controller.push(0, item('artists', '1')); // the URL is already there: no navigation, nothing to ignore
    render.mockClear();
    controller.follow('/library/artists/1');
    expect(render).toHaveBeenCalledTimes(1);
  });
});
