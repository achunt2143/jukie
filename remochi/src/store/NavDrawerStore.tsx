import { createContext, useContext, useState } from 'react';

interface NavDrawerState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const NavDrawerContext = createContext<NavDrawerState | null>(null);

// NavSidebar and LibraryHeader are unrelated siblings deep in different
// parts of the tree (sidebar vs. panel content), so the drawer's open state
// has to live above both of them rather than inside NavSidebar itself.
export function NavDrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <NavDrawerContext.Provider value={{ isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }}>
      {children}
    </NavDrawerContext.Provider>
  );
}

export function useNavDrawer() {
  const ctx = useContext(NavDrawerContext);
  if (!ctx) throw new Error('useNavDrawer must be used within NavDrawerProvider');
  return ctx;
}
