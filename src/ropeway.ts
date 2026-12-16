import * as T from 'three'
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
export type Lift={name:string,manufacturer:string,model:string|null,year:number,capacity:number,type:string,lengthFt:number|null,riseFt:number,towers:number,lineSpeedMps:number|null,ridersPerHour:number|null,chairCount:number|null,rideMinutes:number,path:[number,number][],photo:string}
export type Ground=(x:number,z:number)=>number
export function haul(l:Lift,ground:Ground){
 const fast=l.type==='detachable',width=l.capacity===6?3.2:l.capacity===4?2.5:1.7
 const posts=l.path.map(([x,z])=>v(x,0,z))
 // Retain every mapped pylon. Shortfalls are visual estimates in the longest gaps.
 while(posts.length<l.towers+2){
   let index=1
   for(let i=2;i<posts.length;i++)if(posts[i].distanceTo(posts[i-1])>posts[index].distanceTo(posts[index-1]))index=i
   posts.splice(index,0,posts[index].clone().lerp(posts[index-1],.5))
 }
 const last=posts.length-1,start=posts[0],end=posts[last]
 const forward=end.clone().sub(start).normalize(),side=v(forward.z,0,-forward.x)
 const yaw=Math.atan2(forward.x,forward.z)
 const speed=l.lineSpeedMps??start.distanceTo(end)/(l.rideMinutes*60)
 const sag=(d:number)=>Math.min(5.8,d*d*.00023)
 for(const [i,p] of posts.entries()){
   const into=Math.min(p.distanceTo(v(start.x,0,start.z)),p.distanceTo(v(end.x,0,end.z)))
   if(i===0||i===last){
     let pad=ground(p.x,p.z)
     for(let k=0;k<16;k++)pad=Math.max(pad,ground(p.x+width*Math.cos(k*.393),p.z+width*Math.sin(k*.393)))
     p.y=pad+3.55
   }else p.y=ground(p.x,p.z)+Math.min(fast?12:10,5+into*.075)
 }
 // Adjust unsupported spans to clear ridges in the height field.
 for(let i=0;i<last;i++){
   const a=posts[i],b=posts[i+1],d=a.distanceTo(b)
   for(let k=1;k<30;k++){
     const u=k/30,p=a.clone().lerp(b,u),clear=Math.min(6.2,3.3+.09*Math.min(p.distanceTo(start),p.distanceTo(end)))
     const diff=ground(p.x,p.z)+clear+4*u*(1-u)*sag(d)-p.y
     if(diff>0){
       if(i===0)b.y+=Math.min(1.2,diff/u)
       else if(i+1===last)a.y+=Math.min(1.2,diff/(1-u))
       else{a.y+=diff;b.y+=diff}
     }
   }
 }
 const points:T.Vector3[]=[],times:number[]=[],speeds:number[]=[]
 function append(p:T.Vector3,ratio:number){
   const n=points.length,rate=fast?T.MathUtils.lerp(Math.min(.92,speed),speed,T.MathUtils.smoothstep(ratio,0,1)):speed
   times.push(n?times[n-1]+p.distanceTo(points[n-1])*2/(rate+speeds[n-1]):0)
   speeds.push(rate);points.push(p)
 }
 for(const dir of [1,-1]){
   const line=dir===1?posts:posts.slice().reverse()
   for(let i=0;i<last;i++){
     const a=line[i],b=line[i+1],d=a.distanceTo(b),steps=Math.ceil(d/3)
     for(let j=i===0&&dir===1?0:1;j<=steps;j++){
       const t=j/steps,p=a.clone().lerp(b,t)
       p.y-=4*t*(1-t)*sag(d)
       const dist=Math.min(p.distanceTo(start),p.distanceTo(end))
       if(fast&&dist<18){
         const h=p.distanceTo(start)<p.distanceTo(end)?start.y:end.y
         p.y=T.MathUtils.lerp(h,p.y,T.MathUtils.smoothstep(dist,11,18))
       }
       const r=dist/13
       p.addScaledVector(side,width*dir)
       p.y=Math.max(p.y,ground(p.x,p.z)+3.42)
       append(p,r)
     }
   }
   for(let i=1;i<=24;i++){
     const a=Math.PI*i/24
     append(line[last].clone().addScaledVector(side,dir*width*Math.cos(a)).addScaledVector(forward,dir*width*Math.sin(a)),0)
   }
 }
 const period=times[times.length-1]
 const count=l.chairCount??Math.round(period*(l.ridersPerHour??1200)/(3600*l.capacity))
 function at(seconds:number){
   const t=seconds%period
   let lo=0,hi=times.length-1
   while(hi-lo>1){const m=(lo+hi)>>1;if(times[m]<=t)lo=m;else hi=m}
   const a=points[lo],b=points[hi],f=(t-times[lo])/(times[hi]-times[lo])
   return {p:a.clone().lerp(b,f),angle:Math.atan2(b.x-a.x,b.z-a.z)}
 }
 return {posts,start,end,yaw,width,points,speed,count,period,at,fast}
}
