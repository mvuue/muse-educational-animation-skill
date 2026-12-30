import { Config } from '@remotion/cli/config';

// Final render settings for Pixel Science clips: PNG frames, H.264, CRF 12.
// The clip is silent. Sound is a separate stage after visual approval.
Config.setVideoImageFormat('png');
Config.setCodec('h264');
Config.setCrf(12);
Config.setOverwriteOutput(true);
