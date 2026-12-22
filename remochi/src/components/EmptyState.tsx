interface Props {
  image: string;
  message: string;
}

export default function EmptyState({ image, message }: Props) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 16,
      padding: '64px 32px',
      opacity: 0.6,
    }}>
      <img src={image} alt="" width={96} height={96} />
      <div style={{ fontSize: 14 }}>{message}</div>
    </div>
  );
}
