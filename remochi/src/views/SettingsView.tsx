import React, { useState } from 'react';
import { Header, Subheader, Divider, Toggle, Dropdown, Item, ViewSelectButton, useTheme } from 'remochi';
import { MdMenu } from 'react-icons/md';
import { useSettings } from '@/store/SettingsStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useNavDrawer } from '@/store/NavDrawerStore';

const qualityOptions = [
  { label: 'High (256 kbps AAC)', value: 'high' },
  { label: 'Standard (128 kbps AAC)', value: 'standard' },
  { label: 'Low (64 kbps AAC)', value: 'low' },
];

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Subheader content={title} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 32px 16px' }}>
        {children}
      </div>
    </>
  );
}

export default function SettingsView() {
  const { theme, toggleTheme } = useTheme();
  const { libraryView, setLibraryView } = useSettings();
  const [quality, setQuality] = useState('high');
  const [notifications, setNotifications] = useState(true);
  const [crossfade, setCrossfade] = useState(false);
  const isNarrow = useMediaQuery('(max-width: 768px)');
  const { open: openDrawer } = useNavDrawer();

  return (
    <div>
      <Header content="Settings">
        {isNarrow && (
          <button
            onClick={openDrawer}
            aria-label="Open menu"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--mochi-text)' }}
          >
            <MdMenu />
          </button>
        )}
      </Header>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />

      <SettingsSection title="Appearance">
        <Item
          title="Dark mode"
          rightContent={<Toggle checked={theme === 'dark'} onChange={() => toggleTheme()} />}
        />
        <Item
          title="Library view"
          rightContent={
            <ViewSelectButton
              items={[
                { content: 'List', active: libraryView === 'list' },
                { content: 'Grid', active: libraryView === 'grid' },
              ]}
              onSelect={(item) => setLibraryView(item.content === 'Grid' ? 'grid' : 'list')}
            />
          }
        />
      </SettingsSection>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />

      <SettingsSection title="Playback">
        <Item
          title="Streaming quality"
          rightContent={<Dropdown options={qualityOptions} value={quality} onChange={(v) => setQuality(String(v))} />}
        />
        <Item
          title="Crossfade"
          rightContent={<Toggle checked={crossfade} onChange={(e) => setCrossfade(e.target.checked)} />}
        />
      </SettingsSection>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />

      <SettingsSection title="Notifications">
        <Item
          title="Show now-playing notifications"
          rightContent={<Toggle checked={notifications} onChange={(e) => setNotifications(e.target.checked)} />}
        />
      </SettingsSection>
      <Divider style={{ marginTop: 12, marginBottom: 24 }} />

      <SettingsSection title="About">
        <Item title="Version" rightContent="0.1.0" />
        <Item title="Platform" rightContent="Remochi (Web) 0.3.0" />
      </SettingsSection>
    </div>
  );
}
