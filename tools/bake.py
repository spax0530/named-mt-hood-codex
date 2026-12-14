from fetch import tiles,root
from PIL import Image
import numpy as np,rasterio,json
from scipy.ndimage import gaussian_filter
from pathlib import Path
out=Path('public/data')
out.mkdir(parents=True,exist_ok=True)
def read(name):
    with rasterio.open(root/(name+'.tif')) as src:
        a=src.read(1,masked=True)
        assert a.count()==a.size and a.min()>0
        return a.data*.3048
H=np.empty((8192,8192),np.float32)
for name,*_ in tiles:
    i,j=map(int,name.split('-'))
    H[2048*j:2048*j+2048,2048*i:2048*i+2048]=read(name)
S=read('summit')
print('summit',S.max(),'extent',H.min(),H.max(),flush=True)
def grid(a,n):
    return np.asarray(Image.fromarray(a).resize((n,n),Image.Resampling.BILINEAR))
def save(a,name,n):
    arr=grid(a,n)
    np.rint(arr*10).astype('<u2').tofile(out/(name+'.bin'))
    print(name,arr.max(),flush=True)
save(H,'range',2048)
save(S,'peak',1024)
# Light from southwest. Each step moves one pixel east and half a pixel north.
def shade(a,d):
    ray=a.copy()
    for i in range(1,len(a)):
        prev=ray[:,i-1]
        if i%2:prev=np.r_[prev[1:],prev[-1]]
        ray[:,i]=np.maximum(a[:,i],prev-d*.44)
    return gaussian_filter(np.clip(1-(ray-a)/6,0,1),.8)
def surface(a,d,photo,name):
    cast=shade(a,d)
    dst=np.empty((*a.shape,3),np.uint8)
    mask=np.empty_like(a,dtype=np.uint8)
    rng=np.random.default_rng(8)
    for y in range(0,len(a),256):
        sl=slice(y,y+256)
        h=a[sl]
        dz,dx=np.gradient(a[max(y-1,0):y+257],d)
        q=slice(int(y>0),256+int(y>0))
        dz,dx=dz[q],dx[q]
        ny=1/np.sqrt(1+dz*dz+dx*dx)
        direct=np.maximum((.44+dx-.5*dz)*ny/1.2,0)*cast[sl]
        r,g,b=np.moveaxis(photo[sl].astype('f'),2,0)
        f=rng.random(h.shape,dtype='f')
        forest=np.clip((122-g)/55,0,1)*np.clip((g-r+7)/15,0,1)*np.clip((1920-h)/210,0,1)
        mask[sl]=forest*255
        rock=np.clip((.81-ny+.09*(f-.5)+.055*(g<110))/.19,0,1)*np.clip((h-1450)/400,0,1)
        texture=.94+.06*(g/255)+.06*(f-.5)
        ao=1-.23*np.clip(1-ny,0,1)
        for k,(ambient,sun,tree) in enumerate([(108,180,30),(146,139,55),(191,88,66)]):
            snow=(ambient*ao+sun*np.sqrt(direct))*texture
            stone=(ambient*.24+sun*.48*direct)*(.65+.65*f)
            canopy=tree+f*34+direct*(50+70*f)
            dst[sl,:,k]=np.clip((snow*(1-rock)+stone*rock)*(1-forest)+canopy*forest,0,255)
    Image.fromarray(dst).save(out/(name+'.jpg'),quality=93)
    if name=='winter': Image.fromarray(mask).resize((2048,2048)).save(out/'forest.png')
photo=Image.open(root/'naip.jpg')
surface(S,1,np.asarray(photo.crop((1920,1408,2176,1664)).resize((2048,2048))),'ice')
surface(grid(H,4096),8,np.asarray(photo),'winter')
