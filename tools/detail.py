"""Winter ground mosaics. Run after zones.py, canopy.py, osm.py."""
from zones import zones,root
from pathlib import Path
import numpy as np,rasterio,json,gzip,struct,io,sys
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,maximum_filter
N=3072
out=Path('public/data/detail')
out.mkdir(parents=True,exist_ok=True)
def layer(name,kind):
    with rasterio.open(root/f'{name}-{kind}.tif') as src:
        a=src.read(1,masked=True)
        assert a.shape==(N,N) and (kind=='chm' or a.count()==a.size)
        return a.filled(0)*.3048
def cast(surface):
    ray=surface.copy()
    for i in range(1,N):
        prev=ray[:,i-1]
        if i%2:prev=np.r_[prev[1:],prev[-1]]
        ray[:,i]=np.maximum(surface[:,i],prev-.44)
    return ray
def render(name,features):
    x,z=zones[name]
    h=layer(name,'dtm')
    trees=name in list(zones)[:6]
    ch=layer(name,'chm').clip(0,65) if trees else np.zeros_like(h)
    aerial=np.array(Image.open(root/f'{name}-air.jpg'))
    assert aerial.shape==(N,N,3)
    masks=[Image.new('L',(N,N)) for _ in range(3)]
    roads,lots,houses=map(ImageDraw.Draw,masks)
    for id,t,p in features:
        if len(p)<2:continue
        poly=[(round(a-x+1536),round(b-z+1536)) for a,b in p]
        if t.get('amenity')=='parking' and len(p)>2:lots.polygon(poly,fill=220)
        if 'building' in t and len(p)>2:houses.polygon(poly,fill=255)
        width={'trunk':12,'primary':10,'secondary':9,'tertiary':8,'residential':6,'service':4,'unclassified':6,'trunk_link':6,'living_street':5}.get(t.get('highway'))
        if width:
            roads.line(poly,fill=160 if width<6 else 255,width=width,joint='curve')
            if width>5:roads.line(poly,fill=191,width=1)
    road,lot,bldg=[np.array(m) for m in masks]
    bare=maximum_filter(np.maximum.reduce([road,lot,bldg]),size=5)>0
    # Shadow length is derived from the measured surface, including tree and roof heights.
    ray=cast(h+ch*.84)
    vis=gaussian_filter(np.clip(1-(ray-h)/3,0,1),1)
    canopy=gaussian_filter(np.clip((ch-1.5)/7,0,1),.68)
    canopy[bare]=0
    tex=np.empty((N,N,3),'uint8')
    road=gaussian_filter(road.astype('f')/255,.65)
    lot=gaussian_filter(lot.astype('f')/255,1)
    rng=np.random.default_rng(415)
    shade=gaussian_filter(ch,2)-ch
    dz,dx=np.gradient(gaussian_filter(h,.8))
    for i in range(0,N,128):
        l=slice(i,i+128)
        r,g,b=np.moveaxis(aerial[l].astype('f'),2,0)
        ny=1/np.sqrt(1+dz[l]**2+dx[l]**2)
        illum=np.clip((.44+dx[l]-.5*dz[l])*ny/1.2,0,1)*vis[l]
        noise=rng.random(r.shape,dtype='f')-.5
        rock=np.clip((.79-ny+.055*(g<110)+noise*.09)/.21,0,1)*np.clip((h[l]-1430)/450,0,1)
        cover=canopy[l]
        for c,(blue,lit) in enumerate([(105,177),(140,148),(183,106)]):
            snow=(blue*(.79+.21*ny)+lit*np.sqrt(illum))*(.946+.00031*g+.038*noise)
            stone=(blue*.22+lit*.53*illum)*(.58+.004*g+.23*noise)
            color=snow*(1-rock)+rock*stone
            # Parked cars, plowing and individual lane state are not live observations.
            pavement=(.25*blue+.44*lit*np.sqrt(illum))*(.75+.003*g+.14*noise)
            asphalt=np.maximum(road[l]*.93,lot[l]*.68)
            color=color*(1-asphalt)+pavement*asphalt
            crown=(blue*.28+np.clip(18-shade[l]*5,0,100)+.18*g+noise*43)
            tex[l,:,c]=np.clip(color*(1-cover)+crown*cover,0,255)
    # Delta-encoded 2 m elevation and decimated 4 m vegetation height.
    heights=np.rint(np.array(Image.fromarray(h).resize((1536,1536),Image.Resampling.BILINEAR))*10).astype('<i2')
    delta=np.diff(heights,axis=1,prepend=np.zeros((1536,1),dtype='<i2'))
    ch[bare]=0
    canopy=np.rint(ch.reshape(768,4,768,4).mean((1,3))*3).astype('u1')
    streams=gzip.compress(delta.tobytes()+canopy.tobytes(),compresslevel=5,mtime=0)
    f=io.BytesIO()
    Image.fromarray(tex).save(f,format='WEBP',quality=89,method=4)
    (out/(name+'.dat')).write_bytes(struct.pack('<I',len(streams))+streams+f.getvalue())
    Image.fromarray(tex).resize((720,720)).save('/tmp/'+name+'-tex.jpg',quality=94)
    print(name,h.min(),h.max(),len(streams),len(f.getvalue()),flush=True)
if __name__=='__main__':
    features=json.loads((root/'features.json').read_text())
    for name in sys.argv[1:] or zones:render(name,features)
