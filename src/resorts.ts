import * as T from 'three'
import {packed} from './buildings'
type Path=[number,string,string,number[][]]
type MapData={trails:Path[],bounds:[number,string,number[][]][]}
const colors:Record<string,number>={easy:0x008456,novice:0x008456,intermediate:0x146aef,advanced:0x171f2a,expert:0x10141c,extreme:0x10141c,freeride:0x10141c}
export async function resorts(ground:(x:number,z:number)=>number){
 const {trails,bounds}:MapData=await packed('trails')
 const overlay=new T.Group()
 const labels=new Map<string,{pos:T.Vector3,length:number,el:HTMLSpanElement}>()
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 const layer=new T.Mesh(new T.BufferGeometry(),material)
 overlay.add(layer)
 let revision=-1
 function draw(rev:number){
   if(rev===revision)return
   revision=rev
   const points:number[]=[],rgb:number[]=[]
   function line(name:string,d:string,path:number[][]){
     const boundary=d==='boundary',width=boundary?2.7:3.2,color=new T.Color(boundary?0xd94432:colors[d]??0x8462b5)
     let dist=0
     for(let i=1;i<path.length;i++){
       const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z)
       if(!l)continue
       const n=Math.ceil(l/4),dx=(v-z)*width/l,dz=(x-u)*width/l
       for(let j=0;j<n;j++){
         dist+=l/n
         if((boundary||['expert','extreme','freeride'].includes(d))&&dist%30<10)continue
         for(const k of [0,1,2,2,1,3]){
           const t=(j+(k>>1))/n,side=k%2?1:-1
           const a=x+(u-x)*t+side*dx,b=z+(v-z)*t+side*dz
           points.push(a,ground(a,b)+1.5,b);rgb.push(color.r,color.g,color.b)
         }
       }
     }
     if(!name||boundary||dist<100)return
     const [x,z]=path[Math.floor(path.length/2)]
     const old=labels.get(name)
     if(old&&old.length>dist)return
     const el=old?.el??document.createElement('span')
     el.className='trail';el.textContent=name;el.hidden=true
     if(!old)document.body.appendChild(el)
     labels.set(name,{length:dist,pos:new T.Vector3(x,ground(x,z)+12,z),el})
   }
   for(const [,name,d,p] of trails)line(name,d,p)
   for(const [,,p] of bounds)line('','boundary',p)
   layer.geometry.dispose();layer.geometry=new T.BufferGeometry()
   layer.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
   layer.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 }
 function show(on:boolean,cam:T.Camera,rev:number){
   overlay.visible=on
   if(on)draw(rev)
   const occupied:number[][]=[]
   for(const {pos,el} of labels.values()){
     el.hidden=true
     if(!on||cam.position.distanceTo(pos)>2600)continue
     const p=pos.clone().project(cam)
     if(Math.abs(p.x)>.8||Math.abs(p.y)>.66||Math.abs(p.z)>1)continue
     const x=(p.x+1)*innerWidth*.5,y=(1-p.y)*innerHeight*.5
     if(occupied.some(([a,b])=>Math.abs(a-x)<158&&Math.abs(b-y)<39))continue
     let hidden=false
     for(let k=1;k<15;k++){const v=pos.clone().lerp(cam.position,k/15);if(v.y<ground(v.x,v.z)){hidden=true;break}}
     if(hidden)continue
     occupied.push([x,y]);el.style.left=x+'px';el.style.top=y+'px';el.hidden=false
   }
 }
 return {overlay,show}
}
