# Mount Hood · Winter Atlas

[Open the atlas](https://spax0530.github.io/named-mt-hood-codex/) · [Summit](https://spax0530.github.io/named-mt-hood-codex/#1) · [Timberline](https://spax0530.github.io/named-mt-hood-codex/#3)

Independent Phase 1 implementation with Three.js, TypeScript and Vite. The 32.768 km square includes the volcano and surrounding valleys. No remote raster requests or API key. About 25 MB at first load. WebGL 2 required.

Drag to orbit, wheel to zoom and right-drag to pan. Use Fly and WASD with Q/E for altitude and Shift for speed. R restores the selected view. Select a camera location from the top menu. Display controls include mesh quality, 3D forest, summit marker and units.

## Build

Use Node 22.12 or newer. Run npm ci, npm run dev and npm run build. Publish main /docs in GitHub Pages. The compiled site includes a second copy of the public data so deployment requires no build service. Git stores identical objects once.

## Coordinates and engine transfer

WGS 84 / UTM zone 10N (EPSG 32610), origin E 602112 N 5021184. Positive X east, positive Z south, Y elevation in meters. No vertical exaggeration. A local projected grid has small scale distortion. North is grid north. Height rasters are unsigned little-endian 16-bit decimeters, row-major north to south, cell-centered. Range is 2048² at 16 m, peak is 1024² at 2 m centered 4096 m north of origin. The inner raster blends to the outer in a 134 m border. Use terrain.height for physical queries and keep simulation independent of visual mesh LOD. Replace baked shadows for dynamic weather or time. Camera bookmarks are in public/data/views.json as name, X, Z, orbit radius, bearing and pitch. Future runs, buildings and lift physics should be separate georeferenced layers.

## Scope

Terrain checkpoint only. Ski area names are provisional camera bookmarks. No current operating status implied. Detailed resort maps, structures and moving lifts remain future phases. Snow, rock and vegetation are visual estimates. The mesh is coarser than the height field and may clip at close range. The mountain ends at the data boundary. The summit label reports the source measurement. Do not use for navigation.

See [DATA_SOURCES.md](DATA_SOURCES.md) for attribution, reproducibility and accuracy.
