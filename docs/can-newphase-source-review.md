# Can Can · 新阶段 — 20261212-can2

Scope: the Xp0wclT7zaA song. The other two Can Can variants retain their existing artwork and are not part of this correction.

Nine mismatched characters now have separate video-reference idle, LEFT, DOWN, UP and RIGHT cells: Oren, Owakcx, Durple, Gray, Simon, Brud, Fun Bot, Tunner and Mr. Fun Computer. All 45 cells are packed by `scripts/import-can-newphase.py`; the track no longer selects their rejected old-mod atlases. Wenda, Jevin and Vineria retain the previously matched creator atlases.

These are **video reconstructions**, not byte-identical original engine atlases. Faces retain observed video pixels where possible. HUD-obscured flat torso, hat, antenna and outline regions were traced from visible source contours and palettes; registered donor patches are documented in `assets/dance-video/original-can/newphase-source/`. Each pose records its source side and frame/time. No AI-generated or old-mod replacement skins are used for these nine actors.

One scale per character preserves crouch and stretch proportions; all poses share a bottom anchor and fit the atlas without clipping. Player-sourced pictures normalize to dad-facing storage and the player renderer mirrors them back. New health portraits come from the replacement idle art.

Seven cast boundaries were corrected to the first source-video frame of the incoming actor. The local original audio remains unchanged and the replacement atlases/icons are included in the offline manifest.

Verification: automated checks cover all 45 pose mappings, source files, common scale, crouch height, cast boundaries, release evidence and existing input/mobile/offline behavior. Browser checks exercised phone four-arrow and desktop eight-arrow layouts, character changes and four-direction input (SCORE 4 / GOOD); no resource-loading errors were logged.
