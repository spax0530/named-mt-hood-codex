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
 const scene=new T.Scene()
 const [map,views]=await Promise.all([terrain(),fetch(file('views.json')).then(r=>r.json() as Promise<View[]>)])
 const rig=cameraRig(renderer.domElement,map.surface),cam=rig.eye
 scene.add(sky(),map.group)
 const hints=$('keys')
 hints.hidden=localStorage.getItem('hide-keys')==='yes'||innerWidth<760
 $('hideKeys').onclick=()=>{hints.hidden=true;localStorage.setItem('hide-keys','yes')}
 $('showKeys').onclick=()=>{hints.hidden=false;localStorage.removeItem('hide-keys');close()}
 const view=choice('view'),quality=choice('quality')
 views.forEach(([name],i)=>view.add(new Option(name,String(i))))
 const index=Number(location.hash.slice(1))
 view.selectedIndex=views[index]?index:0
 const mode=(fly:boolean)=>{
  rig.mode(fly);$('orbit').classList.toggle('active',!fly);$('fly').classList.toggle('active',fly)
 }
 function go(){mode(false);rig.jump(views[view.selectedIndex]);history.replaceState(null,'','#'+view.selectedIndex);view.blur()}
 view.onchange=go;$('reset').onclick=go;go()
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
 const [woods,town,ski]=await Promise.all([woodland(map.height,map.local.crown),buildings(),resorts(map.height)])
 scene.add(woods.trees,town,ski.overlay)
 const peak=new T.Vector3(1,map.height(1,-4089),-4089)
 let t=performance.now(),prev='',grid=''
 const fmt=(h:number)=>Math.round(h*(checked('feet')?3.28084:1)).toLocaleString('en-US')+(checked('feet')?' ft':' m')
 function frame(now:number){
   requestAnimationFrame(frame)
   rig.step(Math.min(.1,(now-t)/1000));t=now
   const p=cam.position,q=quality.selectedIndex
   map.local.select(p,rig.focus(),q)
   const key=[checked('buildings'),checked('trails'),map.local.revision,...p.toArray().map(n=>n.toFixed(3)),...cam.quaternion.toArray().map(n=>n.toFixed(6)),q,innerWidth,innerHeight,checked('pin'),checked('forest'),checked('feet')].join()
   if(key===prev)return
   prev=key
   const cell=[Math.round(p.x/300),Math.round(p.z/300),q,map.local.revision].join()
   if(grid!==cell){map.update(p,q);rig.align();grid=cell}
   woods.trees.visible=checked('forest')&&p.y-map.surface(p.x,p.z)<1800
   if(woods.trees.visible)woods.update(p,q,map.local.revision)
   town.visible=checked('buildings')
   ski.show(checked('trails'),cam,map.local.revision)
   $('legend').hidden=!checked('trails')
   renderer.render(scene,cam)
   $('alt').textContent=fmt(p.y);$('agl').textContent=fmt(p.y-map.surface(p.x,p.z))+' above ground'
   $('loc').textContent='10T  '+Math.round(602112+p.x)+' E  '+Math.round(5021184-p.z)+' N'
   const a=peak.clone().project(cam)
   $('summit').hidden=!checked('pin')||a.z>1||a.z<0||Math.abs(a.x)>.78||a.y>.56||a.y<-.75
   $('summit').style.left=(a.x+1)*50+'%';$('summit').style.top=(1-a.y)*50+'%'
   $('summit').querySelector('em')!.textContent=fmt(3427.037)

   $('north').querySelector('svg')!.style.transform='rotate('+rig.bearing()+'rad)'
   $('loading').hidden=true
 }
 frame(t)
}
init().catch(e=>{$('loading').textContent='Unable to load the terrain. Check WebGL 2 and reload. '+e.message;console.error(e)})
