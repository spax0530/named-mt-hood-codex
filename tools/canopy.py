from zones import *
import rasterio,numpy as np
from rasterio.transform import from_origin
def canopy(n):
    f=root/f'{n}-chm.tif'
    if f.exists():return
    x,z=zones[n];x+=602112-1536;y=5021184-z+1536
    model=service.replace('DIGITAL_TERRAIN_MODEL','CANOPY_HEIGHT_MODEL')
    result=np.empty((3072,3072),'f')
    for i in range(2):
        for j in range(2):
            l=x+1536*i;t=y-1536*j
            url=f'{model}/exportImage?bbox={l},{t-1536},{l+1536},{t}&bboxSR=32610&imageSR=32610&size=1536,1536&format=tiff&pixelType=F32&f=image'
            tile=root/f'{n}_{i}_{j}.tif'
            if not tile.exists():subprocess.run(['curl','-fsSL','--retry','2','--max-time','150',url,'-o',str(tile)],check=True)
            with rasterio.open(tile) as src:result[j*1536:j*1536+1536,i*1536:i*1536+1536]=src.read(1,masked=True).filled(0)
    with rasterio.open(f,'w',driver='GTiff',width=3072,height=3072,count=1,dtype='float32',crs='EPSG:32610',transform=from_origin(x,y,1,1)) as dest:dest.write(result,1)
    print(n,flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(canopy,list(zones)[:6]))
