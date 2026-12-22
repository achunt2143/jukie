import { NubbinDivider } from 'remochi';

interface Props {
  letter: string;
  // Grid layouts need this div to span every column instead of being just
  // another grid cell.
  style?: React.CSSProperties;
}

export default function LetterDivider({ letter, style }: Props) {
  return (
    <div style={{ padding: '16px 32px', ...style }}>
      <h4 style={{ margin: '0px 8px 0px' }}>{letter}</h4>
      <NubbinDivider nubbin='bottom-left-down' style={{ flex: 1 }} />
    </div>
  );
}
