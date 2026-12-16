import * as T from 'three'
type Sector={name:string,x:number,z:number,trees:boolean}
type Detail=Sector & {height:Uint16Array,canopy:Uint8Array,texture:T.Texture}
export async function raster(url:string,n:number,extra=0){
 const response=await fetch(url,{signal:AbortSignal.timeout(45000)})
 if(!response.ok)throw Error(url)
 const data=await response.arrayBuffer()
 const end=new DataView(data).getUint32(0,true)+4
 const stream=new Blob([data.slice(4,end)]).stream().pipeThrough(new DecompressionStream('gzip'))
 const [decoded,image]=await Promise.all([new Response(stream).arrayBuffer(),createImageBitmap(new Blob([data.slice(end)],{type:'image/webp'}))])
 if(decoded.byteLength!==n*n*2+extra)throw Error('Unexpected elevation grid')
 const height=new Uint16Array(decoded,0,n*n)
 for(let j=0;j<height.length;j+=n)for(let i=j+1;i<j+n;i++)height[i]+=height[i-1]
 const texture=new T.Texture(image)
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;texture.needsUpdate=true
 texture.addEventListener('dispose',()=>image.close())
 return {height,canopy:new Uint8Array(decoded,height.byteLength),texture}
}
async function load(region:Sector):Promise<Detail>{
 const url='./data/detail/'+region.name+'.dat'
 const tile=await raster(url,1536,768*768).catch(()=>raster(url+'?retry',1536,768*768))
 return {...region,...tile}
}
export async function detail(){
 const sectors:Sector[]=await fetch('./data/zones.json').then(r=>r.json()).catch(()=>[])
 const cache=new Map<string,Detail>(),pending=new Set<string>(),failed=new Set<string>()
 const slots=4
 let active:Detail[]=[],desired:Sector[]=[],revision=0,last=''
 const uniforms:Record<string,T.IUniform>={}
 for(let i=0;i<slots;i++){
   uniforms['patch'+i]={value:null}
   uniforms['offset'+i]={value:new T.Vector2(1e6,1e6)}
 }
 const declarations=Array.from({length:slots},(_,i)=>'uniform sampler2D patch'+i+'; uniform vec2 offset'+i+';').join('\n')
 const blend=Array.from({length:slots},(_,i)=>`{
   vec2 local=p-offset${i};
   float edge=max(abs(local.x),abs(local.y));
   if(edge<1536.)c=mix(texture2D(patch${i},.5+local/3072.).rgb,c,smoothstep(1344.,1536.,edge));
 }`).join('\n')
 function refresh(){
   const next=desired.map(s=>cache.get(s.name)).filter((v):v is Detail=>!!v).sort((a,b)=>a.name.localeCompare(b.name))
   if(next.map(a=>a.name).join()!==active.map(a=>a.name).join()){
     active=next;revision++
     for(let i=0;i<slots;i++){
       const p=active[i]
       uniforms['patch'+i].value=p?.texture??null
       uniforms['offset'+i].value.set(p?.x??1e6,p?.z??1e6)
     }
   }
   for(const [name,p] of cache)if(!active.includes(p)){p.texture.dispose();cache.delete(name)}
   const status=document.getElementById('detail')!
   status.textContent=desired.some(s=>failed.has(s.name))?'Detail unavailable · regional terrain':active.length<desired.length?'Loading lidar detail…':''
   status.hidden=!status.textContent
 }
 function select(camera:T.Vector3,target:T.Vector3,level:number){
   const key=[camera.x,camera.z,target.x,target.z].map(x=>Math.round(x/300)).join()+':'+level
   if(key===last)return
   last=key
   // Include slopes between the eye and the target.
   const dx=target.x-camera.x,dz=target.z-camera.z
   const score=(s:Sector)=>{
     const t=T.MathUtils.clamp(((s.x-camera.x)*dx+(s.z-camera.z)*dz)/Math.max(1,dx*dx+dz*dz),0,1)
     const d=Math.hypot(camera.x+dx*t-s.x,camera.z+dz*t-s.z)
     return d+(1-t)*Math.min(700,Math.hypot(dx,dz)*.22)
   }
   desired=sectors.filter(s=>score(s)<3900).sort((a,b)=>score(a)-score(b)).slice(0,[1,3,4][level])
   for(const s of desired)if(!cache.has(s.name)&&!pending.has(s.name)&&!failed.has(s.name)){
     pending.add(s.name)
     load(s).then(d=>{cache.set(s.name,d)}).catch(err=>{failed.add(s.name);console.warn(err)}).finally(()=>{pending.delete(s.name);refresh()})
   }
   refresh()
 }
 function sample(x:number,z:number,h:number){
   for(const d of active){
     const dx=x-d.x,dz=z-d.z,e=Math.max(Math.abs(dx),Math.abs(dz))
     if(e>=1535)continue
     const u=767.5+dx*.5,v=767.5+dz*.5,i=Math.floor(v)*1536+Math.floor(u),a=u%1,b=v%1,g=d.height
     const y=((1-b)*(g[i]*(1-a)+g[i+1]*a)+b*(g[i+1536]*(1-a)+g[i+1537]*a))*.1
     h=T.MathUtils.lerp(y,h,T.MathUtils.smoothstep(e,1344,1536))
   }
   return h
 }
 function crown(x:number,z:number){
   for(const d of active)if(d.trees&&Math.max(Math.abs(x-d.x),Math.abs(z-d.z))<1510)
     return d.canopy[Math.floor(384+(x-d.x)/4)+768*Math.floor(384+(z-d.z)/4)]/3
   return null
 }
 const tileKey=(x:number,z:number)=>active.filter(d=>Math.max(Math.abs(d.x-x),Math.abs(d.z-z))<2560).map(d=>d.name).join()
 return {tileKey,uniforms,declarations,blend,select,sample,crown,get revision(){return revision}}
}
