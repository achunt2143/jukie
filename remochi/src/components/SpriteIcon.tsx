interface Props {
  src: string;
  frame: number;
  frameWidth: number;
  frameHeight: number;
  totalFrames: number;
  // Rendered size — defaults to the sprite's native frame size, but the
  // whole sheet scales proportionally when these differ (e.g. shrinking a
  // 28x36 webOS nav glyph down to the 20x20 sliding-menu icon slot).
  displayWidth?: number;
  displayHeight?: number;
}

export default function SpriteIcon({ src, frame, frameWidth, frameHeight, totalFrames, displayWidth, displayHeight }: Props) {
  const w = displayWidth ?? frameWidth;
  const h = displayHeight ?? frameHeight;
  // Scaled from height specifically: the y-offset below (frame * h) has to
  // land exactly on each scaled frame's own height, or frames bleed into
  // each other. Width along that same scale keeps frames from distorting.
  const scale = h / frameHeight;

  return (
    <span
      style={{
        display: 'inline-block',
        width: w,
        height: h,
        backgroundImage: `url(${src})`,
        backgroundSize: `${frameWidth * scale}px ${frameHeight * totalFrames * scale}px`,
        backgroundPosition: `0 -${frame * h}px`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}
