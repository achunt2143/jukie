interface Props {
  title: string;
  subtitle: string;
  artUrl?: string;
  round?: boolean;
  fallbackIcon: React.ReactNode;
}

export default function ListItemThumb({ title, subtitle, artUrl, round, fallbackIcon }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'top', gap: 12 }}>
      <div style={{
        width: 40,
        height: 40,
        borderRadius: round ? '50%' : 4,
        overflow: 'hidden',
        background: 'var(--mochi-surface)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 18,
        color: 'var(--mochi-text-muted)',
      }}>
        {artUrl
          ? <img src={artUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : fallbackIcon}
      </div>
      <div style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {title}
        <span style={{ opacity: 0.5, fontSize: 12, marginLeft: 8 }}>{subtitle}</span>
      </div>
    </div>
  );
}
