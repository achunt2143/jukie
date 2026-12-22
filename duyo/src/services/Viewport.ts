import { kind, type Component } from '@duyojs/duyo';

/** The width below which the sidebar becomes a drawer and panels show one at a time. */
export const NARROW_QUERY = '(max-width: 768px)';

/**
 * ViewportService: whether the window is narrow (what useMediaQuery was used for).
 * The breakpoint matches RepanelStack's own `narrowFitWidth`.
 */
export interface ViewportService extends Component {
  narrow: boolean;
}

kind({
  name: 'jukie.Viewport',
  published: { narrow: false },

  create() {
    this.inherited(arguments);
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(NARROW_QUERY);
    const sync = () => this.setNarrow(query.matches);
    sync();
    query.addEventListener('change', sync);
    this.onDestroy(() => query.removeEventListener('change', sync));
  },
});
