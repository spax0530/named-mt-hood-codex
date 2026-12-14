from detail import *
from scipy.spatial import Delaunay
from scipy.ndimage import map_coordinates,median_filter
from shapely import Polygon,contains_xy
from collections import Counter
from functools import lru_cache
@lru_cache(2)
def grids(n):return layer(n,'dtm'),layer(n,'chm')
def pack(filename,doc):
    (out/filename).write_bytes(gzip.compress(json.dumps(doc,separators=(',',':')).encode(),mtime=0))
def roofs(fid,t,p):
    poly=Polygon(p).buffer(0)
    if poly.geom_type!='Polygon' or poly.area<6:return
    cx,cz=poly.centroid.coords[0]
    n=min(list(zones)[:6],key=lambda n:max(abs(cx-zones[n][0]),abs(cz-zones[n][1])))
    x,z=zones[n]
    if max(abs(cx-x),abs(cz-z))>1450:return
    ground,canopy=grids(n)
    corners=np.array(poly.exterior.coords[:-1])
    west,north,east,south=poly.bounds
    def sample(a,pts):
        return map_coordinates(a,[1535.5+pts[:,1]-z,1535.5+pts[:,0]-x],order=1,mode='nearest')
    detailed=poly.area>380 or fid in (368567705,548667995,368567702)
    edge=np.array(poly.segmentize(1 if detailed else 3).exterior.coords[:-1])
    u,v=np.meshgrid(np.arange(west+.5,east,1 if detailed else 2),np.arange(north+.5,south,1 if detailed else 2))
    inside=contains_xy(poly.buffer(-.3),u,v)
    interior=np.c_[u[inside],v[inside]]
    if not len(interior):return
    if fid==149173768:
        for a,b in [((-1188,648),(-1132,634)),((-1168,630),(-1162,655)),((-1119,636),(-1090,664)),((-1099,653),(-1084,638)),((-1091,636),(-1060,628)),((-1125,640),(-1126,645))]:
            line=np.linspace(a,b,150)
            interior=np.vstack([interior,line[contains_xy(poly.buffer(-.05),*line.T)]])
    pts=np.vstack([edge,interior])
    g=sample(ground,pts)
    base=np.percentile(g,55)
    gh=sample(canopy,interior)
    roof=gh+sample(ground,interior)
    q=np.percentile(gh,[20,50,85])
    measured=3<q[1]<21 and q[2]-q[0]<14
    if fid==149173768:measured=True
    height=np.clip(q[1],4,18) if measured else (7 if poly.area>120 else 4.7)
    rect=np.array(poly.minimum_rotated_rectangle.exterior.coords[:4])
    sides=np.diff(np.vstack((rect,rect[:1])),axis=0)
    a=sides[np.argmin(np.linalg.norm(sides,axis=1))]
    scale=np.linalg.norm(a)
    ridge=np.abs((pts-rect.mean(0))@a)/(scale**2*.5)
    h=base+height+min(4.6,scale*.33)*(.45-ridge)
    mode='estimated'
    if measured:mode='height'
    if measured and detailed:
        # Interpolate edge cells from the nearest inside roof returns to avoid pulling walls into the snow.
        from scipy.spatial import cKDTree
        valid=(gh>2.4)&(gh<max(q[2]+3,12))
        if valid.sum()>8:
            ids=cKDTree(interior[valid]).query(pts,k=5)[1]
            h=np.median(roof[valid][ids],axis=1)
            h=np.clip(h,base+3,base+min(33,q[2]+4))
            mode='surface'
    if fid==149173768:
        # Approximate ridgelines fitted to the footprint and photo. Units in meters.
        def ridge_plane(a,b,top,pitch):
            d=np.subtract(b,a)
            u=np.clip((pts-a)@d/(d@d),0,1)
            return top-pitch*np.linalg.norm(pts-a-u[:,None]*d,axis=1)
        angles=np.arange(6)*np.pi/3+.26
        radius=np.max((pts-[-1123,630])@np.array([np.cos(angles),np.sin(angles)]),axis=1)
        h=base+np.maximum.reduce([19.8-.85*radius,
           ridge_plane((-1188,648),(-1132,634),14.4,1.03),
           ridge_plane((-1168,630),(-1162,655),14.9,1.12),
           ridge_plane((-1119,636),(-1090,664),14.5,1.04),
           ridge_plane((-1099,653),(-1084,638),13.4,1.15),
           ridge_plane((-1091,636),(-1060,628),12.6,.85),
           ridge_plane((-1125,640),(-1126,645),11,.79),np.full(len(pts),5.6)])
        mode='fitted'
    h=np.maximum(h,g+2.4)
    triangles=Delaunay(pts).simplices
    centers=pts[triangles].mean(axis=1)
    triangles=triangles[contains_xy(poly,centers[:,0],centers[:,1])]
    if fid in (149173768,368567702,368567705,119274420,119274422,303644873):
        print(fid,t.get('name'),mode,base,q,h.min(),h.max(),pts[h.argmax()])
    return [fid,t.get('name',''),mode,round(float(base),1),len(edge),np.round(np.c_[pts[:,0],h,pts[:,1]],2).ravel().tolist(),triangles.ravel().tolist(),corners.tolist()]
features=json.loads((root/'features.json').read_text())
features.sort(key=lambda f:f[2][0] if f[2] else [0,0])
buildings=[];trails=[];bounds=[]
for fid,t,p in features:
    if len(p)<2:continue
    if 'building' in t and len(p)>3 and t['building'] not in ['ruins','storage_tank'] and fid!=344096916:
        b=roofs(fid,t,p)
        if b:buildings.append(b)
    if t.get('piste:type')=='downhill' and 'abandoned' not in t.get('name','').lower():
        trails.append([fid,t.get('name',t.get('piste:name','')),t.get('piste:difficulty','unknown'),p])
    if t.get('landuse')=='winter_sports':bounds.append([fid,t.get('name',''),p])
print(len(buildings),Counter(b[2] for b in buildings),len(trails),len(bounds))
pack('structures.dat',buildings)
pack('trails.dat',dict(trails=trails,bounds=bounds))
