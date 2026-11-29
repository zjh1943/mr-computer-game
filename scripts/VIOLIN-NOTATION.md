# Rebuild the violin notation

This is an original-arrow rhythm study, not a verified transcription of original pitches or key.
Left and right banks are independent. A silent bank has rests; it does not acquire another character part.

Dependencies (isolated, not required by the deployed static page):
- Node: npm install --prefix tmp/notation verovio@6.4.1
- Python: reportlab, fonttools, brotli and svglib (install into tmp/notation-python if not globally available).
- Windows SimHei TrueType font for Chinese PDF labels.

Run in the repository root:
1. node scripts/build-colorful-notation.cjs
2. node scripts/engrave-colorful-score.mjs
3. python scripts/create_colorful_bunch_all_characters_pdf.py
4. node scripts/verify-colorful-bunch-violin-score.js

MusicXML defines note durations, rests, ties, beams and triplets. Verovio/Bravura provides music glyphs and engraving. The PDF embeds the extracted font and preserves vector glyph outlines. The notation guide is explicitly separate from the song; its accidental and key examples are not assertions about the original key.


## Player melody draft (A4 graded edition)

The opponent bank is still the original four-position rhythm study. The player bank now uses isolated `Voices-Player.ogg` pitch estimates, raised one octave for violin (notes still below G3 are raised another octave). This is an **automatic draft**, not a fully aurally verified transcription. Thirteen source attacks have confidence below 0.8 and are marked `?`. No original key is asserted. Short slurs are suggested violin bowings; ties preserve source holds.

Algorithm reference: de Cheveigne and Kawahara, YIN (2002), https://pubmed.ncbi.nlm.nih.gov/12002874/ . The estimator measures three short windows near each chart onset and retains the strongest periodic candidate. Vocal processing, aperiodic voices and octave ambiguity can still produce errors even with high periodicity.

Extra isolated Python dependencies: `pip install --target tmp/audio-python numpy scipy soundfile`.

Rebuild:
1. python scripts/analyze-colorful-player-pitch.py
2. node scripts/build-colorful-easy.cjs
3. python scripts/synthesize-colorful-player.py
4. node scripts/engrave-colorful-easy.mjs
5. python scripts/create_colorful_easy_pdf.py
6. node --test scripts/tests/colorful-easy.test.js

The synthesized preview comes directly from the player score and merges tied fragments. OGG output is written in blocks to avoid libsndfile's Windows stack overflow on long buffers.
