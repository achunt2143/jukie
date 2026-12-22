import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthStoreProvider, useAuth } from '@/store/AuthStore';
import { LibraryStoreProvider } from '@/store/LibraryStore';
import { PlayerStoreProvider } from '@/store/PlayerStore';
import { SettingsStoreProvider } from '@/store/SettingsStore';
import { NavDrawerProvider } from '@/store/NavDrawerStore';
import NavSidebar from '@/components/NavSidebar';
import PlayerBar from '@/components/PlayerBar';
import PanelHost from '@/components/PanelHost';
import LoginView from '@/views/LoginView';
import LibraryView from '@/views/LibraryView';
import SongsView from '@/views/SongsView';
import SearchView from '@/views/SearchView';
import NowPlayingView from '@/views/NowPlayingView';
import SettingsView from '@/views/SettingsView';
import { Spinner, ThemeWrapper } from 'remochi';
import './app.css';

function AuthGate() {
  const { isAuthorized, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spinner active styleType="dark" size="large" />
      </div>
    );
  }

  if (!isAuthorized) {
    return <LoginView />;
  }

  return (
    <LibraryStoreProvider>
      <PlayerStoreProvider>
        <NavDrawerProvider>
          <div className="jukie-shell">
            <NavSidebar />
            <main className="jukie-main">
              <Routes>
                <Route path="/" element={<Navigate to="/library" replace />} />
                <Route path="/library" element={<LibraryView />} />
                <Route path="/library/songs" element={<SongsView />} />
                {/* One shared PanelHost instance for every drill-down section, so
                    its panel stack survives navigating between them — needed for
                    cross-section drill-downs (e.g. an album opened from an
                    artist's page) to accumulate a 3rd panel instead of resetting. */}
                <Route path="/library/:section/*" element={<PanelHost />} />
                <Route path="/search" element={<SearchView />} />
                <Route path="/now-playing" element={<NowPlayingView />} />
                <Route path="/settings" element={<SettingsView />} />
              </Routes>
            </main>
            <PlayerBar />
          </div>
        </NavDrawerProvider>
      </PlayerStoreProvider>
    </LibraryStoreProvider>
  );
}

export default function App() {
  return (
    <ThemeWrapper defaultTheme="dark">
      <BrowserRouter>
        <AuthStoreProvider>
          <SettingsStoreProvider>
            <AuthGate />
          </SettingsStoreProvider>
        </AuthStoreProvider>
      </BrowserRouter>
    </ThemeWrapper>
  );
}
