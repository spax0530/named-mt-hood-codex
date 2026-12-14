# Source register · December 13, 2026

## Ground

[Oregon Department of Geology and Mineral Industries](https://gis.dogami.oregon.gov/arcgis/rest/services/lidar/DIGITAL_TERRAIN_MODEL_MOSAIC/ImageServer) bare-earth lidar mosaic, nominal 3 ft pixels. [DOGAMI public distribution policy](https://www.oregon.gov/dogami/lidar/Documents/DOGAMI_Lidar_Data_Distribution_Policy_20170411.pdf) provides no-cost raster access. Credit DOGAMI. No separate permissive commercial redistribution license confirmed. Check before commercial game use. Different collection dates and datums have not been reconciled.

16 adjacent 8192 m exports at 4 m spacing, plus a 2048 m summit export at 1 m spacing. All cells valid in those exports. Feet × 0.3048. The summit export peaks at 3427.037 m versus the project reference of 3429 m. No offset applied. The packaged 2 m grid peaks at 3426.9 m. Mesh vertices sample the grid more sparsely at lower qualities.

## Aerial base

[USDA National Agriculture Imagery Program, 2020 Oregon](https://imagery.oregonexplorer.info/arcgis/rest/services/NAIP_2020/NAIP_2020_WM/ImageServer) via Oregon Explorer. Federal NAIP imagery, public domain. RGB export at 8 m per pixel. Used in canopy classification, snow color and rock estimates. No summer photo tiles shown directly. Tree placement is deterministic and approximate. Shading is computed from elevation with a southwest light and terrain cast shadows. Snow depth and glacier extent are not surveyed.

## Visual checks

- [Timberline winter map](https://timberlinelodge.com/site/assets/files/4138/timberline_winter_trail_map.pdf) and [webcams](https://timberlinelodge.com/webcams/), Timberline Lodge. Rights retained by publisher. Night camera frame insufficient for snow comparison.
- [South slopes from Magic Mile](https://rodoaf.remontees-mecaniques.net/usa/timberline/tsd4mag/ok%20%2845%29.JPG), rodo_af, rights reserved. Visual reference only. No reference photos or map art included.
- Resort bookmarks are approximate viewing targets selected on the aerial base. No imported trail, building or lift data. No source files, models, processed rasters or code from the other implementation.

## Reproducing the terrain

From the project root with Python 3.12, NumPy, Pillow, rasterio, SciPy and curl, run python tools/fetch.py then (cd raw && bash ../tools/aerial.sh) then python tools/bake.py. Service mosaics can change over time. Keep the committed outputs for exact comparisons.

Three.js (MIT), Vite (MIT), TypeScript (Apache 2.0). See package-lock.json for pinned dependencies.
