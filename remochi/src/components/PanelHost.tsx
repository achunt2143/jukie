import { matchPath } from 'react-router-dom';
import { RepanelStack, Repanel, Spinner } from 'remochi';
import { MdArrowBack } from 'react-icons/md';
import { PanelStackProvider, usePanelStack, PanelIndexProvider, type PanelEntry } from '@/store/PanelStack';
import ArtistsView from '@/views/ArtistsView';
import ArtistDetailView from '@/views/ArtistDetailView';
import AlbumsView from '@/views/AlbumsView';
import AlbumDetailView from '@/views/AlbumDetailView';
import GenresView from '@/views/GenresView';
import GenreDetailView from '@/views/GenreDetailView';
import PlaylistsView from '@/views/PlaylistsView';
import PlaylistDetailView from '@/views/PlaylistDetailView';

interface SectionConfig {
  Base: React.ComponentType;
  Detail: React.ComponentType<{ id: string }>;
}

const sections: Record<string, SectionConfig> = {
  artists: { Base: ArtistsView, Detail: ArtistDetailView },
  albums: { Base: AlbumsView, Detail: AlbumDetailView },
  genres: { Base: GenresView, Detail: GenreDetailView },
  playlists: { Base: PlaylistsView, Detail: PlaylistDetailView },
};

// Resolves a URL the panel stack doesn't already know about — a sidebar
// link, browser back/forward, direct URL entry, or first load — into the
// starting panel. Only ever reconstructs the single panel that owns the
// URL (never synthesizes a base list panel underneath it): the sidebar
// links straight to a specific playlist, for instance, and there's no real
// "browsed the list first" lineage to fake for that. Full drill-down
// lineage (e.g. an album reached via an artist page) is only ever tracked
// while pushPanel is doing the navigating, within the current session.
function resolveBase(pathname: string): PanelEntry[] | null {
  const match = matchPath('/library/:section/*', pathname);
  const section = match?.params.section;
  const config = section ? sections[section] : undefined;
  if (!section || !config) return null;

  const rest = match?.params['*'];
  if (rest) {
    return [{ key: pathname, node: <config.Detail id={rest} /> }];
  }
  return [{ key: `/library/${section}`, node: <config.Base /> }];
}

function PanelScroll({ children }: { children: React.ReactNode }) {
  return <div style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}>{children}</div>;
}

function PanelStackView() {
  const { panels, popTo } = usePanelStack();

  if (panels.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
        <Spinner active styleType="dark" size="large" />
      </div>
    );
  }

  const activeIndex = panels.length - 1;

  return (
    <RepanelStack
      activeIndex={activeIndex}
      onActiveIndexChange={(index, changeDetail) => {
        if (changeDetail.reason === 'grabber' && index < activeIndex) popTo(index);
      }}
      // Below 768px (measured against this component's own width, i.e.
      // .jukie-main's width — not the browser window), collapse to one
      // full-screen panel at a time. This is RepanelStack's own default;
      // spelled out explicitly rather than relying on it staying that way.
      narrowFit
      narrowFitWidth={768}
      narrowBehavior="single"
    >
      {panels.map((p, index) => (
        <Repanel key={p.key}>
          <PanelIndexProvider value={index}>
            <PanelScroll>
              {/* Narrow mode hides RepanelStack's own grabber entirely, so
                  without this there'd be no way back on a narrow viewport. */}
              {index > 0 && (
                <div style={{ padding: '12px 16px 0' }}>
                  <button
                    onClick={() => popTo(index - 1)}
                    aria-label="Back"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--mochi-text)', fontSize: 14, padding: 0,
                    }}
                  >
                    <MdArrowBack /> Back
                  </button>
                </div>
              )}
              {p.node}
            </PanelScroll>
          </PanelIndexProvider>
        </Repanel>
      ))}
    </RepanelStack>
  );
}

export default function PanelHost() {
  return (
    <PanelStackProvider resolveBase={resolveBase}>
      <PanelStackView />
    </PanelStackProvider>
  );
}
