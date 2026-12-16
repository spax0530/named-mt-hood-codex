from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess, io,gzip,struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
root=Path('raw')
root.mkdir(exist_ok=True)
out=Path('public/data')
def download(job):
    i,j,kind=job
    name=root/f'massif-{i}-{j}.{kind}'
    if name.exists():return
    x=600064+i*2048
    y=5022720+j*2048
    base,fmt=('https://imagery.oregonexplorer.info/arcgis/rest/services/OSIP_2024/OSIP_2024_SL/ImageServer','jpg&bandIds=0,1,2') if kind=='jpg' else ('https://gis.dogami.oregon.gov/arcgis/rest/services/lidar/DIGITAL_TERRAIN_MODEL_MOSAIC/ImageServer','tiff&pixelType=F32')
    url=f'{base}/exportImage?bbox={x},{y},{x+2048},{y+2048}&bboxSR=32610&imageSR=32610&size=2048,2048&format={fmt}&f=image'
    subprocess.run(['curl','-fsSL','--retry','2','--max-time','120',url,'-o',str(name)],check=True)
    print(name,name.stat().st_size,flush=True)
def acquire():
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(download,[(i,j,k) for j in [1,0] for i in [0,1] for k in ['tif','jpg']]))
def load(k):
    def tile(i,j):
        a=np.array(Image.open(root/f'massif-{i}-{j}.{k}'))
        assert a.shape[:2]==(2048,2048) and (k!='tif' or a.min()>0)
        return a
    return np.vstack([np.hstack([tile(i,j) for i in [0,1]]) for j in [1,0]])
def encode(grid,photo,name,quality):
    delta=np.diff(grid.astype('<u2'),axis=1,prepend=np.zeros((len(grid),1),dtype='<u2'))
    stream=gzip.compress(delta.tobytes(),compresslevel=6,mtime=0)
    img=io.BytesIO()
    photo.save(img,format='WEBP',quality=quality,method=4)
    (out/(name+'.dat')).write_bytes(struct.pack('<I',len(stream))+stream+img.getvalue())
    print(name,len(stream),len(img.getvalue()),flush=True)
def render(h,photo):
    ray=h.copy()
    for i in range(1,len(h)):
        prev=ray[:,i-1]
        if i%2:prev=np.r_[prev[1:],prev[-1]]
        ray[:,i]=np.maximum(h[:,i],prev-.44)
    vis=gaussian_filter(np.clip(1-(ray-h)/4,0,1),1.45)
    dz,dx=np.gradient(gaussian_filter(h,.78))
    ao=np.clip((gaussian_filter(h,14)-h)*.05,-.08,.32)
    relief=h-gaussian_filter(h,2.6)
    tone=photo[:,:,1].astype('f')
    contrast=tone-gaussian_filter(tone,4)
    output=np.empty_like(photo)
    for i in range(0,len(h),128):
        l=slice(i,i+128)
        y=1/np.sqrt(1+dx[l]**2+dz[l]**2)
        direct=np.clip((.44+dx[l]-.5*dz[l])*y/1.2,0,1)*vis[l]
        r,g,b=np.moveaxis(photo[l].astype('f'),2,0)
        stone=np.clip((180-g)*.007+(r-b)*.012,0,1)
        texture=np.clip(contrast[l]*.002,-.14,.14)
        rock=np.clip((.73-y+.115*stone+.045*np.clip(relief[l],-2,2)-texture*.6)/.18,0,1)
        blue=np.clip((b-r)/50,0,1)
        for c,(sky,light,base) in enumerate([(103,152,83),(139,119,78),(184,80,79)]):
            snow=(sky*(1-ao[l])*(.76+.24*y)+light*direct**.62)
            snow*=1+texture*.61+np.clip(relief[l]*.038,-.12,.09)-(.09-.04*c)*blue
            stoneColor=(base*(.42+.002*g)+light*.57*direct)*(1.+texture*2-ao[l])
            output[l,:,c]=np.clip(snow*(1-rock)+stoneColor*rock,0,255)
    a=np.asarray(Image.fromarray(h).resize((2048,2048),Image.Resampling.BILINEAR))
    encode(np.rint(a*10),Image.fromarray(output),'summit24',91)
if __name__=='__main__':
    encode(np.fromfile(out/'range.bin','<u2').reshape(2048,2048),Image.open(out/'winter.jpg'),'valleys',69)
    acquire()
    h=load('tif')*.3048
    print(h.max(),flush=True)
    render(h,load('jpg'))
