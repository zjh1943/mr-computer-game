# Can Can · 新阶段 — 20261212-can2

Scope: the Xp0wclT7zaA song. The other two Can Can variants retain their existing artwork and are not part of this correction.

Nine mismatched characters now have separate video-reference idle, LEFT, DOWN, UP and RIGHT cells: Oren, Owakcx, Durple, Gray, Simon, Brud, Fun Bot, Tunner and Mr. Fun Computer. All 45 cells are packed by `scripts/import-can-newphase.py`; the track no longer selects their rejected old-mod atlases. Wenda, Jevin and Vineria retain the previously matched creator atlases.

These are **video reconstructions**, not byte-identical original engine atlases. Faces retain observed video pixels where possible. HUD-obscured flat torso, hat, antenna and outline regions were traced from visible source contours and palettes; registered donor patches are documented in `assets/dance-video/original-can/newphase-source/`. Each pose records its source side and frame/time. No AI-generated or old-mod replacement skins are used for these nine actors.

One scale per character preserves crouch and stretch proportions; all poses share a bottom anchor and fit the atlas without clipping. Player-sourced pictures normalize to dad-facing storage and the player renderer mirrors them back. New health portraits come from the replacement idle art.

Seven cast boundaries were corrected to the first source-video frame of the incoming actor. The local original audio remains unchanged and the replacement atlases/icons are included in the offline manifest.

Verification: automated checks cover all 45 pose mappings, source files, common scale, crouch height, cast boundaries, release evidence and existing input/mobile/offline behavior. Browser checks exercised phone four-arrow and desktop eight-arrow layouts, character changes and four-direction input (SCORE 4 / GOOD); no resource-loading errors were logged.

## Source-code correction — 20261212-can4

The original credited Bluey Can Can chart is retained under `original-can/source-chart/`. Its 569 notes replace the 564-note optical transcription. `mustHitSection` and noteData modulo four determine ownership and direction. Exact original intervals retain a 1.2-second video intro offset; source tempo is 195 BPM, briefly 390 BPM in section 23, then 195 BPM in section 24. Automatic animation is sampled on the next 30fps source frame, after that frame's cast events. Judgment times remain the unquantized original chart times.

Psych Engine 0.6.3 `Character.hx`, `Boyfriend.hx`, `Conductor.hx` and `PlayState.hx` were read directly. Singing release follows current step duration × 1.1 × JSON sing_duration, with the engine default of four when no creator configuration is available. Watch mode does not add a longer pose; sustained notes retain a release tail and held human input keeps the pose. Player rendering mirrors the sprite without swapping named LEFT/RIGHT animations, as in the source engine.

Original code: https://github.com/ShadowMario/FNF-PsychEngine/tree/0.6.3/source

Idle sequences retain their own start clock and finish before a later two-beat dance tick replays them; the previous global one-beat modulo truncated creator atlases such as Wenda's 21-frame sequence. Returning to idle starts frame zero, and replay resets the song-time clock. Human holding checks use any direction key on the controlled side, including the left side in local duel mode.

Two wrongly selected RIGHT samples were replaced: Oren uses the unobscured dad RIGHT head at 6.700 seconds, frame201; Owakcx uses the dad RIGHT pose at 12.62 seconds, with a clean source donor registered without mirroring. The replacement source records are saved alongside the PNGs. These remain documented video reconstructions, not undiscovered creator atlases.
