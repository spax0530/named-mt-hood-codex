from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess, rasterio
root=Path('raw')
root.mkdir(exist_ok=True)
service='https://gis.dogami.oregon.gov/arcgis/rest/services/lidar/DIGITAL_TERRAIN_MODEL_MOSAIC/ImageServer'
def fetch(item):
    name,x,y,width,n=item
    file=root/(name+'.tif')
    if file.exists():return
    url=f'{service}/exportImage?bbox={x},{y},{x+width},{y+width}&bboxSR=32610&imageSR=32610&size={n},{n}&format=tiff&pixelType=F32&f=image'
    subprocess.run(['curl','-fsSL','--retry','2','--max-time','140',url,'-o',str(file)],check=True)
    with rasterio.open(file) as src:
        a=src.read(1,masked=True)
        assert a.shape==(n,n) and src.crs.to_epsg()==32610
        print(name,a.count()/a.size,a.max()*.3048,flush=True)
tiles=[(f'{i}-{j}',585728+i*8192,5029376-j*8192,8192,2048) for i in [1,2,0,3] for j in [1,2,0,3]]
if __name__=='__main__':
    with ThreadPoolExecutor(4) as workers:
        list(workers.map(fetch,[('summit',601088,5024256,2048,2048)]+tiles))
