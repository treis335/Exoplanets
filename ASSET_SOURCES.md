# 3D asset library

All third-party assets must be imported as local files under `public/assets/` and accompanied by an entry in `public/assets/polyhaven/catalog.json`.

## Approved sources

- **Poly Haven** — https://polyhaven.com/models — CC0 models; retain the asset page URL and verify the asset is marked CC0 before importing.
- **ambientCG** — https://ambientcg.com/ — CC0 PBR materials, textures and environment assets.
- **Quaternius** — https://quaternius.com/ — use only packs whose individual license is explicitly compatible with redistribution in this game; retain pack URL and license.
- **Kenney** — https://kenney.nl/assets — use only assets whose page states CC0; retain the asset page URL.

## Import rules

1. Prefer GLB/GLTF with embedded textures. Convert source formats with Blender rather than loading FBX/OBJ in the browser.
2. Never hotlink third-party model URLs from the game client. Store reviewed files locally so deployments are deterministic.
3. Keep source, author, license, source URL, import date and any modifications in `credits.json`.
4. Do not import assets with unclear licensing, scraped previews, watermarked files or assets that require paid credits/subscriptions.
5. Optimize geometry and textures for mobile; use compressed textures and LODs where appropriate.
6. Procedural assets remain as fallback when an external model fails to load.

## Current status

This commit establishes the repository-side policy and automated import workflow. No external model is claimed as imported until its binary file and license metadata are committed together.
