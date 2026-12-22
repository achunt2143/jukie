import { Header, Subheader } from 'remochi';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface Props {
  title: string;
  subtitle: string;
  artUrl?: string;
  fallbackIcon: React.ReactNode;
}

export default function DetailHero({ title, subtitle, artUrl, fallbackIcon }: Props) {
  const isNarrow = useMediaQuery('(max-width: 768px)');

  if (isNarrow) {
    // Side-by-side leaves almost no width for the title on a phone screen,
    // so it just truncates hard — stack the art above the text instead.
    // Full width here, so Header/Subheader's own padding (16px on narrow
    // viewports, via the app.css override) just works as-is.
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '24px 0 16px' }}>
        <div style={{
          width: 120,
          height: 120,
          borderRadius: '50% 4% 50% 50%',
          overflow: 'hidden',
          background: 'var(--mochi-surface)',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 40,
          color: 'var(--mochi-text-muted)',
          marginBottom: 8,
        }}>
          {artUrl
            ? <img src={artUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : fallbackIcon}
        </div>
        <Header content={title} />
        <Subheader content={subtitle} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'top', gap: 16, padding: '24px 32px 16px' }}>
      <div style={{
        width: 140,
        height: 140,
        // teardrop: round on three corners, one corner pulled in — the
        // classic Mochi/webOS avatar shape, not a plain circle or squircle
        borderRadius: '50% 4% 50% 50%',
        overflow: 'hidden',
        background: 'var(--mochi-surface)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 48,
        color: 'var(--mochi-text-muted)',
      }}>
        {artUrl
          ? <img src={artUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : fallbackIcon}
      </div>
      {/* Header/Subheader carry a fixed 32px horizontal padding with no prop
          to override it — pulling the column left by that same amount keeps
          the text close to the art instead of a large gap opening up. */}
      <div style={{ minWidth: 0, marginLeft: -32 }}>
        <Header content={title} />
        <Subheader content={subtitle} />
      </div>
    </div>
  );
}
