import * as T from 'three'
import {Model,charcoal,steel,glass,snow,cedar,v,sign,finish} from './model'
import type {Point} from './model'
import type {Lift,Ground,haul} from './ropeway'
type Track=ReturnType<typeof haul>
const black=0x19222a,aluminum=0xd1d8d9,amber=0xf1b832
export function carrier(l:Lift,near:boolean){
 const m=new Model(),n=l.capacity,w=n*.505,half=w/2,metal=l.manufacturer==='Yan'?charcoal:aluminum
 const seat=l.name==='Buttercup'?0x455b68:0x22303c
 m.box(seat,0,-2.72,0,w,.115,.49)
 m.box(metal,0,-2.91,0,w+.09,.073,.09)
 if(!near){
   m.box(metal,0,-1.26,0,.09,2.56,.08)
   m.box(metal,0,-2.41,-.2,w,.14,.07)
   return m.build()
 }
 // Seat frame hangs vertically even on pitched spans.
 const bend=l.type==='detachable'?.34:.17
 const neck:Point[]=[[0,.05,0],[bend*.74,-.23,0],[bend,-.62,0],[bend*.7,-.87,0],[0,-1.01,0]]
 for(let i=1;i<neck.length;i++)m.rod(metal,neck[i-1],neck[i],.052)
 m.box(charcoal,0,.04,0,.18,.14,l.type==='detachable'?.69:.25)
 if(l.type==='detachable')for(const z of [-.26,.26])m.rod(black,[-.19,.13,z],[.19,.13,z],.086)
 m.rod(metal,[-half,-1.04,0],[half,-1.04,0],.045)
 for(const s of [-1,1]){
   const x=s*(half+.052)
   m.rod(metal,[s*half,-1.04,0],[x,-1.25,.02],.043)
   m.rod(metal,[x,-1.25,.02],[x,-2.87,-.16],.042)
   m.rod(metal,[x,-2.85,-.19],[x,-2.85,.22],.035)
   m.rod(metal,[x,-2.36,-.15],[x,-2.36,.22],.036)
   m.rod(metal,[x,-2.36,.22],[x,-2.85,.22],.03)
 }
 for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.505
   m.box(seat,x,-2.63,0,.481,.092,.51)
   m.box(metal,x,-2.46,-.235,.035,.53,.045)
 }
 for(const h of [-2.18,-2.32,-2.46])m.box(n===6?steel:metal,0,h,-.24,w,.095,.056)
 if(n>=4){
   for(const x of [-half,half])m.rod(charcoal,[x,-2.13,-.2],[x,-1.49,.15],.027)
   m.rod(charcoal,[-half,-1.49,.15],[half,-1.49,.15],.034)
   for(let i=0;i<n;i++)m.box(black,(i-(n-1)/2)*.505,-1.49,.15,.33,.083,.078)
 }
 m.box(black,0,-1.08,.058,.22,.14,.035)
 return m.build()
}
function tower(m:Model,p:T.Vector3,line:Track,l:Lift,ground:Ground,i:number){
 m.place(p.x,p.y,p.z,line.yaw)
 const h=p.y-ground(p.x,p.z),c=['Yan','Riblet','Doppelmayr'].includes(l.manufacturer)||l.year===1998?charcoal:steel
 const w=line.width
 m.box(0x8b9291,0,-h-.55,0,1.5,2.2,1.5)
 m.rod(c,[0,-h,0],[0,.52,0],line.fast?.39:.27)
 m.box(c,0,.48,0,w*2+1.15,.29,.46)
 for(const s of [-1,1]){
   const x=w*s
   m.rod(c,[0,-1.45,0],[x*.87,.46,0],.087,false)
   m.box(steel,x,.28,0,.22,.18,2.6)
   for(const z of [-.94,-.32,.32,.94]){
     m.rod(black,[x-.11,.157,z],[x+.11,.157,z],.151)
   }
   m.box(steel,x-s*.54,.58,0,.54,.065,3.1)
   m.rod(c,[x-s*.81,.52,-1.45],[x-s*.81,1.44,-1.45],.034,false)
   m.rod(c,[x-s*.81,1.44,-1.45],[x-s*.81,1.44,1.45],.034,false)
   m.rod(c,[x-s*.81,1.44,1.45],[x-s*.81,.52,1.45],.034,false)
 }
 if(l.year>=1993){
   for(const s of [-1,1])m.rod(c,[s*1.7,.55,0],[s*1.32,2,0],.065,false)
   m.box(c,0,2,0,3.6,.15,.15)
 }
 for(const x of [-.19,.19])m.box(steel,x,-h/2,-.43,.04,h,.04)
 for(let j=.4;j<h;j+=.38)m.box(steel,0,-j,-.43,.42,.037,.04)
 m.box(amber,0,-.75,-.48,.42,.36,.04)
 if(l.name==='Mt. Hood Express'&&i%3===0)m.box(0xe4e4d2,0,2.4,0,.85,.56,.2,-.38)
}
function station(m:Model,group:T.Group,l:Lift,line:Track,upper:boolean,ground:Ground){
 const p=upper?line.end:line.start,a=line.yaw+(upper?Math.PI:0)
 const {width:w,fast}=line
 m.place(p.x,p.y,p.z,a)
 const drive=l.name==='Daisy'||l.name==='Easy Rider'
 const depth=l.capacity===6?21:l.name==='Stadium Express'?16:18
 const half=w+1.12
 const rail=l.name==='Shooting Star Express'?charcoal:aluminum
 const ring=(c:number,y:number,r:number)=>{
   for(let i=0;i<24;i++){
     const t=i*Math.PI/12,b=t+Math.PI/12
     m.rod(c,[Math.cos(t)*r,y,Math.sin(t)*r],[Math.cos(b)*r,y,Math.sin(b)*r],.102,false)
   }
 }
 ring(charcoal,.14,w)
 for(let i=0;i<10;i++)m.rod(steel,[0,.14,0],[w*Math.cos(i*.628),.14,w*Math.sin(i*.628)],.074,false)
 m.rod(steel,[0,-5,0],[0,.87,0],.53)
 // Tie the level loading pad into the slope, including downhill approaches.
 const bottom=(x:number,z:number)=>{
   const pos=v(x,0,z).applyMatrix4(m.anchor)
   return ground(pos.x,pos.z)-p.y-1.2
 }
 const corner=(i:number,r:number):Point=>{
   const x=(i%4===0||i%4===3?-1:1)*(w+1+r),z=(i%4<2?-1:1)*(w+1+r)
   return [x,r?Math.min(-2.98,bottom(x,z)):-3.12,z]
 }
 for(let i=0;i<4;i++)m.face(0xe0ecf6,corner(i,0),corner(i+1,0),corner(i+1,5),corner(i,5))
 m.box(snow,0,-3.18,0,w*2+2,.14,w*2+2)
 if(fast){
   m.rod(steel,[0,-5,8],[0,.4,10],.55)
   m.box(rail,0,.85,6,half*2,1.24,depth)
   if(l.year===2023){
     // Parallel storage rail visible beside the six-pack.
     if(!upper){
       for(let k=0;k<8;k++){
         m.rod(steel,[-half-.4,.39,2+k*1.44],[-half-14,.39,2+k*1.44],.084,false)
       }
       for(let k=0;k<3;k++){
         m.rod(steel,[-half-13,bottom(-half-13,2+k*5),2+k*5],[-half-13,.41,2+k*5],.15)
         m.rod(steel,[-half-13,-1,2+k*5],[-half-10,.39,2+k*5],.075)
       }
       m.box(steel,-half-13,.21,7,.32,.21,11)
     }
   }
   if(l.year===1995||l.year===1998)ring(steel,.48,w+.53)
   if(l.year===2004&&upper)m.box(steel,0,1,6,half*2+.17,.26,depth+.1)
   const rise=l.year>=2011?1.95:1.43
   for(let j=0;j<16;j++){
     const shape=(k:number,z:number):Point=>[half*Math.cos(k*Math.PI/16),1.47+rise*Math.sin(k*Math.PI/16),z]
     const front=depth/2+6,back=6-depth/2
     const tint=l.year===1998?0x283038:l.year===2023?0x475561:glass
     m.face(j>4&&j<11?snow:tint,shape(j,back),shape(j+1,back),shape(j+1,front),shape(j,front))
     for(const z of [front,back])m.face(tint,[0,1.47,z],shape(j,z),shape(j+1,z))
     for(let z=back;z<=front;z+=1.45)m.rod(steel,shape(j,z),shape(j+1,z),.034,false)
   }
   const z=6-depth/2-.025
   for(let i=-3;i<=3;i++){
     const x=i*half/4,h=rise*Math.sqrt(1-(x/half)**2)
     m.box(steel,x,1.47+h/2,z,.068,h,.11)
   }
   m.box(steel,0,1.47,z,half*2,.095,.13)
   m.box(steel,0,.74,z,half*2,.045,.13)
   for(const s of [-1,1]){
     m.box(steel,s*w,-.08,9,.14,.12,13)
     const x=s*(half+.035)
     const pos=v(x,.86,5).applyMatrix4(m.anchor)
     sign(group,l.name,pos,a+s*Math.PI/2,Math.min(depth-1,11.8),.98,true)
   }
 }else if(upper&&l.name==='Heather Canyon')m.box(charcoal,0,1.15,0,4,2.05,5)
 else if(upper&&l.name==='Buttercup')m.box(aluminum,0,1.22,0,5.7,1.94,6.7)
 else if(upper&&drive)for(const x of [-1,1])m.rod(charcoal,[0,.51,0],[x*2,-4.4,-4],.13)
 if(!upper&&drive){
   const f=l.name==='Easy Rider'
   for(const s of [-1,1]){
     if(f)m.box(0x85909b,s*3,.4,-2,.24,11,12,0,0,s*.55)
     else m.box(0xaaa89f,5*s,.5,-3,.24,9,13)
   }
   if(!f)m.box(snow,0,5.1,-3,10.5,.38,13.5)
   m.box(0x817d74,0,1,-8,10,9,.25)
 }
 const hut=w+3.8
 const foot=Math.min(-4.8,bottom(hut,2))
 m.box(cedar,hut,(foot-.18)/2,2,2.8,-foot-.18,3.2)
 m.box(charcoal,hut,-2.34,.37,1,2.42,.14)
 m.box(glass,hut,-1.12,2,2.86,1.04,3.24)
 for(const x of [-1.4,0,1.4])m.box(cedar,hut+x,-1.12,2,.11,1.1,3.29)
 m.box(0x67422e,hut,-.39,2,3.33,.24,3.8)
 m.box(glass,hut,-1.12,2,2.86,1.04,3.24)
 m.box(snow,hut,-.13,2,3.4,.34,3.9)
 if(!upper&&l.name==='Buttercup')m.box(charcoal,w,-3.14,-4,2.6,.48,6)
}
export function hardware(l:Lift,line:Track,ground:Ground){
 const group=new T.Group(),m=new Model()
 line.posts.slice(1,-1).forEach((p,i)=>tower(m,p,line,l,ground,i))
 for(const upper of [false,true])station(m,group,l,line,upper,ground)
 m.place()
 for(let i=1;i<line.points.length;i++){
   const a=line.points[i-1],b=line.points[i]
   m.rod(black,[a.x,a.y,a.z],[b.x,b.y,b.z],.045,false)
 }
 group.add(new T.Mesh(m.build(),finish))
 return group
}
