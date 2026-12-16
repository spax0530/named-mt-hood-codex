import * as T from 'three'
import {file} from './terrain'
export function sky(){
 return new T.Mesh(new T.SphereGeometry(100000,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
 `,fragmentShader:`
 varying vec3 ray;
 float rand(vec2 p){return fract(sin(dot(p,vec2(51.37,37.51)))*41345.53);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float h=max(0.,d.y);
 vec3 c=mix(vec3(.76,.85,.96),vec3(.022,.145,.33),1.-exp(-h*7.3));
 vec2 p=d.xz/max(.015,h)*vec2(.8,3.);
 float n=.55*noise(p)+.26*noise(2.4*p)+.13*noise(5.*p)+.06*noise(13.*p);
 c=mix(c,vec3(.96,.95,.96),smoothstep(.49,.87,n)*.53*smoothstep(.02,.2,h));
 float sun=max(0.,dot(d,normalize(vec3(-1,.44,.5))));
 c+=vec3(1,.83,.6)*(.46*pow(sun,16.)+1.5*pow(sun,900.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
}
export async function woodland(height:(x:number,z:number)=>number,crown:(x:number,z:number)=>number|null){
 const img=new Image();img.src=file('forest.png');await img.decode()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0)
 const mask=ctx.getImageData(0,0,2048,2048).data
 const positions:number[]=[],colors:number[]=[]
 // Branch tips droop under the snow. Vary the whorls so adjacent layers overlap.
 for(let row=0;row<8;row++){
   const bottom=.05+row*.112,r=.175-row*.017
   const vertex=(j:number)=>{
     const a=j*Math.PI/7+row*2.4
     const k=(j%2?.52:1)*(.88+.16*Math.sin(a*5+row))
     positions.push(Math.cos(a)*r*k,bottom+(j%2)*.079+.028*Math.sin(3*a),Math.sin(a)*r*k)
   }
   for(let i=0;i<14;i++){
     positions.push(0,Math.min(1,bottom+.315-row*.017),0);vertex(i+1);vertex(i)
     const b=.48+.26*Math.sin(row*43+i)+row*.024
     const tip=[.055,.101,.13],shade=[.009,.033,.043]
     colors.push(b,b+.08,b+.14,...(i%2?tip:shade),...(i%2?shade:tip))
   }
 }
 for(let i=0;i<5;i++){
   positions.push(0,.52,0)
   for(const j of [i,i+1])positions.push(.012*Math.cos(1.257*j),-.08,.012*Math.sin(1.257*j))
   for(let k=0;k<3;k++)colors.push(.055,.038,.031)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const trees=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),42000)
 trees.frustumCulled=false;trees.count=0
 const m=new T.Matrix4()
 let last=''
 function update(c:T.Vector3,level:number,revision:number,cleared?:(x:number,z:number)=>boolean){
   const x=Math.round(c.x/120),z=Math.round(c.z/120),key=[x,z,level,revision,!!cleared].join()
   if(key===last)return
   last=key;trees.count=0
   const radius=[450,960,1260][level]
   const hash=(i:number,j:number)=>{const t=Math.sin(i*33.91+j*122.51)*41031;return t-Math.floor(t)}
   for(let i=x*12-radius/10;i<x*12+radius/10;i++)for(let j=z*12-radius/10;j<z*12+radius/10;j++){
     const X=i*10+hash(i,j)*9,Z=j*10+hash(j,i)*9
     if(Math.max(Math.abs(X),Math.abs(Z))>=16384||Math.hypot(X-c.x,Z-c.z)>radius)continue
     const k=Math.floor(X/16+1024)+2048*Math.floor(Z/16+1024)
     const measured=crown(X,Z)
     if(trees.count>=42000||(measured===null?mask[k*4]<65+hash(i,j+9)*180:measured<3.5))continue
     if(cleared?.(X,Z))continue
     const fade=1-T.MathUtils.smoothstep(Math.hypot(X-c.x,Z-c.z),radius*.65,radius); const h=height(X,Z),s=fade*(measured===null?(10+21*hash(i+54,j))*T.MathUtils.clamp((1910-h)/285,.2,1):measured)
     trees.setMatrixAt(trees.count++,m.makeRotationY(hash(i,j)*6).scale(new T.Vector3(s*(.73+.42*hash(i+2,j)),s,s*(.75+.43*hash(i,j+1)))).setPosition(X,h-1,Z))
   }
   trees.instanceMatrix.needsUpdate=true
 }
 return {trees,update}
}
