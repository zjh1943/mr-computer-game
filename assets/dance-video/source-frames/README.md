# Original source frames and idle overlays

The four desktop source stages use the local original M4A soundtrack as their only playback clock. WebP sheets contain every second original 30 fps frame, packed 8 by 8 at 640 by 360 (15 fps). The stage expands each cell back to its 854 by 480 source-coordinate plane before applying its one camera transform. No generated poses or interpolated video frames are added. Mobile and touch-tablet layouts use their native character atlases instead.

`source-frames/manifest.json` records frame indices, source offsets and sheets. Rebuild with `FFMPEG` pointing to FFmpeg and `node scripts/build-dance-source-frames.cjs`; then run `node scripts/configure-dance-source-playback.cjs` and rebuild the offline manifest. Asset filenames include their content hashes to prevent old immutable-cache pictures returning after an update.

`source-idle/manifest.json` records each left/right phase, selected original-frame timestamp, registration and overlay bounds. Park-stage photos use registered original background pixels to remove unrelated foreground HUD where separable. The glitch recording contains camera-edge clipping, companions and occasional HUD occlusions; these remain source evidence, not claims of recovered invisible pixels or clean original alpha. Camera samples are source-image registrations, not another music clock.

The observed subscription banner in the three Can Can recordings appears around 5–9 seconds; its recording UI is covered from 4.5–10 seconds by the live-score panel. Source score text is replaced by the playable score. Images overlapping an actor cannot be claimed to restore pixels absent from the recording.
