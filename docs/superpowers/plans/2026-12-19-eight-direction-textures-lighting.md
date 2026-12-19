# Eight-direction characters and lighting implementation plan

1. Add failing verification for all eight angle sectors and four diagonal sprite directories.
2. Add a deterministic PowerShell image-generation script and generate 80 diagonal PNGs from the existing 20-character source set.
3. Update `character-view.js` and `character-3d.js` to select and animate all eight directions.
4. Download the selected official Poly Haven 1K CC0 material files and document sources.
5. Add failing verification that every new texture is present and used by town geometry.
6. Apply grass, roof, metal, carpet, leather, tile, and plaster materials to matching world objects.
7. Add failing verification for dynamic exposure, light color, player-following shadows, and night practical lights.
8. Implement renderer and sky/town lighting changes.
9. Run focused tests, existing rhythm-world tests, syntax checks, and browser visual QA.
10. Commit only the scoped files and push `main`.
