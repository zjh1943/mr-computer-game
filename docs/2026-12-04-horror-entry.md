# Horror tracks and entry confirmation

Added Foredoomed (1606 source notes) and Colored Bunched (1765 source notes), with their source music, sprites and stage imagery. Browser-only entry; no need to run the Windows mod.

Browsing and selecting any track is unrestricted. Pressing the song-picker OK on either track or Friend Like You opens a native modal dialog with the exact user-requested message, OK and Cancel, and a 76% black backdrop. Horror preview/character preparation and playback do not start before confirmation. Cancel/Escape keeps the selected track on the song list; selecting again asks again. Background menu controls are inert while the modal is open. Double-clicking the list cannot auto-confirm. Enter honors the focused button; Cancel receives initial focus.

Validation: 17 unit tests, original duet routing check, and independent source ZIP/audio comparison for both new charts. In-app browser verified visible dialog/backdrop, cancel preserving the original selection, Escape cancellation, re-entry confirmation and successful entry into each song with no console errors. Source icons and all required art/audio files verified.

Follow-up correction: browsing/arrow navigation never opens the warning; only picker OK/Enter requests entry. Single clicks keep selecting normally. Horror preview sprites remain unprepared while browsing. Horror performers are 45% larger, anchored at their feet; desktop groups move inward to protect the image edges. Browser verified selecting Foredoomed then moving down to Colored Bunched without a dialog, then OK opening the warning, and larger stage performers.
