# Mount Hood · Winter Atlas

[Open the atlas](https://spax0530.github.io/named-mt-hood-codex/) · [Summit](https://spax0530.github.io/named-mt-hood-codex/#1) · [Timberline](https://spax0530.github.io/named-mt-hood-codex/#3)

Independent implementation with Three.js, TypeScript and Vite. The 32.768 km square includes the volcano and surrounding valleys. No remote raster requests or API key. About 25 MB for the base plus 3–6 MB per streamed area. WebGL 2 required.

Drag to orbit, wheel to zoom and right-drag to pan. Use Fly and WASD with Q/E for altitude and Shift for speed. R restores the selected view. Select a camera location from the top menu. Display controls include mesh quality, 3D forest, summit marker and units.

## Build

Use Node 22.12 or newer. Run npm ci, npm run dev and npm run build. Publish main /docs in GitHub Pages. The compiled site includes a second copy of the public data so deployment requires no build service. Git stores identical objects once.

## Coordinates and engine transfer

WGS 84 / UTM zone 10N (EPSG 32610), origin E 602112 N 5021184. Positive X east, positive Z south, Y elevation in meters. No vertical exaggeration. A local projected grid has small scale distortion. North is grid north. Height rasters are unsigned little-endian 16-bit decimeters, row-major north to south, cell-centered. Range is 2048² at 16 m, peak is 1024² at 2 m centered 4096 m north of origin. The inner raster blends to the outer in a 134 m border. Use terrain.height for physical queries and keep simulation independent of visual mesh LOD. Replace baked shadows for dynamic weather or time. Camera bookmarks are in public/data/views.json as name, X, Z, orbit radius, bearing, pitch and optional absolute target elevation. Keep lift physics separate and pin authoritative height tiles before simulating. The visual height query currently changes with streaming.

## Scope

[Government Camp](https://spax0530.github.io/named-mt-hood-codex/#8) · [Timberline Lodge](https://spax0530.github.io/named-mt-hood-codex/#9) · [Meadows](https://spax0530.github.io/named-mt-hood-codex/#4)

Select High in display settings and wait for the lidar loading notice to disappear. Low, Medium and High retain up to 1, 3 and 4 nearby patches with near mesh spacing of 16, 8 and 4 meters. Each detail file holds a 4-byte little-endian compressed length, then gzip data (1536² signed 16-bit row differences in decimeters and 768² unsigned canopy heights in thirds of a meter), followed by a 3072² WebP winter surface. The source grid is finer than the rendered mesh. Detail patches blend over 192 m. Only affected mesh tiles rebuild on streaming changes.

Use Buildings and Runs & boundaries to inspect the preliminary resort layers. The 401 buildings have mapped footprints and a mix of measured and inferred shapes. Mapped roads and parking appear in the snow surface. The 305 downhill segments include multiple parts of individual runs. Run labels are culled for visibility. Separate outlines are available for Skibowl, Meadows and Timberline. Coverage, difficulty ratings and individual building models still need verification. Snow and vegetation are estimates. Moving lifts and chair rides remain pending. No current operating status implied. Do not use for navigation.

See [DATA_SOURCES.md](DATA_SOURCES.md) for attribution, reproducibility and accuracy.
