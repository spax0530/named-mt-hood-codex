import * as T from 'three'
import {Model,glass,steel,cedar,snow,charcoal,finish,v,sign,type Point} from './model'
import type {Ground} from './ropeway'
type XY=[number,number]
type Site=[number,string,XY[]]
type District={sites:Site[],lots:Site[],roads:XY[][]}
const roof=0x68757e,stone=0x88867f
function footprint(m:Model,p:XY[],top:(x:number,z:number)=>number,color:number){
 const faces=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])
 for(const [a,b,c] of faces){
   const corner=(i:number):Point=>[p[i][0],top(...p[i]),p[i][1]]
   m.face(color,corner(a),corner(b),corner(c))
 }
}
const south=119274422,north=119274420,sahale=966329769
export function campus(data:District,ground:Ground){
 const m=new Model(),group=new T.Group()
 for(const [id,name,p] of data.sites){
   const x=p.reduce((a,b)=>a+b[0],0)/p.length,z=p.reduce((a,b)=>a+b[1],0)/p.length
   const base=ground(x,z),main=[south,north,sahale].includes(id),shed=[119274857,119274858].includes(id)
   const floors=main?2:1
   const top=({[south]:1651.1,[north]:1649,[sahale]:1647.8} as Record<number,number>)[id]??base+(shed?10:id===368564727?6.2:id===368564730?7:5.1)
   const height=(u:number,w:number)=>top+(id===sahale?.044*(w-z)-.026*(u-x):id===north?.03*(w-z):0)
   const wall=shed?0xa7a49b:main?0xb4b0a7:name?0x8f7056:0x797669
   m.place()
   footprint(m,p,height,snow)
   const eave=id===sahale?2.45:main?.76:.32

   for(let i=0;i<p.length;i++){
     const [u,w]=p[i],[a,b]=p[(i+1)%p.length],h=height(u,w),k=height(a,b),len=Math.hypot(u-a,w-b)
     const angle=Math.atan2(w-b,a-u)
     const low=Math.min(base,ground(a,b),ground(u,w))-5
     m.place()
     if(!shed||len>26){
       m.face(wall,[u,low,w],[a,low,b],[a,k,b],[u,h,w])
     }
     m.place((u+a)/2,(h+k)/2,(w+b)/2,angle)
     const tilt=Math.atan2(k-h,len)
     m.box(cedar,0,-.51,0,len+.12,.32,eave*2,0,0,tilt)
     m.box(roof,0,-.27,0,len+.22,.25,eave*2+.08,0,0,tilt)
     m.box(snow,0,-.04,0,len+.24,.25,eave*2+.13,0,0,tilt)
     if(len<3||shed)continue
     const bay=id===sahale?2.2:main?3.5:4.1,count=Math.max(1,Math.floor(len/bay))
     for(let j=0;j<count;j++){
       const width=len/count,dx=(j+.5)*width-len/2,dy=dx*Math.tan(tilt)
       if(id===sahale&&(i===0||i===1)){
         // The parking facade has solid lower bays, a projecting entrance and a clock.
         const opaque=i===1||dx>6||dx< -20
         const panel=opaque?0xbab6aa:0xb0a899
         m.box(panel,dx,dy-8.8,0,width-.03,opaque?11.5:10,.35)
         if(opaque||dx< -5){
           m.box(0x546576,dx,dy-2.25,-.21,width-.1,2.85,.1)
           for(const y of [-1.27,-2.35,-3.5])m.box(steel,dx,dy+y,-.31,width,.065,.09)
           m.box(charcoal,dx-width*.5,dy-2.23,-.23,.095,3.12,.14)
         }
         if(i===0&&dx< -4&&dx> -20){
           m.box(0x526879,dx,dy-6.2,-.41,width-.05,11.35,.16)
           m.box(0x463b36,dx-width*.5,dy-6.2,-.58,.15,11.4,.18)
           for(let level=0;level<9;level++)m.box(0xc5c4b7,dx,dy-1.3-level*1.26,-.6,width,.069,.08)
           if(dx< -10){
             m.box(cedar,dx,-9.6,-.7,width,3.6,.25)
             m.box(glass,dx,-9.7,-.86,width-.24,3.1,.13)
             m.box(steel,dx,-9.7,-.96,.075,3.2,.08)
           }
           continue
         }
         if(opaque||dx> -6){
           m.box(0x8f887d,dx-width*.5,dy-8.4,-.21,.05,9.5,.068)
           if(dx>12&&dx<17)for(let row=0;row<13;row++)m.box(roof,dx,dy-5-row*.19,-.21,width,.12,.15)
           continue
         }
       }
       if(main){
         m.box(0x494943,dx,-10.92,0,width*.9,3.5,.55)
         m.box(glass,dx,-10.85,0,width*.8,3.13,.6)
         m.box(steel,dx,-10.84,0,.07,3.2,.63)
         m.box(steel,dx,-9.71,0,width*.86,.06,.68)
         if(id===sahale&&j%4===0)m.box(cedar,dx,-10.97,0,width*.95,3.42,.72)
       }
       if(main)m.box(id===sahale?0x594839:charcoal,dx-width*.5,dy-5,0,.21,9,.34)
       for(let floor=0;floor<floors;floor++){
         const cy=dy-2.94-floor*4.38
         const full=id===sahale&&len>13
         const ww=width*(full?.94:main?.8:.53),wh=full?3.94:main?2.72:1.6
         m.box(charcoal,dx,cy,0,ww+.11,wh+.12,.15)
         m.box((j+floor)%5===3&&main?0x987552:glass,dx,cy,0,ww,wh,.19)
         m.box(steel,dx,cy,0,ww,.064,.22)
         m.box(steel,dx,cy,0,.058,wh,.226)
         if(full)m.box(0xd0a76f,dx,cy+1.6,0,ww,.1,.225)
       }
     }
     if(id===sahale&&i===0){
       m.rod(charcoal,[1,-5,-.25],[1,-5,-.58],1.15)
       m.rod(snow,[1,-5,-.59],[1,-5,-.63],.96)
       m.rod(charcoal,[1,-5,-.7],[.57,-4.32,-.7],.06)
       m.rod(charcoal,[1,-5,-.7],[1.46,-4.82,-.7],.065)
       sign(group,'SAHALE',v(1,-7,-.37).applyMatrix4(m.anchor),angle+Math.PI,6,.92)
       m.box(cedar,-14,-7.46,-1.88,9,.36,4.3)
       m.box(snow,-14,-7.16,-1.88,9.17,.3,4.46)
       for(const dx of [-18,-10])m.box(charcoal,dx,-10.7,-3.73,.18,6.6,.18)
       sign(group,'RENTALS',v(-14,-7.42,-4.2).applyMatrix4(m.anchor),angle+Math.PI,5,.72)
       for(let k=0;k<7;k++)m.box(0xaca79f,-14,-11.32-k*.14,-1.25-k*.68,8.4,.62,1.5)
     }
     if(main&&len>12&&id!==sahale){
       m.box(stone,0,-11,0,len,4.3,.4)
       m.box(charcoal,0,-5.05,0,len,.2,.4)
     }

   }
   m.place()
   if(id===south){
     m.place(2466,1651,510,.492)
     for(let j=-3;j<=3;j++){m.box(roof,j*4,.62,0,2.6,1.6,2.9);m.box(snow,j*4,1.46,0,2.74,.17,3)}
     m.box(0x72583c,-1,-10,-26,53,.75,12)
     for(let i=-26;i<=24;i+=2)m.box(charcoal,i,-9,-31,.09,1.45,.09)
     m.box(charcoal,-1,-8.38,-31,52,.078,.08)
     sign(group,'SOUTH LODGE',v(0,-5.28,18.93).applyMatrix4(m.anchor),.492,9,1.1)
   }
   if(id===sahale){
     m.place(2474,1637.6,570,.48)
     // Projecting timber canopy, glazed entrance and covered bridge to South Lodge.

     m.box(glass,6,5.46,-29,5.6,3.5,19)
     for(let j=-36;j<=-20;j+=2)m.box(steel,6,5.46,j,5.76,3.5,.09)
     m.box(cedar,6,3.72,-29,5.86,.41,19)
     for(let j=-22;j<=18;j+=5)m.box(0x734c31,-12,5,j,.36,11,.4)
     m.box(snow,6,7.44,-29,6,.5,19)

   }
   if(id===north){
     m.place(2525,1637,497,.49)
     m.box(roof,1,4,10,18,.6,10);m.box(snow,1,4.4,10,18,.24,10)
     for(const x of [-7,0,9])m.box(charcoal,x,.15,14,.3,8,.3)
     sign(group,'NORTH LODGE',v(1,4.05,15.06).applyMatrix4(m.anchor),.49,10,1)
   }
   if(id===368564731){
     m.place(x,top,z,-.67)
     m.box(0xbd302b,0,.22,0,4,.14,1.1);m.box(0xbd302b,0,.23,0,1.1,.14,4)
   }
 }
 group.add(new T.Mesh(m.build(),finish))
 return group
}
// Subdivide pavement to follow the rendered terrain at the lot perimeter and on access grades.
export function pavement(data:District,ground:Ground){
 const m=new Model()
 function tri(a:XY,b:XY,c:XY,shade:number):void{
   const d=(p:XY,q:XY)=>Math.hypot(p[0]-q[0],p[1]-q[1]),mid=(p:XY,q:XY):XY=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
   const ab=d(a,b),bc=d(b,c),ca=d(c,a),len=Math.max(ab,bc,ca)
   if(len>8){
     if(len===bc&&bc>ab)return tri(b,c,a,shade)
     if(len===ca&&ca>ab)return tri(c,a,b,shade)
     const v=mid(a,b);tri(a,v,c,shade);tri(v,b,c,shade);return
   }
   const pos=([x,z]:XY):Point=>[x,ground(x,z)+.11,z]
   m.face(shade,pos(a),pos(b),pos(c))
 }
 for(const [,,p] of data.lots){
   const faces=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])
   for(const [a,b,c] of faces)tri(p[a],p[b],p[c],0x929ba4)
 }
 for(const road of data.roads)for(let i=1;i<road.length;i++){
   const [x,z]=road[i-1],[u,w]=road[i],d=Math.hypot(u-x,w-z)
   if(!d||d>650)continue
   const dx=(w-z)*2.6/d,dz=(x-u)*2.6/d,a:XY=[x+dx,z+dz],b:XY=[x-dx,z-dz],c:XY=[u-dx,w-dz],e:XY=[u+dx,w+dz]
   tri(a,b,c,0x616d79);tri(a,c,e,0x616d79)
 }
 return new T.Mesh(m.build(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
}
