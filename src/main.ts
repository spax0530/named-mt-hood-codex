import {analysis} from './analysis'
import {composite} from './composite'
import {meadows} from './lifts'
import './style.css'
import {buildings} from './buildings'
import {resorts} from './resorts'
import * as T from 'three'
import {terrain,file} from './terrain'
import {sky,woodland} from './environment'
import {cameraRig,type View} from './camera'
const $=(id:string)=>document.getElementById(id)!
const checked=(id:string)=>($(id) as HTMLInputElement).checked
const choice=(id:string)=>$(id) as HTMLSelectElement
async function init(){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 document.body.append(renderer.domElement)
 renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload())
 const scene=new T.Scene()
 const [map,views]=await Promise.all([terrain(),fetch(file('views.json')).then(r=>r.json() as Promise<View[]>)])
 const rig=cameraRig(renderer.domElement,map.surface),cam=rig.eye
 scene.add(sky(),map.group)
 const draw=composite(renderer,scene,cam)
 const hints=$('keys')
 hints.hidden=innerWidth<760
 try{hints.hidden||=localStorage.getItem('hide-keys')==='yes'}catch{}
 $('hideKeys').onclick=()=>{hints.hidden=true;try{localStorage.setItem('hide-keys','yes')}catch{}}
 $('showKeys').onclick=()=>{hints.hidden=false;try{localStorage.removeItem('hide-keys')}catch{}close()}
 const view=choice('view'),quality=choice('quality')
 views.forEach(([name],i)=>view.add(new Option(name,String(i))))
 const hash=location.hash
 const initialLift=location.hash.match(/^#lift-([0-9])$/)
 const index=initialLift||hash.startsWith('#run-')||hash==='#meadows'||hash==='#analysis'?4:Number(location.hash.slice(1))
 view.selectedIndex=views[index]?index:0
 const mode=(fly:boolean)=>{
  lifts?.leave();rig.mode(fly);$('orbit').classList.toggle('active',!fly);$('fly').classList.toggle('active',fly)
 }
 let ski:Awaited<ReturnType<typeof resorts>>|undefined
 let lifts:Awaited<ReturnType<typeof meadows>>|undefined
 const lab=analysis(flat=>{
   ski?.ui.clear();lifts?.hide();mode(false);view.value='4'
   rig.travel(['Meadows',2700,-470,Math.max(flat?5250:6200,6900*innerHeight/innerWidth),180,flat?90:57])
   history.replaceState(null,'','#analysis')
 },map.sun)
 function go(){lab.close();ski?.ui.clear();lifts?.hide();mode(false);rig.jump(views[view.selectedIndex]);history.replaceState(null,'','#'+view.selectedIndex);view.blur()}
 let autoMap=true
 $('trails').addEventListener('change',()=>autoMap=false)
 view.onchange=()=>{if(autoMap)($('trails') as HTMLInputElement).checked=view.value==='4';go()};$('reset').onclick=go;go()
 $('orbit').onclick=()=>mode(false);$('fly').onclick=()=>mode(true)
 $('plus').onclick=()=>rig.zoom(.72);$('minus').onclick=()=>rig.zoom(1/.72)
 $('north').onclick=rig.north
 for(const [btn,pop,other] of [['help','guide','panel'],['options','panel','guide']]){
   $(btn).onclick=()=>{$(pop).hidden=!$(pop).hidden;$(other).hidden=true}
 }
 function close(){$('panel').hidden=$('guide').hidden=true}
 renderer.domElement.onpointerdown=close
 addEventListener('keydown',e=>{if(e.key==='Escape'){close();mode(false)}})
 function resize(){
   renderer.setPixelRatio(Math.min(devicePixelRatio,[1,1.45,2][quality.selectedIndex]))
   renderer.setSize(innerWidth,innerHeight)
   cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 quality.onchange=resize;addEventListener('resize',resize);resize()
 let woods:Awaited<ReturnType<typeof woodland>>|undefined
 let town:T.Group|undefined
 let layers=0
 function unavailable(id:string,error:unknown){
   console.warn(id,error)
   const input=$(id) as HTMLInputElement
   input.disabled=true;input.checked=false
   input.parentElement?.append(' unavailable')
 }
 function extras(){
   const ready=meadows(scene,map.height,map.surface,cam,renderer.domElement,view=>{
     ski?.ui.clear();mode(false);rig.jump(view);choice('view').value='4';history.replaceState(null,'','#4')
     ;($('lifts') as HTMLInputElement).checked=true
   }).then(m=>{lifts=m;layers++;if(initialLift&&choice('view').value==='4')m.show(Number(initialLift[1]),true)}).catch(e=>unavailable('lifts',e))
   woodland(map.height,map.local.crown).then(w=>{woods=w;scene.add(w.trees);layers++}).catch(e=>unavailable('forest',e))
   buildings().then(b=>{town=b;scene.add(b);layers++}).catch(e=>unavailable('buildings',e))
   resorts(lab,map.surface,renderer.domElement,cam,views,(v,i)=>{
     if(i!==4)lab.close();lifts?.hide();mode(false);view.value=String(i);rig.travel(v)
     history.replaceState(null,'',v[0]==='Meadows'?'#meadows':'#'+i)
   },i=>void ready.then(()=>lifts?.show(i,true)),()=>!!lifts?.riding).then(r=>{
     ski=r;scene.add(r.overlay);layers++
     $('analyze').removeAttribute('disabled')
     if(hash==='#analysis'&&view.value==='4')void lab.open()
     ;($('explore') as HTMLButtonElement).disabled=false
     if(view.value==='4'&&!initialLift){if(autoMap)($('trails') as HTMLInputElement).checked=true;r.ui.initial(hash)}
   }).catch(e=>unavailable('trails',e))
 }
 window.addEventListener('liftselect',()=>{lab.close();ski?.ui.clear()})
 const peak=new T.Vector3(1,map.height(1,-4089),-4089)
 let t=performance.now(),prev='',grid=''
 const fmt=(h:number)=>Math.round(h*(checked('feet')?3.28084:1)).toLocaleString('en-US')+(checked('feet')?' ft':' m')
 function frame(now:number){
   requestAnimationFrame(frame)
   if(!lifts?.riding)rig.step(Math.min(.1,(now-t)/1000));t=now
   const p=cam.position,q=quality.selectedIndex
   map.local.select(p,lifts?.riding?p:rig.focus(),q)
   const cell=[Math.round(p.x/300),Math.round(p.z/300),q,map.local.revision].join()
   if(grid!==cell){map.update(p,q);if(!lifts?.riding)rig.align();grid=cell}
   const moving=lifts?.frame(now,map.local.revision,checked('lifts'),checked('buildings'))
   lab.select(ski?.ui.selected)
   const key=[lab.version,ski?.ui.version,checked("lifts"),layers,checked('buildings'),checked('trails'),map.local.revision,...p.toArray().map(n=>n.toFixed(3)),...cam.quaternion.toArray().map(n=>n.toFixed(6)),q,innerWidth,innerHeight,checked('pin'),checked('forest'),checked('feet')].join()
   if(key===prev&&!moving)return
   prev=key
   if(woods)woods.trees.visible=checked('forest')&&p.y-map.surface(p.x,p.z)<1350
   if(woods?.trees.visible)woods.update(p,q,map.local.revision,lifts?.cleared)
   if(town)town.visible=checked('buildings')
   ski?.show(checked('trails'),cam,grid)
   $('legend').hidden=!checked('trails')
   map.shadows(renderer,scene,lifts?.riding?p:rig.focus(),lifts?.active&&q>0?[checked('buildings'),checked('lifts')].join():'')
   draw(key,!!moving&&!lifts?.riding)
   $('alt').textContent=fmt(p.y);$('agl').textContent=fmt(p.y-map.surface(p.x,p.z))+' above ground'
   $('loc').textContent='10T  '+Math.round(602112+p.x)+' E  '+Math.round(5021184-p.z)+' N'
   const a=peak.clone().project(cam)
   $('summit').hidden=!checked('pin')||a.z>1||a.z<0||Math.abs(a.x)>.78||a.y>.56||a.y<-.75
   $('summit').style.left=(a.x+1)*50+'%';$('summit').style.top=(1-a.y)*50+'%'
   $('summit').querySelector('em')!.textContent=fmt(3427.037)

   $('north').querySelector('svg')!.style.transform='rotate('+(lifts?.riding?cam.rotation.y:rig.bearing())+'rad)'
   if(!$('loading').hidden){$('loading').hidden=true;document.getElementById('preview')?.remove()}
 }
 frame(t)
 requestAnimationFrame(extras)
}
init().catch(e=>{$('loading').firstElementChild!.textContent='Terrain unavailable. Check WebGL 2 and reload. '+e.message;console.error(e)})
