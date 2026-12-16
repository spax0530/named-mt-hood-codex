import osmium,pyproj,json
from pathlib import Path
crs=pyproj.Transformer.from_crs(4326,32610,always_xy=True)
def coords(a):
 x,y=crs.transform(a.lon,a.lat)
 return [round(x-602112,2),round(5021184-y,2)]
features=[]
for w in osmium.FileProcessor('raw/or.pbf').with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('building','highway','amenity','aerialway')):
 if len(w.nodes)<2 or not w.nodes[0].location.valid():continue
 a=w.nodes[0]
 if not(45.30<a.lat<45.38 and -121.72<a.lon<-121.59):continue
 p=[coords(n) for n in w.nodes if n.location.valid()]
 if 0<p[0][0]<4950 and -3100<p[0][1]<2500:features.append([w.id,dict(w.tags),p,[n.ref for n in w.nodes]])
Path('raw/m.json').write_text(json.dumps(features))
for i,t,p,ns in features:
 if 'aerialway' in t:print(i,t.get('name'),t['aerialway'],len(p),p[0],p[-1])
import csv,math
sources='https://docs.google.com/spreadsheets/d/16OLQW9gJf2r0FmzK2lnm07HEPzgfh83KJCA3FlhQbtw/pub?gid=1721907776&single=true&output=csv'
if not Path('raw/lifts.csv').exists():
 import subprocess
 subprocess.run(['curl','-fsSL',sources,'-o','raw/lifts.csv'],check=True)
assets=Path('public/data')
lifts=[]
for row in csv.DictReader(open('raw/lifts.csv')):
 if row['Status']!='Operating':continue
 name=row['Lift Name']
 i,t,p,ns=next(x for x in features if x[1].get('name')=={'Mt. Hood Express':'Mount Hood Express','Heather Canyon':'Heather'}.get(name,name))
 seats=int(t['aerialway:occupancy'])
 slug=name.lower().replace('.','').replace(' ','-')
 url='https://liftblog.com/'+slug+'-mt-hood-meadows'+('' if slug=='hood-river-express' else '-or')+('-2' if slug in ('mt-hood-express','buttercup') else '')+'/'
 model={'Buttercup':'Monarch','Stadium Express':'LPA','Vista Express':'Omega return','Easy Rider':'Bail chairs (2007)'}.get(name)
 d=dict(name=name,manufacturer=row['Manufacturer'],model=model,year=int(row['Years of Operation'][:4]),capacity=seats,type='detachable' if row['Type'].startswith('High') else 'fixed',lengthFt=int(row['Length'] or 0) or None,riseFt=int(row['Vertical Rise']),towers=int(row['Towers']),lineSpeedMps=round(int(row['Line Speed'] or 0)*.00508,4) or None,ridersPerHour=int(row['Capacity'] or 0) or None,chairCount=int(row['Chairs'] or 0) or None,drive=row['Drive'] or None,rideMinutes=float(row['Ride Time']),way=i,path=p,nodeIds=ns,photo=url)
 d['sources']={k:('unverified' if v==None else url if k=='model' else f'https://www.openstreetmap.org/way/{i}' if k in ['path','way','nodeIds'] else 'LiftBlog inventory') for k,v in d.items() if k!='photo'}
 lifts.append(d)
def write(n,obj): (assets/n).write_text(json.dumps(obj,indent=1)+'\n')
write('lifts.json',dict(inventory=sources,operatingList='https://cloudserv.skihood.com/',lines=lifts))
sites=[]
for i,t,p,ns in features:
 if 'building' in t and t['building']!='roof' and i not in (720315346,1228346650):sites.append([i,t.get('name',''),p[:-1]])
lots=[(i,t.get('name',''),p) for i,t,p,ns in features if t.get('amenity')=='parking']
roads=[p for i,t,p,ns in features if t.get('highway') in ['primary','secondary','tertiary','unclassified','service','residential'] and len(p)>1 and any(2150<x<4950 and 450<z<2000 for x,z in p)]
write('meadows.json',dict(sites=sites,lots=lots,roads=roads))
