import { Composition } from 'remotion';
import { PixelClip } from './PixelClip.tsx';
import { SPEC } from './pixel/frame-renderer.ts';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PixelClip"
      component={PixelClip}
      durationInFrames={SPEC.frames}
      fps={SPEC.fps}
      width={SPEC.outputWidth}
      height={SPEC.outputHeight}
    />
  );
};
