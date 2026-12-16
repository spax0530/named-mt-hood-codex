import * as T from 'three'
import {haul,type Ground,type Lift} from './ropeway'
import {carrier,hardware} from './equipment'
import {finish,v} from './model'
import {campus,pavement} from './meadows'
import type {View} from './camera'
const el=(id:string)=>document.getElementById(id)!
function dispose(root:T.Object3D){
 root.traverse(obj=>{
   if(obj instanceof T.Mesh){
     obj.geometry.dispose()
     if(obj.material!==finish){obj.material.map?.dispose();obj.material.dispose()}
     if(obj instanceof T.InstancedMesh)obj.dispose()
   }
 })
 root.removeFromParent()
}
function build(l:Lift,ground:Ground){
 const track=haul(l,ground),group=hardware(l,track,ground)
 const batches=[false,true].map(near=>{
   const mesh=new T.InstancedMesh(carrier(l,near),finish,track.count)
   mesh.layers.set(1);mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.add(mesh);return mesh
 })
 const matrix=new T.Matrix4()
 function animate(time:number,eye:T.Vector3){
   for(const b of batches)b.count=0
   for(let i=0;i<track.count;i++){
     const {p,angle}=track.at(time+i*track.period/track.count),d=p.distanceTo(eye)
     if(d>2350)continue
     const b=batches[d<165?1:0]
     b.setMatrixAt(b.count++,matrix.makeRotationY(angle).setPosition(p))
   }
   for(const b of batches)b.instanceMatrix.needsUpdate=true
 }
 return {l,track,group,animate}
}
export async function meadows(scene:T.Scene,ground:Ground,surface:Ground,cam:T.PerspectiveCamera,canvas:HTMLCanvasElement,jump:(view:View)=>void){
 const [data,area]=await Promise.all(['lifts','meadows'].map(n=>fetch('./data/'+n+'.json').then(r=>r.json())))
 const lines:Lift[]=data.lines
 const corridor=lines.map(l=>{
   const [x,z]=l.path[0],[a,b]=l.path[l.path.length-1],dx=a-x,dz=b-z
   return (u:number,w:number)=>{
     const k=T.MathUtils.clamp(((u-x)*dx+(w-z)*dz)/(dx*dx+dz*dz),0,1)
     const d=(x+dx*k-u)**2+(z+dz*k-w)**2
     return d<(k<.025||k>.975?135:42)
   }
 })
 const cleared=(x:number,z:number)=>x>1000&&x<4400&&z>-1500&&z<1240&&corridor.some(inLine=>inLine(x,z))
 const pick=el('chooseLift') as HTMLSelectElement,rate=el('rate') as HTMLSelectElement
 let fleet:ReturnType<typeof build>[]=[],base:T.Group|undefined,lots:T.Mesh|undefined
 let nearby=false,rev=-1,selected=-1,ride=-1,time=0,clock=performance.now(),phase=0
 const card=el('liftInfo'),button=el('ride')
 const sun=new T.DirectionalLight(0xfff2d8,2.25);sun.position.set(-1,.5,.5)
 const sky=new T.HemisphereLight(0xe3eeff,0xadbfd1,1.92)
 sun.layers.enable(1);sky.layers.enable(1);scene.add(sun,sky)
 lines.forEach((l,i)=>pick.add(new Option(l.name,String(i))))
 function leave(){ride=-1;button.textContent='Ride uphill';card.classList.remove('riding')}
 function hide(){if(location.hash.startsWith('#lift-'))history.replaceState(null,'','#4');leave();card.hidden=true;pick.value='';selected=-1}
 function show(i:number,move=false){
   if(i<0)return hide()
   window.dispatchEvent(new Event('liftselect'))
   leave();selected=i;pick.value=String(i);card.hidden=false
   const l=lines[i],extra=l.towers-l.path.length+2
   const [x,z]=l.path[0],[u,w]=l.path[1]
   if(move)jump([l.name,x,z,40,180+Math.atan2(u-x,z-w)*180/Math.PI-58,10,ground(x,z)+3])
   if(move)history.replaceState(null,'','#lift-'+i)
   el('liftName').textContent=l.name
   el('make').textContent=[l.year,l.manufacturer,l.model].filter(Boolean).join(' · ')
   el('stats').textContent=[l.capacity+' seats · '+l.type+' grip',l.riseFt.toLocaleString()+' ft rise · '+(l.lengthFt?l.lengthFt.toLocaleString()+' ft line':'length unknown'),(l.lineSpeedMps?l.lineSpeedMps.toFixed(2)+' m/s':'Speed estimated')+' · '+(l.ridersPerHour?l.ridersPerHour.toLocaleString()+' riders/h':'capacity unknown'),l.towers+' towers · '+extra+' positions estimated'].join('\n')
   ;(el('refPhoto') as HTMLAnchorElement).href=l.photo
 }
 pick.onchange=()=>{if(pick.value!=='')show(Number(pick.value),true);else hide();pick.blur()}
 el('closeLift').onclick=hide
 button.onclick=()=>{
   if(ride>=0){leave();return}
   const line=fleet[selected]
   if(!line)return
   ride=selected
   const interval=line.track.period/line.track.count
   phase=Math.ceil((14-time)/interval)*interval
   button.textContent='Leave chair';card.classList.add('riding');button.blur()
 }
 window.addEventListener('keydown',e=>{if(e.code==='Escape')hide()})
 let down=[0,0]
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',e=>{
   if(ride>=0||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||e.button!==0)return
   const ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam)
   ray.layers.enable(1)
   const hit=ray.intersectObjects(fleet.filter(f=>f.group.visible).map(f=>f.group),true)[0]
   if(!hit)return
   let root=hit.object
   while(root.parent&&root.parent!==scene)root=root.parent
   const i=fleet.findIndex(f=>f.group===root)
   if(i>=0){e.preventDefault();show(i)}
 })
 function frame(now:number,revision:number,enabled:boolean,buildings:boolean){
   time+=Math.max(0,now-clock)*Number(rate.value)/1000;clock=now
   const near=(cam.position.y<3050&&Math.hypot(cam.position.x-2600,cam.position.z-100)<3600)||ride>=0
   nearby=near
   if(!near){
     if(base)base.visible=false
     if(lots)lots.visible=false
     for(const f of fleet)f.group.visible=false
     return false
   }
   if(rev!==revision){
     rev=revision
     if(base)dispose(base)
     if(lots)dispose(lots)
     for(const f of fleet)dispose(f.group)
     base=campus(area,ground);lots=pavement(area,surface)
     fleet=lines.map(l=>build(l,ground))
     base.traverse(o=>o.layers.enable(2))
     for(const f of fleet)f.group.traverse(o=>{if(!(o instanceof T.InstancedMesh))o.layers.enable(2)})
     scene.add(base,lots,...fleet.map(f=>f.group))
   }
   if(base)base.visible=buildings
   if(lots)lots.visible=buildings
   if(!enabled&&ride>=0)leave()
   if(ride>=0){
     const line=fleet[ride].track,{p,angle}=line.at(((time+phase)%line.period+line.period)%line.period)
     cam.position.copy(p).add(v(.2,-1.55,.23).applyAxisAngle(v(0,1,0),angle))
     cam.position.y=Math.max(cam.position.y,surface(cam.position.x,cam.position.z)+3)
     cam.rotation.set(.105,angle+Math.PI,0,'YXZ');cam.updateMatrixWorld()
   }
   let running=false
   for(const f of fleet){
     f.group.visible=enabled&&f.track.posts.some(pt=>pt.distanceTo(cam.position)<2600)
     if(f.group.visible){running=true;f.animate(time,cam.position)}
   }
   return running&&Number(rate.value)>0
 }
 return {frame,hide,leave,cleared,show,get active(){return !!base&&nearby},get riding(){return ride>=0}}
}
