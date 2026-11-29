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
