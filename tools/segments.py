"""Generate the versioned Meadows terrain table from the published DEMs."""
import numpy as np, json, gzip, math
from scipy.ndimage import map_coordinates
from pathlib import Path
from runs import tiles,root,read,height
ways={int(i) for r in read('runs.json')['runs'] for i in r['ways']}
points=[];index={}
for i,_,_,p in json.loads(gzip.decompress((root/'detail/trails.dat').read_bytes()))['trails']:
 if i not in ways or p[0]==p[-1]:continue
 x,z=np.array(p).T
 d=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(z)))]
 count=math.ceil(d[-1]/20)
 step=d[-1]/count
 mid=(np.arange(count)+.5)*step
 index[i]=[len(points),count,round(step,4)]
 points.extend(zip(np.interp(mid,d,x),np.interp(mid,d,z)))
x,z=np.array(points).T
h=np.array([height(a,b) for a,b in points])
def sample(dx,dz):
 return np.array([height(a+dx,b+dz) for a,b in points])
w,e,n,s=[sample(*off) for off in [(-10,0),(10,0),(0,-10),(0,10)]]
gx,gz=(e-w)/20,(s-n)/20
slope=np.degrees(np.arctan(np.hypot(gx,gz)))
# UTM grid north is about 0.95 degrees east of true north here.
aspect=(np.degrees(np.arctan2(-gx,gz))+.95)%360
curve=(w+e+n+s-4*h)/100
ridge=h-sum(sample(80*math.sin(a),80*math.cos(a)) for a in np.arange(8)*math.pi/4)/8
data=(root/'detail/meadows.dat').read_bytes()
buf=gzip.decompress(data[4:4+int.from_bytes(data[:4],'little')])
canopy=np.frombuffer(buf,'u1',offset=1536*1536*2).reshape(768,768)
cover=[]
for a,b in points:
 j,k=int((a-1536)//4),int((b+512)//4)
 cover.append(round(100*np.mean(canopy[k-5:k+6,j-5:j+6]>12)) if 5<=j<763 and 5<=k<763 else None)
lifts=read('lifts.json')['lines']
dist=[]
for l in lifts:
 u,v=l['path'][0][:2]
 dist.append(np.hypot(x-u,z-v))
# Build a 4 m local grid for nearby rays. The 16 m regional raster covers distant ridges.
xx,zz=np.meshgrid(np.arange(-2048,7168,4),np.arange(-6144,4096,4))
base=tiles[0][-1]
def regional(x,z):return map_coordinates(base,[1023.5+z/16,1023.5+x/16],order=1,mode='nearest')
grid=regional(xx,zz)
for a,b,size,g in tiles[1:]:
 u=(xx-a)/size+len(g)/2-.5;v=(zz-b)/size+len(g)/2-.5
 t=np.clip(np.minimum(np.minimum(u,v),np.minimum(len(g)-1-u,len(g)-1-v))/96,0,1)
 grid+=t*(map_coordinates(g,[v,u],order=1)-grid)
far=[];near=[]
for angle in np.radians(np.arange(0,360,5)-.95):
 m=np.full_like(h,-90.)
 for r in [np.arange(12,204,8),np.arange(210,1010,20),np.arange(1020,2401,60),np.arange(2500,12001,125)]:
  a=x[:,None]+np.sin(angle)*r;b=z[:,None]-np.cos(angle)*r
  y=regional(a,b) if r[0]>2400 else map_coordinates(grid,[(b+6144)/4,(a+2048)/4],order=1)
  m=np.maximum(m,np.degrees(np.arctan(((y-h[:,None])/r).max(axis=1))))
  if r[0]==210:near.append(m.copy())
 far.append(m)
def pack(v):return np.rint(np.array(v).T*2).astype(int).tolist()
table=dict(version=1,index=index,fields='x z elevation slope aspect curvature ridge canopy baseIndex baseDistance'.split(),rows=[
 [round(x[i]),round(z[i]),round(h[i],1),round(slope[i],1),round(aspect[i],1),round(curve[i],5),round(ridge[i],1),cover[i],int(np.argmin(np.array(dist)[:,i])),round(min(d[i] for d in dist))] for i in range(len(x))],
 horizon=pack(far),upwind=pack(near))
(root/'detail/segments.dat').write_bytes(gzip.compress(json.dumps(table,separators=(',',':'),allow_nan=False).encode(),mtime=0))
print(len(x),len(index),cover.count(None),flush=True)
