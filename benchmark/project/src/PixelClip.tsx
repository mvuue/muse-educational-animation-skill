import { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { BENCH, renderBenchmarkFrame } from './pixel/benchmark-scene.ts';

// Display shell only: 360x640 hard-pixel buffer shown at exactly 3x.
export const PixelClip: React.FC = () => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const buffer = renderBenchmarkFrame(frame);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(buffer.data), BENCH.width, BENCH.height), 0, 0);
  }, [frame]);
  return (
    <AbsoluteFill style={{ backgroundColor: '#070b1c' }}>
      <canvas ref={canvasRef} width={BENCH.width} height={BENCH.height}
        style={{ width: 1080, height: 1920, imageRendering: 'pixelated' }} />
    </AbsoluteFill>
  );
};
