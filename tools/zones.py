from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
from fetch import service,root
# west-east, north-south offsets from the origin of the atlas, meters
zones={'camp':(-4608,4608),'timberline':(-1024,1024),'meadows':(3072,1024),'skibowl':(-6144,6144),'spur':(7168,-8192),'palmer':(-1024,-1536),'east':(2048,-2048),'west':(-2560,-4096),'north':(0,-6144)}
def get(job):
    name,kind=job
    x,z=zones[name]
    x+=602112
    y=5021184-z
    size=3072
    url=service
    if kind=='chm':url=service.replace('DIGITAL_TERRAIN_MODEL','CANOPY_HEIGHT_MODEL')
    if kind=='air':url='https://imagery.oregonexplorer.info/arcgis/rest/services/NAIP_2020/NAIP_2020_WM/ImageServer'
    fmt,ext=('jpg&bandIds=0,1,2','jpg') if kind=='air' else ('tiff&pixelType=F32&compression=LZ77','tif')
    file=root/f'{name}-{kind}.{ext}'
    s=size//2
    url+=f'/exportImage?bbox={x-s},{y-s},{x+s},{y+s}&bboxSR=32610&imageSR=32610&size={size},{size}&format={fmt}&f=image'
    if file.exists() and file.stat().st_size>100000:return
    temp=str(file)+".compressed"
    subprocess.run(['curl','-fsSL','--retry','2','--max-time','190',url,'-o',temp],check=True)
    Path(temp).rename(file)
    print(file,file.stat().st_size,flush=True)
if __name__=='__main__':
    jobs=[(n,k) for n in zones for k in ("dtm","air") if k=="air" or n in list(zones)[:6]]
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(get,jobs))
