import * as T from 'three'
export type View=[string,number,number,number,number,number,number?]
const rad=Math.PI/180, clamp=T.MathUtils.clamp, edge=16380
const keysFor=[
 ['KeyW','ArrowUp'],['KeyS','ArrowDown'],['KeyA','ArrowLeft'],['KeyD','ArrowRight'],
 ['KeyQ'],['KeyE'],['KeyR'],['KeyF'],['KeyZ','Equal','NumpadAdd'],['KeyX','Minus','NumpadSubtract']
]
const accepted=new Set([...keysFor.flat(),'KeyN','ShiftLeft','ShiftRight'])
export function cameraRig(canvas:HTMLCanvasElement,ground:(x:number,z:number)=>number){
 const eye=new T.PerspectiveCamera(42,1,.25,110000)
 const target=new T.Vector3(),offset=new T.Vector3()
 const keys=new Set<string>(),velocity=[0,0,0,0,0]
 let yaw=0,fly=false,boost=1
 const pointers=new Map<number,T.Vector2>()
 let flight:((now:number)=>boolean)|undefined
 function stop(){
   flight=undefined
   keys.clear();velocity.fill(0);boost=1;pointers.clear()
 }
 function align(){
   target.x=clamp(target.x,-edge,edge);target.z=clamp(target.z,-edge,edge)
   target.y=ground(target.x,target.z)
   eye.position.addVectors(target,offset)
   const p=eye.position
   p.y=Math.max(p.y,ground(p.x,p.z)+3)
   offset.subVectors(p,target)
   // Explicit yaw keeps the bearing stable at a vertical view.
   eye.rotation.set(-Math.atan2(offset.y,Math.hypot(offset.x,offset.z)),yaw,0,'YXZ')
   eye.updateMatrixWorld()
 }
 function rotate(turn:number,tilt:number){
   yaw+=turn
   const angle=clamp(Math.atan2(offset.y,Math.hypot(offset.x,offset.z))+tilt,-14*rad,Math.PI/2)
   const r=offset.length(),h=r*Math.cos(angle)
   offset.set(h*Math.sin(yaw),r*Math.sin(angle),h*Math.cos(yaw))
   align()
 }
 function pan(right:number,forward:number){
   const p=eye.position,above=p.y-ground(p.x,p.z)
   const s=Math.sin(yaw),c=Math.cos(yaw)
   target.x=clamp(target.x+c*right-s*forward,-edge,edge)
   target.z=clamp(target.z-s*right-c*forward,-edge,edge)
   const y=ground(target.x+offset.x,target.z+offset.z)+above
   offset.y=Math.max(y-ground(target.x,target.z),-Math.tan(14*rad)*Math.hypot(offset.x,offset.z))
   align()
 }
 function zoom(factor:number){flight=undefined;
   // Stop at the first clearance constraint along this ray. Never pivot a keyboard zoom.
   const r=offset.length(),k=clamp(r*factor,2,60000)/r
   const safe=(t:number)=>target.y+offset.y*t>=ground(target.x+offset.x*t,target.z+offset.z*t)+3
   const steps=Math.min(160,Math.ceil(Math.abs(k-1)*r/3))
   let t=1
   for(let i=1;i<=steps;i++){
     let next=1+(k-1)*i/steps
     if(safe(next)){t=next;continue}
     for(let j=0;j<18;j++){const mid=(t+next)*.5;if(safe(mid))t=mid;else next=mid}
     break
   }
   offset.multiplyScalar(t);align()
 }
 function hit(dir:T.Vector3){
   const p=eye.position
   const above=(d:number)=>p.y+dir.y*d-ground(p.x+dir.x*d,p.z+dir.z*d)
   let a=0
   for(let i=0;i<1800&&a<90000;i++){
     let b=a+clamp(above(a)*.43,.3,220)
     if(above(b)<=0){
       for(let j=0;j<22;j++){const m=(a+b)/2;if(above(m)>0)a=m;else b=m}
       const point=p.clone().addScaledVector(dir,b)
       if(Math.max(Math.abs(point.x),Math.abs(point.z))<=edge)return point
       return
     }
     a=b
   }
 }
 function cursorZoom(f:number,x:number,y:number){
   const rect=canvas.getBoundingClientRect()
   const ray=new T.Vector3(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height,.5)
   const at=hit(ray.unproject(eye).sub(eye.position).normalize())
   const r=offset.length()
   zoom(f)
   if(!at)return
   target.lerp(at,1-offset.length()/r)
   align()
 }
 function jump([,x,z,r,a,e,aim]:View){
   stop();yaw=(180-a)*rad
   target.set(x,ground(x,z),z)
   const h=r*Math.cos(e*rad)
   offset.set(h*Math.sin(yaw),r*Math.sin(e*rad),h*Math.cos(yaw))
   const look=aim??(x===0&&r>4000?2350:target.y)
   if(look!==target.y){
     eye.position.set(x,look,z).add(offset)
     const point=hit(offset.clone().normalize().negate())
     if(point){target.copy(point);offset.subVectors(eye.position,target)}
     else offset.y+=look-target.y
   }
   align()
 }
 function travel(view:View){
   const from=target.clone(),startYaw=yaw,dist=offset.length(),pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z))
   jump(view)
   const to=target.clone(),endPitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z)),range=offset.length()
   const angle=Math.atan2(Math.sin(yaw-startYaw),Math.cos(yaw-startYaw))
   const start=performance.now(),arc=from.distanceTo(to)*.48
   flight=now=>{
     const t=clamp((now-start)/900,0,1),u=t*t*(3-2*t)
     target.lerpVectors(from,to,u);yaw=startYaw+angle*u
     const a=pitch+(endPitch-pitch)*u,r=dist+(range-dist)*u
     offset.set(Math.sin(yaw)*r*Math.cos(a),r*Math.sin(a)+4*u*(1-u)*arc,Math.cos(yaw)*r*Math.cos(a))
     align();return t<1
   }
   flight(start)
 }
 function north(){flight=undefined;velocity[2]=0;rotate(-yaw,0)}
 function mode(on:boolean){fly=on;stop()}
 const editing=()=>document.activeElement?.matches('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox]')
 window.addEventListener('keydown',e=>{
   if(!accepted.has(e.code)||editing()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
   if(!e.code.startsWith('Shift'))e.preventDefault()
   if(e.code==='KeyN'){north();return}
   flight=undefined;keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 document.addEventListener('focusin',()=>{if(editing())stop()})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   cursorZoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.04:e.deltaMode===2?.4:.0015),-.65,.65)),e.clientX,e.clientY)
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{
   flight=undefined;canvas.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
   canvas.addEventListener(event,e=>pointers.delete(e.pointerId))
 canvas.addEventListener('pointermove',e=>{
   const prev=pointers.get(e.pointerId)
   if(!prev)return
   const curr=new T.Vector2(e.clientX,e.clientY),dx=curr.x-prev.x,dy=curr.y-prev.y
   const other=[...pointers.values()].find(v=>v!==prev)
   const scale=offset.length()*2*Math.tan(21*rad)/canvas.clientHeight
   if(other){
     const mid=other.clone().lerp(curr,.5)
     cursorZoom(clamp(other.distanceTo(prev)/Math.max(1,other.distanceTo(curr)),.7,1.4),mid.x,mid.y)
     pan(-dx*scale*.5,dy*scale*.5)
   }else if((e.buttons&2)||e.shiftKey||fly)pan(-dx*scale,dy*scale)
   else rotate(-dx*.005,-dy*.005)
   prev.copy(curr)
 })
 function step(dt:number){
   if(flight&&!flight(performance.now()))flight=undefined
   align()
   const pressed=(i:number)=>Number(keysFor[i].some(k=>keys.has(k)))
   const want=[pressed(3)-pressed(2),pressed(0)-pressed(1),pressed(4)-pressed(5),pressed(7)-pressed(6),pressed(9)-pressed(8)]
   const speed=Math.max(1,Math.hypot(want[0],want[1]))
   want[0]/=speed;want[1]/=speed
   const ease=1-Math.exp(-dt*16)
   boost+=((keys.has('ShiftLeft')||keys.has('ShiftRight')?3:1)-boost)*ease
   for(let i=0;i<5;i++){
     velocity[i]+=(want[i]-velocity[i])*ease
     if(!want[i]&&Math.abs(velocity[i])<.003)velocity[i]=0
   }
   const [right,forward,turn,tilt,dolly]=velocity
   if(turn||tilt)rotate(turn*dt*90*rad,tilt*dt*45*rad)
   if(dolly)zoom(2**(dolly*dt))
   if(right||forward){
     const travel=offset.length()*.8*boost*dt
     pan(right*travel,forward*travel)
   }
 }
 return {eye,align,travel,jump,zoom,mode,step,north,focus:()=>target,bearing:()=>yaw}
}
