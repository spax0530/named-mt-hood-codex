# Source register · December 13, 2026

## Ground

[Oregon Department of Geology and Mineral Industries](https://gis.dogami.oregon.gov/arcgis/rest/services/lidar/DIGITAL_TERRAIN_MODEL_MOSAIC/ImageServer) bare-earth lidar mosaic, nominal 3 ft pixels. [DOGAMI public distribution policy](https://www.oregon.gov/dogami/lidar/Documents/DOGAMI_Lidar_Data_Distribution_Policy_20170411.pdf) provides no-cost raster access. Credit DOGAMI. No separate permissive commercial redistribution license confirmed. Check before commercial game use. Different collection dates and datums have not been reconciled.

16 adjacent 8192 m exports at 4 m spacing, plus a 2048 m summit export at 1 m spacing. All cells valid in those exports. Feet × 0.3048. The summit export peaks at 3427.037 m versus the project reference of 3429 m. No offset applied. The packaged 2 m grid peaks at 3426.9 m. Mesh vertices sample the grid more sparsely at lower qualities.

## Aerial base

[USDA National Agriculture Imagery Program, 2020 Oregon](https://imagery.oregonexplorer.info/arcgis/rest/services/NAIP_2020/NAIP_2020_WM/ImageServer) via Oregon Explorer. Federal NAIP imagery, public domain. RGB export at 8 m per pixel. Used in canopy classification, snow color and rock estimates. No summer photo tiles shown directly. Tree placement is deterministic and approximate. Shading is computed from elevation with a southwest light and terrain cast shadows. Snow depth and glacier extent are not surveyed.

## Visual checks

- [Timberline winter map](https://timberlinelodge.com/site/assets/files/4138/timberline_winter_trail_map.pdf) and [webcams](https://timberlinelodge.com/webcams/), Timberline Lodge. Rights retained by publisher. Night camera frame insufficient for snow comparison.
- [South slopes from Magic Mile](https://rodoaf.remontees-mecaniques.net/usa/timberline/tsd4mag/ok%20%2845%29.JPG), rodo_af, rights reserved. Visual reference only. No reference photos or map art included.

## Reproducing the terrain

From the project root with Python 3.12, NumPy, Pillow, rasterio, SciPy and curl, run python tools/fetch.py then (cd raw && bash ../tools/aerial.sh) then python tools/bake.py. Service mosaics can change over time. Keep the committed outputs for exact comparisons.

Three.js (MIT), Vite (MIT), TypeScript (Apache 2.0). See package-lock.json for pinned dependencies.

## Detail areas and structures

Nine 3072 m squares from the same DOGAMI ground and NAIP imagery services exported at 1 m spacing. See public/data/zones.json for centers. The first six add [DOGAMI canopy heights](https://gis.dogami.oregon.gov/arcgis/rest/services/lidar/CANOPY_HEIGHT_MODEL_MOSAIC/ImageServer) under the same distribution policy. Above-ground returns include trees, structures and noise. Crown heights guide procedural trees. The winter surface uses terrain and canopy shadows with estimated snow and cleared areas. Coverage overlaps. The entire valley grid does not have 1 m detail.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Oregon extract via Geofabrik](https://download.geofabrik.de/north-america/us/oregon.html), downloaded December 13 Pacific time, MD5 b723a8cfa9a3a477ef1a47a6400166c2. OSM-derived database layers available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) in public/data/detail. Gunzip structures.dat and trails.dat for JSON arrays keyed by OSM way ID. See tools/osm.py and tools/structures.py for extraction and transformations. Ways only, first point within 45.245–45.45 N and 121.56–121.82 W. Roads and parking masks have inferred widths and winter appearance. Some buildings and relations are absent.

38 roof surfaces approximated from filtered returns, 330 height-based models, 32 estimates including Meadows South Lodge, and one fitted Timberline Lodge roof. Window patterns, materials, dormers and eave heights remain approximate. The lodge photograph showed steep wings and a polygonal center where raw lidar produced ridges with pits. Replaced those with fitted planes and a lantern. Government Camp has the inn and museum on opposite sides of the street, but lacks their signs, detailed entrances and accurate facades.

## Mountain operations and map checks

The following operators advertise alpine skiing. Season offerings do not establish today's openings. Summit Pass is included with Timberline. This pass covers downhill terrain. Nordic, tubing and summer activities are outside the run overlay.

- [Timberline and Summit Pass season passes](https://timberlinelodge.com/mountain/season-passes/) and winter map above.
- [Meadows season passes](https://www.skihood.com/blog/2026-27-season-passes-on-sale-now) and [2026–27 trail map](https://cms.skihood.com/uploads/Trail_Map_20x17_2026_27_map_APPROVED_fd40289331.jpg). Filtered Honey Suckle marked abandoned in OSM.
- [Skibowl](https://skibowl.com/) and [linked map](https://skibowl.com/wp-content/uploads/2023/04/Trail-Map-WEB-ONLY-22_23-1536x946.jpg). Filename indicates 2022–23, so current accuracy remains uncertain.
- [Cooper Spur](https://cooperspur.com/downhill-riding/), [conditions](https://cooperspur.com/conditions-report/) and [map](https://www.cooperspur.com/wp-content/uploads/2022/12/CooperSpur_TrailMap_SkiArea.jpg). Some dates are older. OSM names are incomplete here. No separate boundary for Cooper Spur or Summit Pass in the selected ways.

These are visual spot checks. Names and difficulty come from OSM, with 281 named segments and 24 unnamed. Maps and photos remain copyright of the respective owners, used only for comparison. Additional photo references include [Timberline Lodge](https://timberlinelodge.com/site/assets/files/1/timberline_lodge_social.webp), [Huckleberry Inn](https://www.huckleberry-inn.com/wp-content/uploads/2015/08/huckleberry-inn-nighttime-slider.jpg) and [Mt. Hood Cultural Center and Museum](https://b1442940.smushcdn.com/2.0/1442940/wp-content/uploads/2019/12/Mt.-Hood-Museum-Fall-e1718122692772-768x516.jpg).

## Reproducing the detailed layers

Install additional Python dependencies osmium, pyproj and shapely 2. Run the following after the regional build. The Geofabrik latest extract changes daily. Retain the original PBF for repeatable results.

```sh
python tools/zones.py
python tools/ground.py
python tools/canopy.py
python tools/osm.py
python tools/detail.py
python tools/structures.py
npm run build
```

## Live review of b85fb0b

Checked the south face, summit, Government Camp, town center, Timberline and Meadows in Chromium. Tested all three detail settings, flight, orbit, feet and trail display. The Magic Mile photo looks up from much lower than the overview. Snow and rock transitions still differ. The town roof silhouettes and repetitive windows need further work. The Meadows base has the parking area downhill from the lodges, but lift infrastructure is absent. The Timberline camera looked down too far to show the skyline. Follow-up changes lower the camera and add approximate dormers, chimney and glazing from the winter reference. Visual comparisons use different viewpoints and are not photogrammetric checks.

## Summit and loading update · December 15, 2026

[Oregon Statewide Imagery Program 2024](https://imagery.oregonexplorer.info/arcgis/rest/services/OSIP_2024/OSIP_2024_SL/ImageServer), Oregon Geospatial Enterprise Office and Surdex. Aerial photography collected June–August 2024, native one-foot orthoimagery. Oregon describes public domain releases in its [OSIP report](https://www.oregon.gov/eis/geo/Documents/eis-geo-osip-longtermfundingstrategy-report-20250630.pdf). The app uses derived textures, with no Google Earth imagery or paid services. The loading preview is a capture of this app.

Run python tools/massif.py after the regional bake. It obtains four 2048 m square DOGAMI and OSIP RGB exports in UTM 10N covering E 600064–604160 and N 5022720–5026816 at 1 m spacing. Summit maximum 3427.037 m. The 4096² winter surface uses aerial color and local contrast, lidar slope, terrain curvature and directional shadows. Snow, ice and exposed rock are inferred. The summer capture cannot verify winter conditions. The older summit pair is used if the new package fails. The valley WebP re-encodes the regional winter image. Native geometry varies by distance and quality.

Rendering reference only, [Cesium globe loading and level of detail](https://cesium.com/downloads/cesiumjs/releases/1.118/Build/Documentation/Globe.html). The implementation remains Three.js.

## Mt. Hood Meadows · December 15, 2026

- [Resort operations report](https://cloudserv.skihood.com/), [official 2026–27 map](https://cms.skihood.com/uploads/Trail_Map_20x17_2026_27_map_APPROVED_fd40289331.jpg), [lodge floor plans](https://cms.skihood.com/uploads/Lodge_Map_Brochure_17x11_v2_1cc63b2083.pdf) and [Mazot](https://www.skihood.com/explore/Restaurants-and-Bars/Mazot). Copyright Mt. Hood Meadows. Visual and factual checks only. The report lists ten chairlifts plus Ballroom Carpet. Blue was removed in 2025 per the inventory. Guest services are in the main lodge complex and rentals are in Sahale. There is no verified standalone ticket office in the selected data.
- [LiftBlog inventory](https://liftblog.com/mt-hood-meadows-or/) and [published table](https://docs.google.com/spreadsheets/d/16OLQW9gJf2r0FmzK2lnm07HEPzgfh83KJCA3FlhQbtw/pubhtml?gid=1721907776&single=true). Peter Landsman / LiftBlog, rights retained. Manually checked against the report and trail map. The per-field source keys in lifts.json refer to this table, the individual photo pages or the OSM way. Manufacturer, installation year, type, tower count, rise, reported length, design speed, capacity and chair inventory are secondary-source facts. Speed in ft/min multiplied by 0.00508. No real-time telemetry. Model labels may identify a terminal or retrofit only.
- [Geofabrik Oregon](https://download.geofabrik.de/north-america/us/oregon/oregon-261215.osm.pbf), MD5 68037986a11164284157639c06ab16e9. © OpenStreetMap contributors, ODbL 1.0 as above. Place this extract at raw/or.pbf and run python tools/meadows.py. OSM-derived data in lifts.json and meadows.json offered under ODbL. This snapshot is two days newer than regional structures.dat. New lift hardware supersedes the prior roof proxies. Some building tags are unidentified, some service buildings may be missing. Surface mask and vector pavement can differ at the edges.
- Oregon OSIP 2024, same terms and agency as above. Inspected 360 m squares sampled at 0.3 m centered at local (2500,530), (2450,380) and (4320,1090) to check base footprints, orientation and parking. [Sahale construction photography](https://www.bremik.com/portfolio/mt-hood-meadows-sahale-lodge/) by Bremik Construction and [IMEG project notes](https://imegcorp.com/project/new-ski-lodge-building-expansion/). Copyright respective publishers. External references only. Wide overhang, timber soffit, projecting glazing and the bridge are modeled. The lower entrances, heights, materials and lettering remain inferred. Other sites primarily use aerial geometry and inferred facades. No interiors or verified maintenance inventory.

### Carrier references and validation

Each row links to the individual LiftBlog gallery used for that installation. All photos are reference-only and remain with their respective owners. Shared procedural components approximate repeated shapes. Line speed on Heather is inferred from projected displacement and published ride minutes. For lines without chair counts, the estimated fleet uses simulated loop time and nominal hourly capacity. Heather uses an unverified 1,200 riders per hour for this calculation only. Carrier spacing, side of ascent, support height, sag, terminal entry curves, wheel assemblies and restraint details need survey or manufacturer verification. Terminal speed for detachable lifts eases to 0.92 m/s. Fixed grips maintain speed throughout.

| Installation | Mapped pylons | Estimated additions | Published count | Carrier count source |
|---|---:|---:|---:|---|
| [Buttercup](https://liftblog.com/buttercup-mt-hood-meadows-or-2/) | 4 | 1 | 5 | Estimated |
| [Cascade Express](https://liftblog.com/cascade-express-mt-hood-meadows-or/) | 20 | 1 | 21 | Estimated |
| [Daisy](https://liftblog.com/daisy-mt-hood-meadows-or/) | 11 | 4 | 15 | Estimated |
| [Easy Rider](https://liftblog.com/easy-rider-mt-hood-meadows-or/) | 10 | 1 | 11 | Estimated |
| [Heather Canyon](https://liftblog.com/heather-canyon-mt-hood-meadows-or/) | 13 | 4 | 17 | Estimated |
| [Hood River Express](https://liftblog.com/hood-river-express-mt-hood-meadows/) | 21 | 0 | 21 | 102 |
| [Mt. Hood Express](https://liftblog.com/mt-hood-express-mt-hood-meadows-or-2/) | 14 | 5 | 19 | 96 |
| [Shooting Star Express](https://liftblog.com/shooting-star-express-mt-hood-meadows-or/) | 13 | 2 | 15 | Estimated |
| [Stadium Express](https://liftblog.com/stadium-express-mt-hood-meadows-or/) | 10 | 2 | 12 | 52 |
| [Vista Express](https://liftblog.com/vista-express-mt-hood-meadows-or/) | 18 | 1 | 19 | 113 |

134 mapped intermediate nodes were tagged as pylons. The renderer splits the longest remaining spans to reach the published total of 155. These 21 additions are excluded from raw path arrays. Some tagged points may predate rebuilds, particularly Mt. Hood Express. The lower and upper Cascade enclosures, Easy Rider A-frame, Buttercup loading belt and the six-pack's storage rail reflect gallery observations. Positions and equipment are unsuitable for navigation or technical use.

### Visual review

Compared the live six-pack with the lower station and storage-rail photographs and the lodge view with Bremik's entrance photographs. The arch and carrier layout are visible, while the railing complexity, terminal supports, wind screens and loading pad still differ. Adjusted the solid lower parking facade, clock, full-height entrance glass and elevated bridge at Sahale. The clock position, signage and bay spacing are visual estimates. Parking is shown clear of vehicles. Use the Equipment photos link on each card for comparison.

## Meadows run explorer

* [Meadows 2026–27 official winter map](https://cms.skihood.com/uploads/Trail_Map_20x17_2026_27_map_APPROVED_fd40289331.jpg) via the [trail maps page](https://www.skihood.com/explore/trail-maps). Copyright belongs to the respective owners. Used for visual cross-checks only. The published map artwork is not bundled. The illustration cannot establish surveyed coordinates or widths.
* OSM way IDs from the December 13 extract in detail/trails.dat, with a second comparison against the December 15 Oregon extract used for lifts. Ballroom Carpet location from OSM way 132505248. The conveyor is a search location only. Data © OpenStreetMap contributors under ODbL 1.0. Derived database in public/data/runs.json, joined to trails.dat through the ways field. No live operating information.
* 127 named runs and areas after grouping segments, including four area-only entries. Heather and the adjoining “Heater Canyon” way are grouped as an uncertain match. North Canyon has blue and green segments. Jack’s Woods and Clark Canyon use expert symbols per the winter map. Superpipe uses park styling. See tools/runs.py for aliases, unresolved matches and 14 additional map names without verified paths. Some older community names may not be current resort designations. No claim of complete coverage. Line thickness aids selection and does not measure trail width. Unnamed traces are context only.
* Terrain estimates use the same DOGAMI-derived grids documented above. Bilinear elevation samples at intervals up to 5 horizontal meters along mapped centerlines, including regional fallback where finer coverage ends. Length sums 3D distances. Vertical is endpoint difference. Average pitch uses net drop and horizontal path length. Maximum pitch uses a moving 50 horizontal meter window. Aspect averages downhill gradients from 12 m east-west and north-south spans in grid coordinates. Profiles display 55 evenly spaced samples. Discovery Ridge uses the longest disconnected section. Closed polygons never supply descent profiles. Nearest lift compares planar distance to upper terminals only. No routing, grooming, avalanche or operational assessment.

## Phase 2 · Terrain scenarios

* Derived from the same OSM trail centerlines and chair terminals and the DOGAMI ground and canopy rasters described above. No new aerial photography or live feeds. OSM-derived data © OpenStreetMap contributors under ODbL 1.0. See tools/segments.py and public/data/detail/segments.dat. Checked the overview against the 2026–27 trail map referenced above. The 123 runs with lines contribute 128 ways and 3,833 sections, each 18.37–20 m long. Four area-only entries have no line model.
* [NOAA General Solar Position Calculations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF) supplies the equation of time and declination approximation. Public US government formula reference, no copied software. One resort reference point at 45.340° N, 121.665° W, Pacific daylight offset from Intl and approximately 0.95° grid convergence. Solar altitudes are geometric. Direct-beam hours exclude diffuse radiation. Cloud loss is a manual uniform attenuation. No weather, grooming, snow-quality or operating status predictions.
* Sightlines use a local 4 m resampling grid to 2.4 km, then 16 m regional data out to 12 km. Sample distances step by 8, 20, 60 and 125 m over successive bands. The separate regional shadow overlay samples 16 m ground data across a 6.144 km square. Base imagery retains static winter shading. The finer trail results take precedence.
* Wind is a custom heuristic based on 1 km upwind horizons and a tall-return fraction, not a calibrated flow model. Parameters and coverage are shown on the Methodology page. 1,686 samples fall inside the usable Meadows canopy tile, 2,147 lack canopy coverage. The latter use terrain alone. Gray indicates missing data. Terrain comparisons do not measure gusts, skier safety, snow deposition or avalanche danger. Lift distance is horizontal distance to a base terminal, with no access inference.
