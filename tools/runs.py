"""Build the Meadows index. Geometry stays in trails.dat. Run from repo root."""
import gzip,json,math
from pathlib import Path
import numpy as np
root=Path('public/data')
def read(name):return json.loads((root/name).read_text())
def raster(name,n):
 data=(root/(name+'.dat')).read_bytes()
 raw=gzip.decompress(data[4:4+int.from_bytes(data[:4],'little')])
 return np.frombuffer(raw,'<u2',n*n).reshape(n,n).cumsum(axis=1,dtype='uint16')*.1
tiles=[(0,0,16,raster('valleys',2048))]
for s in read('zones.json'):
 if s['name'] in ('east','meadows','palmer','timberline'):
  tiles.append((s['x'],s['z'],2,raster('detail/'+s['name'],1536)))
tiles.append((0,-3584,2,raster('summit24',2048)))
def height(x,z):
 for a,b,size,g in tiles:
  n=len(g)
  u,v=(x-a)/size+n/2-.5,(z-b)/size+n/2-.5
  if not(0<=u<n-1 and 0<=v<n-1):continue
  i,j=int(u),int(v)
  h=(1-v+j)*((1-u+i)*g[j,i]+(u-i)*g[j,i+1])+(v-j)*((1-u+i)*g[j+1,i]+(u-i)*g[j+1,i+1])
  t=min(1,min(u,v,n-1-u,n-1-v)/96)
  y=h if size==16 else y+(h-y)*t*t*(3-2*t)
 return y
def profile(path):
 x,z=np.array(path).T
 dist=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(z)))]
 k=max(1,math.ceil(dist[-1]/5))
 s=np.linspace(0,dist[-1],k+1)
 pts=list(zip(np.interp(s,dist,x),np.interp(s,dist,z)))
 h=np.array([height(a,b) for a,b in pts])
 if h[-1]>h[0]:h=h[::-1];pts.reverse()
 length=np.hypot(np.diff(s),np.diff(h)).sum()
 dx=sum(height(a-6,b)-height(a+6,b) for a,b in pts)
 north=sum(height(a,b+6)-height(a,b-6) for a,b in pts)
 face='N NE E SE S SW W NW'.split()[round(math.atan2(dx,north)*4/math.pi)%8]
 steep=None
 if s[-1]>=50:
  windows=np.r_[s[s<=s[-1]-50],s[-1]-50]
  steep=round(math.degrees(math.atan(max(np.interp(windows,s,h)-np.interp(windows+50,s,h))/50)),1)
 return dict(length=round(length),drop=round(h[0]-h[-1]),avg=round(math.degrees(math.atan((h[0]-h[-1])/s[-1])),1),steep=steep,face=face,
  profile=np.rint(np.interp(np.linspace(0,s[-1],55),s,h)).astype(int).tolist(),start=pts[0])
# Compare to the 2026–27 winter map. Preserve aliases and mark unconfirmed names.
aliases={'Heater Canyon':'Heather Canyon','Wyeast':'Wy East','My Ty':'My Ty','Nastar Hill':'NASTAR Hill','Wee Gee Bee Gee':'Wee Gee Bee Gee','Nettie\'s Run':'Nettie’s Run','Superbowl':'Super Bowl','Skyway':'Skyway'}
unconfirmed="Chute 225|Pea Gravel Ridge|A-Zone to Clark|7 Towers|Elevator Shaft|Race Start|Twilight to Accordion|Learning Area|Buttercup|Heater Canyon|Heather Lift Line|Park Place|Boardwalk|The Toilet Bowl|Ho Chi Minh|HRM Face|Skillit|Kinnikinick".split('|')
ratings={"Jack's Woods":'expert','Clark Canyon':'expert','Superpipe':'park'}
groups={}
for i,name,d,p in json.loads(gzip.decompress((root/'detail/trails.dat').read_bytes()))['trails']:
 x,z=p[0]
 if not (400<x<4950 and -3100<z<2000 and name):continue
 groups.setdefault(aliases.get(name,name),[]).append((i,name,ratings.get(name,d),p))
runs=[]
for name,ways in sorted(groups.items()):
 lines=[p for _,_,_,p in ways if p[0]!=p[-1]]
 r=dict(name=name,ways={i:d for i,_,d,_ in ways},aliases=list(set(n for _,n,_,_ in ways if n!=name)),uncertain=any(n in unconfirmed for _,n,_,_ in ways))
 if lines:
  longest=max(lines,key=lambda p:sum(map(math.dist,p,p[1:])))
  if len(lines)==2 and lines[0][-1]==lines[1][0]:longest=lines[0]+lines[1][1:]
  elif len(lines)>1:r['partial']=True
  r.update(profile(longest))
 runs.append(r)
missing="I Hear Cars|Jigsaw|Lucky Lady|The Zoo|NASTAR Park|Banked Slalom|Forest Park|Outrigger|Lower Outrigger|Endor|Elk Cliffs|Rescue Hill|Picnic Rock|Interlude".split('|')
(root/'runs.json').write_text(json.dumps(dict(runs=runs,unlocated=missing),ensure_ascii=False,separators=(',',':'))+'\n')
print(len(runs),sum('length'in r for r in runs),[r['name'] for r in runs if r.get('partial')])
