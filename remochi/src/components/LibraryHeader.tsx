import { useState } from 'react';
import { Header, Input } from 'remochi';
import { MdSearch, MdMenu } from 'react-icons/md';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useNavDrawer } from '@/store/NavDrawerStore';
import btnSearchClose from '@/assets/img/btn_search_close.png';

interface Props {
  title: string;
  count: number;
  onQueryChange: (query: string) => void;
  placeholder?: string;
}

export default function LibraryHeader({ title, count, onQueryChange, placeholder }: Props) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const isNarrow = useMediaQuery('(max-width: 768px)');
  const { open: openDrawer } = useNavDrawer();

  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
    onQueryChange('');
  }

  // Only base/list panels use LibraryHeader (detail panels use DetailHero),
  // so this is exactly where the drawer trigger belongs — never on a
  // sub-panel, which only has its own Back control.
  const menuButton = isNarrow && (
    <button
      onClick={openDrawer}
      aria-label="Open menu"
      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--mochi-text)', flexShrink: 0 }}
    >
      <MdMenu />
    </button>
  );

  if (searchOpen) {
    return (
      <div style={{ height: 64, padding: isNarrow ? '0 16px' : '0 32px', display: 'flex', alignItems: 'center', gap: 12 }}>
        {menuButton}
        <Input
          autoFocus
          type="search"
          placeholder={placeholder ?? `Search ${title.toLowerCase()}…`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            onQueryChange(e.target.value);
          }}
          onKeyDown={(e) => { if (e.key === 'Escape') closeSearch(); }}
          style={{ flex: 1 }}
        />
        <button
          onClick={closeSearch}
          aria-label="Close search"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          <img src={btnSearchClose} alt="" width={14} height={14} />
        </button>
      </div>
    );
  }

  return (
    <Header content={`${title} (${count})`}>
      {menuButton}
      <button
        onClick={() => setSearchOpen(true)}
        aria-label="Search"
        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--mochi-text)' }}
      >
        <MdSearch />
      </button>
    </Header>
  );
}
