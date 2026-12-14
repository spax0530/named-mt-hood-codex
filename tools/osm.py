from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,json
import osmium
import pyproj
path=Path('raw/oregon.osm.pbf')
import hashlib
url='https://download.geofabrik.de/north-america/us/oregon-latest.osm.pbf'
if not path.exists():
    subprocess.run(['curl','-fsSL','--retry','3',url,'-o',str(path)],check=True)
with path.open('rb') as src:
    if hashlib.file_digest(src,'md5').hexdigest()!='b723a8cfa9a3a477ef1a47a6400166c2':
        print('OSM extract differs from the reference build. Review geometry and IDs before publishing.')
t=pyproj.Transformer.from_crs(4326,32610,always_xy=True)
out=[]
for w in osmium.FileProcessor(str(path)).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('building','highway','amenity','piste:type','landuse','aerialway')):
    if not len(w.nodes) or not w.nodes[0].location.valid():continue
    p=w.nodes[0]
    if not (45.245<p.lat<45.45 and -121.82<p.lon<-121.56):continue
    tags=dict(w.tags)
    if not ('building' in tags or 'highway' in tags or 'piste:type' in tags or 'aerialway' in tags or tags.get('amenity')=='parking' or tags.get('landuse')=='winter_sports'):continue
    poly=[]
    for node in w.nodes:
        if not node.location.valid():continue
        x,y=t.transform(node.lon,node.lat)
        poly.append([round(x-602112,2),round(5021184-y,2)])
    out.append([w.id,tags,poly])
Path('raw/features.json').write_text(json.dumps(out))
print(len(out))
