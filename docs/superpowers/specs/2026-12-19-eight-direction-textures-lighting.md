# Eight-direction characters, complete materials, and lighting

## Goal

Keep every Sprunki character as a 2D illustrated figure while making turns read continuously in the 3D world. Replace remaining flat-color environment surfaces with documented CC0 textures and strengthen day/night lighting, shadows, and practical lights.

## Character direction design

- Use eight discrete views at 45-degree intervals: front, front-right, right, back-right, back, back-left, left, front-left.
- Preserve the existing front/back/left/right source art exactly.
- Generate the four diagonal views as separate transparent PNG assets from the matching front/back and side art using perspective compression, edge-aware compositing, and a small directional offset.
- Switch views from the character's heading relative to the camera, with one 45-degree sector per image.
- Talking eyes and mouths remain visible on front and front-diagonal views.

## Material design

Use 1K CC0 textures from Poly Haven for grass, clay roof tiles, metal, carpet, leather, interior tiles, and painted plaster. Keep the existing asphalt, concrete, brick, marble, wood, wall, and denim materials. Record every source URL in `assets/city-materials/README.md`.

## Lighting design

- Use physically reasonable renderer tone mapping and dynamic exposure.
- Change directional-light color and hemisphere colors through sunrise, midday, sunset, and night.
- Keep soft cast shadows and make their frustum follow the player.
- Turn building practical lights brighter at night and softer during daytime.

## Constraints

- Remain buildless and compatible with GitHub Pages.
- Do not replace the supplied character identity art with mismatched web fan art.
- Do not include unrelated dirty-worktree files in the commit.
