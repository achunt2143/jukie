import { createContext, useContext, useState } from 'react';

export type LibraryViewMode = 'list' | 'grid';

const STORAGE_KEY = 'jukie.libraryViewMode';

interface SettingsState {
  libraryView: LibraryViewMode;
  setLibraryView: (mode: LibraryViewMode) => void;
}

const SettingsContext = createContext<SettingsState | null>(null);

function readStoredViewMode(): LibraryViewMode {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'grid' ? 'grid' : 'list';
}

export function SettingsStoreProvider({ children }: { children: React.ReactNode }) {
  const [libraryView, setLibraryViewState] = useState<LibraryViewMode>(readStoredViewMode);

  function setLibraryView(mode: LibraryViewMode) {
    setLibraryViewState(mode);
    localStorage.setItem(STORAGE_KEY, mode);
  }

  return (
    <SettingsContext.Provider value={{ libraryView, setLibraryView }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsStoreProvider');
  return ctx;
}
