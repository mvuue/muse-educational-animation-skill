// Explainer Pro format: the long-form, chaptered Pixel Science mode.
//
// Short loop mode remains 270x480 at 4x for 7.6 s. Pro mode uses a finer
// 360x640 hard-pixel buffer at exactly 3x, four-second chapters, a persistent
// HUD and a shared 120 BPM visual/audio beat grid.

import { clamp01, easeInOut, easeOutBack, segment } from './dithering.ts';

export const PRO_SPEC = {
  width: 1080,
  height: 1920,
  bufferWidth: 360,
  bufferHeight: 640,
  scale: 3,
  fps: 30,
  bpm: 120,
  framesPerBeat: 15,
  chapterFrames: 120,
  defaultChapters: 7,
  defaultFrames: 840,
  defaultSeconds: 28,
  targetLufs: -14,
  truePeakDb: -1.5,
} as const;

export type ProEvent = {
  frame: number;
  kind:
    | 'chapter'
    | 'label'
    | 'whoosh'
    | 'impact'
    | 'click'
    | 'ratchet'
    | 'spark'
    | 'assemble'
    | 'finale';
  note: string;
};

/** Beat index and phase for a frame on the 120 BPM grid. */
export function beat(frame: number): { index: number; phase: number; pulse: number } {
  const index = Math.floor(frame / PRO_SPEC.framesPerBeat);
  const phase = (frame % PRO_SPEC.framesPerBeat) / PRO_SPEC.framesPerBeat;
  return { index, phase, pulse: Math.pow(1 - phase, 2) };
}

/** Chapter-local progress helpers. Chapters are four seconds by default. */
export function chapterProgress(frame: number, chapterStart: number): number {
  return segment(frame, chapterStart, chapterStart + PRO_SPEC.chapterFrames);
}

export function popIn(frame: number, start: number, duration = 9): number {
  return easeOutBack(segment(frame, start, start + duration));
}

export function travel(frame: number, start: number, end: number): number {
  return easeInOut(segment(frame, start, end));
}

/** 0 before, 1 during the short event window, easing back to 0. */
export function eventPulse(frame: number, at: number, duration = 10): number {
  const t = segment(frame, at, at + duration);
  return Math.sin(clamp01(t) * Math.PI);
}
