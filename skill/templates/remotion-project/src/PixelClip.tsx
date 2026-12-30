import { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { renderPaperCutFrame, SPEC } from './pixel/frame-renderer.ts';

// Display shell only. Every pixel is drawn in code into a 270x480 buffer by
// the deterministic frame renderer, then shown at exactly 4x with
// image-rendering: pixelated. The canvas never draws shapes itself.
//
// For a new topic, write a new scene renderer in src/scenes/, import it
// here (or add a second composition), and leave the paper-cut example
// untouched.
export const PixelClip: React.FC = () => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const buffer = renderPaperCutFrame(frame);
    const image = new ImageData(
      new Uint8ClampedArray(buffer.data),
      SPEC.width,
      SPEC.height,
    );
    ctx.putImageData(image, 0, 0);
  }, [frame]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#070b1c' }}>
      <canvas
        ref={canvasRef}
        width={SPEC.width}
        height={SPEC.height}
        style={{
          width: SPEC.outputWidth,
          height: SPEC.outputHeight,
          imageRendering: 'pixelated',
        }}
      />
    </AbsoluteFill>
  );
};
