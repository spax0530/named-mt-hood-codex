import type {analysis} from './analysis'
import * as T from 'three'
import {explorer,symbols} from './explorer'
import type {View} from './camera'
import {packed} from './buildings'
type Path=[number,string,string,number[][]]
type MapData={trails:Path[],bounds:[number,string,number[][]][]}
const colors:Record<string,number>={park:0xff8420,easy:0x008456,novice:0x008456,intermediate:0x146aef,advanced:0x171f2a,expert:0x10141c,extreme:0x10141c,freeride:0x10141c}
export async function resorts(lab:ReturnType<typeof analysis>,ground:(x:number,z:number)=>number,canvas:HTMLCanvasElement,camera:T.Camera,views:View[],go:(v:View,i:number)=>void,lift:(i:number)=>void,riding:()=>boolean){
 const {trails,bounds}:MapData=await packed('trails')
 const ui=await explorer(trails,views,go,lift)
 const overlay=new T.Group()
 const labels=new Map<string,{pos:T.Vector3,length:number,el:HTMLSpanElement}>()
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 const layer=new T.Mesh(new T.BufferGeometry(),material)
 overlay.add(layer)
 const owners:number[]=[]
 let down=[0,0]
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',e=>{
   if(!overlay.visible||riding()||e.button!==0||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
   setTimeout(()=>{
     if(e.defaultPrevented)return
     const ray=new T.Raycaster()
     ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
     const hit=ray.intersectObject(layer)[0]
     if(!hit||hit.faceIndex==null)return
     const r=ui.byWay.get(owners[hit.faceIndex])
     if(r)ui.open(r)
   })
 })
 let revision="",version=-1
 function draw(rev:string){
   if(rev+lab.version===revision&&version===ui.version)return
   version=ui.version;owners.length=0
   for(const {el} of labels.values())el.remove()
   labels.clear()
   revision=rev+lab.version;material.opacity=lab.opacity
   const points:number[]=[],rgb:number[]=[]
   function line(name:string,d:string,path:number[][],id=0){
     const run=ui.byWay.get(id),chosen=!!run&&run===ui.selected
     if(run){name=run.name;d=run.ways[id]}
     if(!chosen&&d!=='boundary'&&!ui.matches(d))return
     const boundary=d==='boundary',width=lab.active&&run?(chosen?11:ui.selected?5:11):chosen?8:boundary?2.7:3.2,color=new T.Color(chosen?0xffb415:boundary?0xd94432:colors[d]??0x8462b5)
     let dist=0
     for(let i=1;i<path.length;i++){
       const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z)
       if(!l)continue
       const n=Math.ceil(l/4),dx=(v-z)*width/l,dz=(x-u)*width/l
       for(let j=0;j<n;j++){
         dist+=l/n
         if(lab.active&&run)color.setHex(lab.color(id,dist-l/n/2))
         if(!chosen&&(boundary||!lab.active&&['expert','extreme','freeride'].includes(d))&&dist%30<10)continue
         owners.push(id,id)
         for(const k of [0,1,2,2,1,3]){
           const t=(j+(k>>1))/n,side=k%2?1:-1
           const a=x+(u-x)*t+side*dx,b=z+(v-z)*t+side*dz
           points.push(a,ground(a,b)+1.5,b);rgb.push(color.r,color.g,color.b)
         }
       }
     }
     if(!name||boundary||dist<60&&!run)return
     const [x,z]=path[Math.floor(path.length/2)]
     const old=labels.get(name)
     if(old&&old.length>dist)return
     const el=old?.el??document.createElement('span')
     el.className='trail';el.textContent=name;el.hidden=true
     if(run){
       el.classList.add('named')
       if(chosen)el.classList.add('picked')
       const dot=document.createElement('b')
       dot.style.color=chosen?'#13273c':d==='easy'||d==='novice'?'#57f7af':d==='intermediate'?'#74baff':d==='park'?'#ffa64b':'white'
       dot.textContent=(symbols[d]||'?').split(' ')[0]+' '
       el.prepend(dot);el.onclick=()=>ui.open(run)
     }
     if(!old)document.body.appendChild(el)
     labels.set(name,{length:dist,pos:new T.Vector3(x,ground(x,z)+12,z),el})
   }
   for(const [id,name,d,p] of trails)line(name,d,p,id)
   for(const [,,p] of bounds)line('','boundary',p)
   layer.geometry.dispose();layer.geometry=new T.BufferGeometry()
   layer.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
   layer.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 }
 function show(on:boolean,cam:T.Camera,rev:string){
   overlay.visible=on
   if(on)draw(rev)
   const occupied:number[][]=[]
   const sorted=[...labels.values()].sort((a,b)=>Number(b.el.classList.contains('picked'))-Number(a.el.classList.contains('picked'))||b.length-a.length)
   for(const {pos,el,length} of sorted){
     el.hidden=true
     if(!on||riding()||cam.position.distanceTo(pos)>Math.min(9000,1800+length*6)&&!el.classList.contains('picked'))continue
     const p=pos.clone().project(cam)
     if(Math.abs(p.x)>.8||Math.abs(p.y)>.66||Math.abs(p.z)>1)continue
     const x=(p.x+1)*innerWidth*.5,y=(1-p.y)*innerHeight*.5
     const panel=document.getElementById('analysis')!
     if(!panel.hidden&&x>innerWidth-350&&y<(panel.classList.contains('compact')?200:550)&&!el.classList.contains('picked'))continue
     if((!document.getElementById('runInfo')!.hidden&&(innerWidth>=760?x<innerWidth*.03+380:y>innerHeight*.62))||(x<245&&y<195))continue
     const width=10+(el.textContent?.length??0)*3.9
     if(x<width+6||x+width>innerWidth-6||occupied.some(([a,b,w])=>Math.abs(a-x)<width+w+8&&Math.abs(b-y)<34))continue
     if(!ui.selected&&x<innerWidth*.03+185+width&&y<(document.getElementById('keys')!.hidden?185:436))continue
     let hidden=false
     for(let k=1;k<15;k++){const v=pos.clone().lerp(cam.position,k/15);if(v.y<ground(v.x,v.z)){hidden=true;break}}
     if(hidden)continue
     occupied.push([x,y,width]);el.style.left=x+'px';el.style.top=y+'px';el.hidden=false
   }
 }
 return {overlay,show,ui}
}
