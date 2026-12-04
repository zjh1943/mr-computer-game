# Horror tracks and entry confirmation

Added Foredoomed (1606 source notes) and Colored Bunched (1765 source notes), with their source music, sprites and stage imagery. Browser-only entry; no need to run the Windows mod.

Selecting either track, or entering Friend Like You, opens a native modal dialog with the exact user-requested message, OK and Cancel, and a 76% black backdrop. Horror preview/character preparation and playback do not start before confirmation. Cancel/Escape keeps the previous selection; selecting again asks again. Background menu controls are inert while the modal is open. Double-clicking the list cannot auto-confirm. Enter honors the focused button; Cancel receives initial focus.

Validation: 17 unit tests, original duet routing check, and independent source ZIP/audio comparison for both new charts. In-app browser verified visible dialog/backdrop, cancel preserving the original selection, Escape cancellation, re-entry confirmation and successful entry into each song with no console errors. Source icons and all required art/audio files verified.
