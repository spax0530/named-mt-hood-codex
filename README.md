# Mount Hood · Winter Atlas

[Open the atlas](https://spax0530.github.io/named-mt-hood-codex/) · [Summit](https://spax0530.github.io/named-mt-hood-codex/#1) · [Timberline](https://spax0530.github.io/named-mt-hood-codex/#3)

Independent implementation with Three.js, TypeScript and Vite. The 32.768 km square includes the volcano and surrounding valleys. No remote raster requests or API key. About 15 MiB for the base plus 3–6 MiB per streamed area. High is the default. WebGL 2 required.

## Camera

The camera looks at the rendered terrain. Orbit uses drag to rotate and right-drag to pan. Fly makes a single drag pan. Scroll or pinch toward the cursor. The reset arrow restores the bookmark. Hide the guide with × and bring it back with ? → Show key guide.

| Keys | Action |
| --- | --- |
| WASD or arrows | Pan on the horizontal plane at 0.8 × focus distance per second, following the terrain |
| Shift | Triple pan speed |
| Z or + / X or − | Halve / double the distance per second along the viewing ray |
| Q / E | Orbit left / right at 90° per second |
| R / F | Tilt up / down at 45° per second |
| N | Face grid north |

Combine keys to steer. Movement eases over a fraction of a second. Tab changes clear input immediately. Zoom is bounded to 2–60,000 m with a 3 m ground clearance taking priority. The closest flat-ground view is 3 m straight down. Looking uphill allows a view up to 14° above horizontal. The target stays inside the 32.768 km terrain square. Beyond that square the camera uses edge height for clearance. There is no building collision. Mesh changes during streaming can slightly shift focus elevation.

Run `node tests/camera.mjs` on Node 24 for deterministic camera checks.

## Build

Use Node 22.12 or newer. Run npm ci, npm run dev and npm run build. Publish main /docs in GitHub Pages. The compiled site includes a second copy of the public data so deployment requires no build service. Git stores identical objects once.

## Coordinates and engine transfer

WGS 84 / UTM zone 10N (EPSG 32610), origin E 602112 N 5021184. Positive X east, positive Z south, Y elevation in meters. No vertical exaggeration. A local projected grid has small scale distortion. North is grid north. Height rasters are unsigned little-endian 16-bit decimeters, row-major north to south, cell-centered. Range is 2048² at 16 m, peak is 1024² at 2 m centered 4096 m north of origin. The inner raster blends to the outer in a 134 m border. Use terrain.height for physical queries and keep simulation independent of visual mesh LOD. Replace baked shadows for dynamic weather or time. Camera bookmarks are in public/data/views.json as name, X, Z, orbit radius, bearing, pitch and optional absolute target elevation. Keep lift physics separate and pin authoritative height tiles before simulating. The visual height query currently changes with streaming.

## Scope

[Government Camp](https://spax0530.github.io/named-mt-hood-codex/#8) · [Timberline Lodge](https://spax0530.github.io/named-mt-hood-codex/#9) · [Meadows](https://spax0530.github.io/named-mt-hood-codex/#4)

The opening view includes the high resolution summit without zooming. Lower quality in display settings to reduce GPU load. Low, Medium and High retain up to 1, 3 and 4 nearby patches with near mesh spacing of 16, 8 and 4 meters. Each detail file holds a 4-byte little-endian compressed length, then gzip data (1536² signed 16-bit row differences in decimeters and 768² unsigned canopy heights in thirds of a meter), followed by a 3072² WebP winter surface. The source grid is finer than the rendered mesh. Detail patches blend over 192 m. Only affected mesh tiles rebuild on streaming changes.

Use Buildings and Runs & boundaries to inspect the preliminary resort layers. The regional building layer combines measured and inferred shapes. Meadows uses its own footprint layer. Mapped roads and parking appear in the snow surface. The 305 downhill segments include multiple parts of individual runs. Run labels are culled for visibility. Separate outlines are available for Skibowl, Meadows and Timberline. Coverage, difficulty ratings and individual building models still need verification. Snow and vegetation are estimates. Moving chairlifts and rides are available at Meadows only. No current operating status implied. Do not use for navigation.

See [DATA_SOURCES.md](DATA_SOURCES.md) for attribution, reproducibility and accuracy.

## Opening scene

The default camera looks northwest across the south face. A small screenshot from the same 3D scene covers the loading period. When WebGL renders, the screenshot is removed. The base scene loads valleys.dat and summit24.dat concurrently. The .bin and .jpg pairs remain as fallbacks. Both new files use the detail encoding with a 2048² unsigned height grid reconstructed by cumulative row addition modulo 65536, no canopy bytes, then WebP. The main summit tile spans 4096 m centered at local (0, −3584), with a 2 m elevation grid and a 1 m winter surface. Detail selection measures distance to the line from the eye to the target, including the intervening slopes. Tree, building and run downloads can fail independently.

To check startup without touching the camera, run python tools/review.py http://localhost:5173/ against the dev server. Install Python Playwright and Chromium first. Use --failure to simulate missing assets or --preview to refresh public/preview.jpg before the final build.

## Mt. Hood Meadows

[Mt. Hood Express](https://spax0530.github.io/named-mt-hood-codex/#lift-6) · [Sahale](https://spax0530.github.io/named-mt-hood-codex/#13) · [Main plaza](https://spax0530.github.io/named-mt-hood-codex/#14) · [Hood River base](https://spax0530.github.io/named-mt-hood-codex/#12)

Select Meadows lifts or click a chair, cable, station or tower. Choose Ride uphill to follow a chair, then Leave chair or Escape to return. The speed menu changes all ten chairlifts together. They run as a simulation regardless of weather or actual operating schedule. The beginner conveyor is outside this chairlift pass.

The ten lines in public/data/lifts.json have source keys, raw projected OSM nodes and LiftBlog specifications. Unknowns are null. The 23 site outlines, four parking polygons and 49 access road segments in public/data/meadows.json are a selected map extract. Ski patrol, the clinic, Mazot, Nordic Center, Hood River Meadows, Sahale, South Lodge and North Lodge have mapped footprints. Some smaller structures have no confirmed use. Individual dimensions, finishes, window patterns, chair frames and terminal mechanics remain visual approximations.

The time-based path in src/ropeway.ts is independent of frame rate. src/equipment.ts builds towers, stations and carrier geometries. src/lifts.ts instances the chairs, handles picking and manages the ride camera. src/meadows.ts constructs the site. src/composite.ts reuses scene color and depth during stationary viewing. A future physics implementation should pin surveyed tower coordinates, rope heights and cabin spacing before enabling player interaction.

Run node tests/meadows.mjs to check loop closure, tower totals, motion rates and sampled clearance against the packaged height data. Visual checks do not establish engineering accuracy.

## Meadows skier map · Phase 1

Open [Meadows](https://spax0530.github.io/named-mt-hood-codex/#meadows) or [Shooting Star Ridge](https://spax0530.github.io/named-mt-hood-codex/#run-shooting-star-ridge). Select a label or a colored line, or use Explore Meadows. Stars and recent searches stay in this browser. The difficulty selector filters mapped trail segments. Select All to reset. Display settings switch units and layers. The ten chair rides are simulations.

Run `python tools/runs.py` with NumPy from the project root, then `node tests/runs.mjs`, `node tests/camera.mjs`, `node tests/meadows.mjs` and `npm run build`. The catalog references existing OSM way IDs. Neither proximity to a lift nor a drawn trail establishes permitted access. Follow current signs and patrol instructions.

### Phase 2 plan

Add a public Methodology page alongside the terrain analysis tools. Include a diagram from source data to segments to estimates, an interactive slope and elevation chart, a sun and shadow timeline, a wind exposure diagram, limitations and validation results. Distinguish measurements from models and show gaps. No weather scores are published in Phase 1.

## Phase 2 · Meadows terrain

Open [Layers](https://spax0530.github.io/named-mt-hood-codex/#analysis) and select a mapped trail. Choose direct sun, first light, daily sun, wind, elevation, slope, aspect, canopy, ridge relief or lift distance. Adjust opacity or switch between the overhead and oblique cameras. Tap the terrain heading to collapse the controls. The map’s **How it works** link opens [Methodology](https://spax0530.github.io/named-mt-hood-codex/methodology.html) with the run and scenario inputs.

Rebuild the terrain table with Python, NumPy and SciPy using `python tools/segments.py` from the root. This also refreshes the Phase 1 run catalog. Run `node tests/physics.mjs` on Node 24, the Phase 1 checks, then `npm run build`. The map loads analysis data on demand. Both pages use the same solar and wind functions in src/physics.ts. No weather service, account or API key is required.

For a game port, gunzip public/data/detail/segments.dat to JSON. The index maps OSM way ID to first row, count and horizontal step in meters, ordered along the original way. Coordinates use the existing UTM origin, with positive z south. Curvature is a discrete Laplacian in inverse meters. The nearest lift base index refers to the order of lines in lifts.json. Read the two 72-bin arrays in half degrees from true north clockwise. Canopy null means unavailable. Regenerate if ways or lift ordering change.
