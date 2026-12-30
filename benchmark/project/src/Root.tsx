import { Composition } from 'remotion';
import { PixelClip } from './PixelClip.tsx';
import { BENCH } from './pixel/benchmark-scene.ts';

export const RemotionRoot: React.FC = () => (
  <Composition id="PixelClip" component={PixelClip} durationInFrames={BENCH.frames}
    fps={BENCH.fps} width={1080} height={1920} />
);
