# Original Sprunkin source pack

Source: https://sprunkin.com/game/fnf-sprunkin/ and https://gamebanana.com/mods/548826
Playable port: https://sprunkin.com/game/sprunkin-playable/
Asset mirror: https://gamaverse.com/fnf-sprunkin-incredibox-sprunki-game/

Credits listed by the source: Rivermusic_ (composer, artist, programmer),
Speedz (composer), punkett (composer, animator), itchyluff (programmer),
Cval (charter), Fabs. Original source sprites and music, not new illustrations.
No explicit license was present in the retrieved manifest or source page.

Rebuild with `python scripts/import-sprunkin-original.py` after placing the
retrieved original files in `tmp/timeline-review/original-sprunkin`.
Only inert JSON/XML/Lua text and source images/audio are read. No downloaded
script is executed. No production game JavaScript is written by this importer.

`metadata.json` contains all 938 original chart heads (including 119 Alt
Animation and two Hey notes), original hold lengths, all chart events, BPM
changes and source Lua step events converted using the original BPM map.
Audio and chart begin at original song time zero. The songs manifest lists
Inst.mp3 only. No additional Voices stem is supplied by that manifest.

Every configured animation keeps its source frame order, count, FPS, loop and
animation offsets. Atlas trim and animation offsets are baked into a shared
per-character registration. Use registration.originCell and
registration.sourceUnitsPerCellPixel for original world placement and scale;
do not normalize each pose's bounds or apply sourceOffsets again. Source
position and flip are metadata rather than invented pose changes.

`layers` additionally retains original-resolution scene PNGs/XML and actual
animated background frame lists (evilBG 12, thecat 38, grain 29), positions,
scales, scroll factors and FPS. The stage renderer uses these original layers.
Player-facing orientation is configured flip_x XOR isPlayer, following the
original engine; the contact sheet applies that rule to the BF rows.

The three background PNGs are documented static snapshots of original Lua
layers at camera (650,550), zoom 0.7. Animated background layers use their
first source frame. They do not claim to reproduce every camera tween,
shader, cloud drift or overlay; original Lua is retained in source/ for those
effects. Main character atlases preserve every configured source frame.
The original GPU shader installed at source step 1568 remains unimplemented;
the stage renderer does not substitute a different shader.
