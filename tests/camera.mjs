import assert from 'node:assert/strict'
import {cameraRig} from '../src/camera.ts'
import {Vector3} from 'three'
globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
const canvas=new EventTarget()
canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:800})
let height=()=>0
const rig=cameraRig(canvas,(x,z)=>height(x,z))
const p=rig.eye.position,t=rig.focus()
const home=()=>rig.jump(['Test',0,0,100,180,45])
const key=(code,down=true)=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code}))
function run(n=60){
 for(let i=0;i<n;i++){
   rig.step(1/60)
   assert.ok(Math.abs(t.y-height(t.x,t.z))<1e-6)
   assert.ok(p.y>=height(p.x,p.z)+3-1e-6)
   assert.ok(rig.eye.getWorldDirection(new Vector3()).dot(t.clone().sub(p).normalize())>.999999)
 }
}
function press(code,n=60){key(code);run(n);key(code,false);run(30)}
home();press('KeyW');assert.ok(Math.abs(t.z+80)<.2)
home();press('ArrowRight');assert.ok(Math.abs(t.x-80)<.2)
home();press('KeyQ');assert.ok(Math.abs(rig.bearing()-Math.PI/2)<.01)
key('KeyN');assert.equal(rig.bearing(),0)
home();press('KeyE');assert.ok(p.x<-70)
home();press('KeyZ');assert.ok(Math.abs(p.distanceTo(t)-50)<.1)
press('Minus');assert.ok(Math.abs(p.distanceTo(t)-100)<.2)
home();press('KeyF',90);assert.ok(Math.hypot(p.x,p.z)<.001)
press('Equal',400);assert.ok(Math.abs(p.y-3)<.001)
press('KeyX',920);assert.ok(Math.abs(p.y-60000)<.01)
home();key('ShiftLeft');run(40);press('ArrowUp');assert.ok(Math.abs(t.z+240)<.5)
home();document.activeElement={matches:()=>true};press('KeyW');assert.equal(t.z,0)
document.activeElement=null;key('KeyW');run(15);window.dispatchEvent(new Event('blur'))
const stopped=p.clone();run();assert.ok(p.equals(stopped))
home();canvas.dispatchEvent(Object.assign(new Event('wheel'),{clientX:650,clientY:400,deltaMode:0,deltaY:-100}))
assert.ok(t.x>0)
height=(x,z)=>40*Math.sin(z/130)+12*Math.cos(x/30)
home();const agl=p.y-height(p.x,p.z)
press('KeyW');assert.ok(Math.abs(p.y-height(p.x,p.z)-agl)<1e-5)
key('KeyQ');key('KeyW');run(90);key('KeyR');run(140);key('KeyZ');run(300)
console.log('Camera checks passed')
