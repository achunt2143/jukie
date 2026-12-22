import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export interface PanelEntry {
  key: string;
  node: React.ReactNode;
}

interface PanelStackState {
  panels: PanelEntry[];
  // fromIndex: the panel that triggered this push. Anything after it gets
  // discarded first — RepanelStack lets you interact with a revealed-but-not-
  // active parent panel directly, so a push doesn't necessarily come from the
  // current last panel; without this, clicking into a revealed parent just
  // kept appending instead of replacing its stale child.
  pushPanel: (fromIndex: number, key: string, node: React.ReactNode) => void;
  popTo: (index: number) => void;
}

const PanelStackContext = createContext<PanelStackState | null>(null);

// Lets panel content know its own position in the stack, so it can push
// "after me" rather than blindly onto the end.
const PanelIndexContext = createContext(0);
export function usePanelIndex() {
  return useContext(PanelIndexContext);
}
export const PanelIndexProvider = PanelIndexContext.Provider;

interface ProviderProps {
  children: React.ReactNode;
  // Resolves a pathname the stack doesn't already know about (sidebar link,
  // browser back/forward, direct URL entry, initial load) into the panel(s)
  // it should show. Returning null leaves the current stack untouched.
  resolveBase: (pathname: string) => PanelEntry[] | null;
}

export function PanelStackProvider({ children, resolveBase }: ProviderProps) {
  const [panels, setPanels] = useState<PanelEntry[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  // Path our own pushPanel/popTo just navigated to, so the reconciliation
  // effect below doesn't re-process a change we already applied ourselves.
  const selfInitiated = useRef<string | null>(null);

  function pushPanel(fromIndex: number, key: string, node: React.ReactNode) {
    setPanels((prev) => [...prev.slice(0, fromIndex + 1), { key, node }]);
    selfInitiated.current = key;
    navigate(key);
  }

  function popTo(index: number) {
    setPanels((prev) => {
      const next = prev.slice(0, index + 1);
      const target = next[next.length - 1];
      if (target) {
        selfInitiated.current = target.key;
        navigate(target.key);
      }
      return next;
    });
  }

  // Reconcile with navigation we didn't drive ourselves: sidebar links,
  // browser back/forward, typing a URL directly, first load.
  useEffect(() => {
    if (selfInitiated.current === location.pathname) {
      selfInitiated.current = null;
      return;
    }
    setPanels((prev) => {
      const existingIndex = prev.findIndex((p) => p.key === location.pathname);
      if (existingIndex >= 0) return prev.slice(0, existingIndex + 1);
      return resolveBase(location.pathname) ?? prev;
    });
  }, [location.pathname, resolveBase]);

  return (
    <PanelStackContext.Provider value={{ panels, pushPanel, popTo }}>
      {children}
    </PanelStackContext.Provider>
  );
}

export function usePanelStack() {
  const ctx = useContext(PanelStackContext);
  if (!ctx) throw new Error('usePanelStack must be used within PanelStackProvider');
  return ctx;
}
