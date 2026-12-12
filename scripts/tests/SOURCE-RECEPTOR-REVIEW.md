# Source receptor transcription review

The importer reads the eight original MP4 files listed in
`assets/sprunki-videos/catalog.json`. It does not synthesize arrow patterns.

Run `python scripts/import-video-dance-charts.py --review tmp/timeline-review/hybrid-chart-review.json`
to create review JSON without modifying production charts or audio. Its note
times are original video timestamps; subtract the production track's existing
`sourceStart` when integrating them. The existing scanline heads/holds remain
unchanged, and `added` identifies the independent receptor-center detections.
`unconfirmedScanline` lists heads without a nearby active center for further
visual review; absence of a center signal alone does not establish a false head.

## NewPhase source regression

The saved original `Xp0wclT7zaA.mp4` was decoded directly at 30 fps. The dad's
down lane has a strong center onset at 7.1667 s missing from the old scanline
chart. Original-video inspection at 7.1–7.8 s independently shows the cyan down
head arriving at 7.2 s, green up at 7.4 s and red right at 7.6 s. The center
signal begins when the moving head overlaps the receptor, slightly before its
full hit glow. The source-derived supplement is therefore accurate to roughly
two video frames, not a claim to original chart precision.

The player down near 10.2667 s and player right near 1.8 s are present and are
protected by the saved-source regression. No existing NewPhase scanline head
lacks nearby receptor activity across the full original video.

## Conservative safeguards and limits

Two active frames and a peak covering at least 80% of the receptor center are
required. One-frame flicker and dim color backgrounds do not add notes.
Simultaneous four-lane center onsets cannot create an unbacked chord because
source transitions can whiten all idle receptors (seen in Blueballed at
18.1 s). Existing scanline-backed chords remain intact.

A continuous receptor glow is one activation. It cannot establish a hold's
musical duration or prove repeated same-lane heads inside that glow. Existing
scanline hold lengths and repeated heads are preserved. Additional detections
in the other videos are review candidates, rather than a declaration that all
eight transcriptions are now exact. No frame interpolation or generated
musical timing is used.
