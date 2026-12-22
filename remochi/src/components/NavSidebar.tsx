import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { Header, Divider, Item, Collapsable, MochiSlidingMenuItem, MochiSlidingMenu, useTheme } from 'remochi';
import { MdMusicNote, MdGraphicEq, MdSettings } from 'react-icons/md';
import { useLibrary } from '@/store/LibraryStore';
import { usePlayer } from '@/store/PlayerStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useNavDrawer } from '@/store/NavDrawerStore';
import SpriteIcon from '@/components/SpriteIcon';
import navIconDark from '@/assets/img/bg_navigation_item_icon.png';
import navIconLight from '@/assets/img/bg_navigation_item_icon_light.png';
import menuIconSearch from '@/assets/img/menu-icon-search.png';

// webOS sprite frames, top to bottom: Songs, Artists, Albums, Genre
// (unused — dropped from the nav, kept here just so the index is documented),
// Playlist, Playlist (pressed/active).
const NAV_ICON_FRAMES = { songs: 0, artists: 1, albums: 2, genre: 3, playlist: 4, playlistPressed: 5 };
const NAV_ICON_TOTAL_FRAMES = 6;
const NAV_ICON_FRAME_SIZE = { width: 28, height: 36 };

const libraryLinks = [
  { label: 'Songs',   path: '/library/songs',   frame: NAV_ICON_FRAMES.songs },
  { label: 'Artists', path: '/library/artists', frame: NAV_ICON_FRAMES.artists },
  { label: 'Albums',  path: '/library/albums',  frame: NAV_ICON_FRAMES.albums },
];

function NavIcon({ frame, src }: { frame: number; src: string }) {
  return (
    <SpriteIcon
      src={src}
      frame={frame}
      frameWidth={NAV_ICON_FRAME_SIZE.width}
      frameHeight={NAV_ICON_FRAME_SIZE.height}
      totalFrames={NAV_ICON_TOTAL_FRAMES}
      displayWidth={16}
      displayHeight={20}
    />
  );
}

export default function NavSidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { playlists } = useLibrary();
  const { state } = usePlayer();
  const { currentTrack } = state;
  const isNarrow = useMediaQuery('(max-width: 768px)');
  const { isOpen, close } = useNavDrawer();
  const { theme } = useTheme();
  const navIconSrc = theme === 'light' ? navIconLight : navIconDark;

  // Close the drawer whenever the route actually changes (a nav click, or
  // the panel stack navigating on its own) rather than requiring every
  // MochiSlidingMenuItem's onClick to remember to close it.
  useEffect(() => { close(); }, [pathname]);

  const navContent = (
    <>
      {currentTrack ? (
        <Item
          title={currentTrack.title}
          subtitle={currentTrack.artist}
          onClick={() => navigate('/now-playing')}
          icon={
            currentTrack.albumArtUrl
              ? <img src={currentTrack.albumArtUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
              : <MdMusicNote />
          }
        />
      ) : (
        <Header content="Jukie" />
      )}
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />

      <Collapsable title="Library" defaultExpanded>
        {libraryLinks.map(({ label, path, frame }) => (
          <MochiSlidingMenuItem
            key={path}
            icon={<NavIcon frame={frame} src={navIconSrc} />}
            isActive={pathname === path}
            onClick={() => navigate(path)}
          >
            {label}
          </MochiSlidingMenuItem>
        ))}
      </Collapsable>

      {playlists.length > 0 && (
        <Collapsable title="Playlists" defaultExpanded>
          {playlists.map((p) => {
            const isActive = pathname === `/library/playlists/${p.id}`;
            return (
              <MochiSlidingMenuItem
                key={p.id}
                icon={<NavIcon frame={isActive ? NAV_ICON_FRAMES.playlistPressed : NAV_ICON_FRAMES.playlist} src={navIconSrc} />}
                isActive={isActive}
                onClick={() => navigate(`/library/playlists/${p.id}`)}
              >
                {p.name}
              </MochiSlidingMenuItem>
            );
          })}
        </Collapsable>
      )}

      <Collapsable title="Discover" defaultExpanded>
        <MochiSlidingMenuItem
          icon={<img src={menuIconSearch} alt="" width={18} height={18} />}
          isActive={pathname === '/search'}
          onClick={() => navigate('/search')}
        >
          Search
        </MochiSlidingMenuItem>
        <MochiSlidingMenuItem
          icon={<MdGraphicEq />}
          isActive={pathname === '/now-playing'}
          onClick={() => navigate('/now-playing')}
        >
          Now Playing
        </MochiSlidingMenuItem>
        <MochiSlidingMenuItem
          icon={<MdSettings />}
          isActive={pathname === '/settings'}
          onClick={() => navigate('/settings')}
        >
          Settings
        </MochiSlidingMenuItem>
      </Collapsable>
    </>
  );

  if (isNarrow) {
    // Portal straight to document.body: NavSidebar is a direct child of
    // .jukie-shell (a CSS Grid container), so anything rendered here that
    // isn't a single grid-area'd element ends up as an ungridded direct
    // grid child, which previously blew up the main/player row layout.
    // The open trigger lives in LibraryHeader instead (via NavDrawerStore),
    // not here — this only owns rendering the drawer itself.
    return createPortal(
      <MochiSlidingMenu position="left" isOpen={isOpen} onOpenChange={(open) => { if (!open) close(); }}>
        <div style={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {navContent}
        </div>
      </MochiSlidingMenu>,
      document.body,
    );
  }

  return (
    <nav style={{
      gridArea: 'nav',
      borderRight: '1px solid var(--mochi-border)',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: '2px',
    }}>
      {navContent}
    </nav>
  );
}
