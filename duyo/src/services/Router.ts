import { kind, type Component } from '@duyojs/duyo';

/**
 * RouterService: the app's location, over the History API (what react-router did).
 *
 * `pathname` is the location, with "/" standing for the library. Browser back and forward
 * move it too. Screens follow it with `watch(this, services.router, 'pathname', ...)`.
 * (It is not called `path`: every component already has a `path` of its own.)
 */
export interface RouterService extends Component {
  pathname: string;
  navigate(path: string): void;
}

/** "/" and anything outside the app land on the library, as the old `<Navigate>` did. */
export function normalizePath(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  return path === '/' ? '/library' : path;
}

const initialPath = () => (typeof location === 'undefined' ? '/library' : normalizePath(location.pathname));

kind({
  name: 'jukie.Router',
  published: { pathname: '/library' },

  create() {
    this.inherited(arguments);
    this.setPathname(initialPath());
    // The first location replaces "/" without adding a history entry.
    if (typeof history !== 'undefined' && location.pathname !== this.pathname) {
      history.replaceState(history.state, '', this.pathname);
    }

    const onPop = () => this.setPathname(normalizePath(location.pathname));
    window.addEventListener('popstate', onPop);
    this.onDestroy(() => window.removeEventListener('popstate', onPop));
  },

  navigate(path: string) {
    if (path === this.pathname) return;
    history.pushState({}, '', path);
    this.setPathname(path);
  },
});
