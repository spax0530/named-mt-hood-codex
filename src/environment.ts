import * as T from 'three'
import {file} from './terrain'
export function sky(){
 return new T.Mesh(new T.SphereGeometry(55000,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
 `,fragmentShader:`
 varying vec3 ray;
 float rand(vec2 p){return fract(sin(dot(p,vec2(51.37,37.51)))*41345.53);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float h=max(0.,d.y);
 vec3 c=mix(vec3(.76,.85,.96),vec3(.037,.19,.42),1.-exp(-h*5.6));
 vec2 p=d.xz/max(.015,h)*vec2(.8,3.);
 float n=.55*noise(p)+.26*noise(2.4*p)+.13*noise(5.*p)+.06*noise(13.*p);
 c=mix(c,vec3(.96,.95,.96),smoothstep(.49,.87,n)*.53*smoothstep(.02,.2,h));
 float sun=max(0.,dot(d,normalize(vec3(-1,.44,.5))));
 c+=vec3(1,.83,.6)*(.46*pow(sun,16.)+1.5*pow(sun,900.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
}
export async function woodland(height:(x:number,z:number)=>number){
 const img=new Image();img.src=file('forest.png');await img.decode()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0)
 const mask=ctx.getImageData(0,0,2048,2048).data
 const positions:number[]=[],colors:number[]=[]
 for(let row=0;row<6;row++){
   const bottom=.08+row*.138,r=.19-row*.023
   for(let i=0;i<10;i++){
     const vertex=(j:number)=>{const a=j*.6283185+row*1.37,k=j%2?.76:1
       positions.push(Math.cos(a)*r*k,bottom+(j%2)*.054,Math.sin(a)*r*k)}
     positions.push(0,Math.min(1,bottom+.31),0);vertex(i+1);vertex(i)
     const b=.5+.23*Math.sin(row*43+i)
     colors.push(b,b+.08,b+.14,.018,.056,.074,.075,.126,.16)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const trees=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),42000)
 trees.frustumCulled=false;trees.count=0
 const m=new T.Matrix4()
 let last=''
 function update(c:T.Vector3,level:number){
   const x=Math.round(c.x/120),z=Math.round(c.z/120),key=[x,z,level].join()
   if(key===last)return
   last=key;trees.count=0
   const radius=[450,960,1260][level]
   const hash=(i:number,j:number)=>{const t=Math.sin(i*33.91+j*122.51)*41031;return t-Math.floor(t)}
   for(let i=x*12-radius/10;i<x*12+radius/10;i++)for(let j=z*12-radius/10;j<z*12+radius/10;j++){
     const X=i*10+hash(i,j)*9,Z=j*10+hash(j,i)*9
     if(Math.max(Math.abs(X),Math.abs(Z))>=16384||Math.hypot(X-c.x,Z-c.z)>radius)continue
     const k=Math.floor(X/16+1024)+2048*Math.floor(Z/16+1024)
     if(trees.count>=42000||mask[k*4]<65+hash(i,j+9)*180)continue
     const fade=1-T.MathUtils.smoothstep(Math.hypot(X-c.x,Z-c.z),radius*.65,radius); const h=height(X,Z),s=fade*(10+21*hash(i+54,j))*T.MathUtils.clamp((1910-h)/285,.2,1)
     trees.setMatrixAt(trees.count++,m.makeRotationY(hash(i,j)*6).scale(new T.Vector3(s,s,s)).setPosition(X,h-1,Z))
   }
   trees.instanceMatrix.needsUpdate=true
 }
 return {trees,update}
}
