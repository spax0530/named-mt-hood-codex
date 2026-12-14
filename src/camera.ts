import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
export type View=[string,number,number,number,number,number,number?]
export function cameraRig(canvas:HTMLCanvasElement,ground:(x:number,z:number)=>number){
 const eye=new T.PerspectiveCamera(42,1,.6,75000)
 const orbit=new OrbitControls(eye,canvas)
 orbit.minDistance=6;orbit.maxDistance=21500;orbit.maxPolarAngle=1.78
 const keys=new Set<string>(),rot=new T.Euler(0,0,0,'YXZ')
 let flying=false
 const rad=Math.PI/180
 function mode(f:boolean){
   if(f===flying)return
   if(f)rot.setFromQuaternion(eye.quaternion,'YXZ')
   else{
     const d=eye.getWorldDirection(new T.Vector3())
     orbit.target.copy(eye.position).addScaledVector(d,Math.max(45,eye.position.y-ground(eye.position.x,eye.position.z))*1.3)
   }
   flying=f;orbit.enabled=!f
 }
 function jump([,x,z,r,a,e,aim]:View){
   mode(false)
   orbit.target.set(x,aim??(x===0&&r>4000?2350:ground(x,z)),z)
   eye.position.copy(orbit.target).add(new T.Vector3(Math.sin(a*rad)*Math.cos(e*rad),Math.sin(e*rad),-Math.cos(a*rad)*Math.cos(e*rad)).multiplyScalar(r))
   orbit.update()
 }
 function zoom(f:number){
   if(flying)eye.translateZ((f-1)*150)
   else eye.position.sub(orbit.target).multiplyScalar(f).add(orbit.target)
 }
 canvas.addEventListener('pointerdown',e=>{if(flying)canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{if(flying&&e.buttons){rot.y-=e.movementX*.004;rot.x=T.MathUtils.clamp(rot.x-e.movementY*.004,-1.53,1.53)}})
 canvas.addEventListener('wheel',e=>{if(flying)zoom(e.deltaY<0?.7:1.3)})
 window.addEventListener('keydown',e=>keys.add(e.code))
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>keys.clear())
 const axis=(a:string,b:string)=>+keys.has(a)-+keys.has(b)
 function step(dt:number){
   const p=eye.position
   if(flying){
     eye.quaternion.setFromEuler(rot)
     const v=new T.Vector3(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).applyQuaternion(eye.quaternion)
     v.y+=axis('KeyE','KeyQ')
     p.addScaledVector(v.normalize(),dt*(keys.has('ShiftLeft')?220:38))
   }else orbit.update()
   p.x=T.MathUtils.clamp(p.x,-16000,16000);p.z=T.MathUtils.clamp(p.z,-16000,16000)
   p.y=Math.max(p.y,ground(p.x,p.z)+5)
   eye.updateMatrixWorld()
 }
 function north(){
   if(flying)rot.y=0
   else{const delta=eye.position.clone().sub(orbit.target);eye.position.set(orbit.target.x,eye.position.y,orbit.target.z+Math.hypot(delta.x,delta.z))}
 }
 return {eye,jump,zoom,mode,step,north, focus:()=>flying?eye.position:orbit.target}
}
