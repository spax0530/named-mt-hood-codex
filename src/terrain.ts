import {detail} from './detail'
import * as T from 'three'
export const extent=32768, half=extent/2
export const file=(name:string)=>'./data/'+name
async function heights(name:string,n:number){
 const response=await fetch(file(name+'.bin'))
 const values=new Uint16Array(await response.arrayBuffer())
 if(values.length!==n*n)throw Error('Elevation file missing or incomplete')
 return (u:number,v:number)=>{
   const x=T.MathUtils.clamp(u*n-.5,0,n-1.0001),y=T.MathUtils.clamp(v*n-.5,0,n-1.0001)
   const i=Math.floor(x)+Math.floor(y)*n,a=x%1,b=y%1
   return ((values[i]*(1-a)+values[i+1]*a)*(1-b)+(values[i+n]*(1-a)+values[i+n+1]*a)*b)*.1
 }
}
export async function terrain(){
 const local=await detail()
 const loader=new T.TextureLoader()
 const [base,peak,range,ice]=await Promise.all([heights('range',2048),heights('peak',1024),...['winter','ice'].map(n=>loader.loadAsync(file(n+'.jpg')))] as const)
 for(const t of [range,ice]){t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 function height(x:number,z:number){
   const a=local.sample(x,z,base(.5+x/extent,.5+z/extent)),d=Math.max(Math.abs(x),Math.abs(z+4096))
   return d>=1024?a:T.MathUtils.lerp(peak(.5+x/2048,.5+(z+4096)/2048),a,T.MathUtils.smoothstep(d,890,1024))
 }
 const mat=new T.ShaderMaterial({uniforms:{...local.uniforms,land:{value:range},ice:{value:ice}},vertexShader:`
 varying vec3 point;
 void main(){point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 point;
 uniform sampler2D land,ice;
 ${local.declarations}
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
  vec2 p=point.xz, q=p+vec2(0.,4096.);
  float dist=distance(point,cameraPosition);
  vec3 c=texture2D(land,.5+p/32768.).rgb;
  ${local.blend}
  c=mix(texture2D(ice,.5+q/2048.).rgb,c,smoothstep(890.,1024.,max(abs(q.x),abs(q.y))));
  float grain=hash(floor(p*3.))-.5;
  c*=1.+grain*.12*(1.-smoothstep(150.,1600.,dist));
  float haze=1.-exp(-pow(dist/17700.,1.75)*clamp(2.1-point.y*.00048,.4,1.75));
  gl_FragColor=vec4(mix(c,vec3(.61,.77,.95),haze),1.);
  #include <colorspace_fragment>
 }`})
 const group=new T.Group()
 // 2 km tiles with skirts. Swap LOD only after crossing a distance threshold.
 const chunks:{cx:number,cz:number,key:string,n:number,mesh:T.Mesh}[]=[]
 for(let i=-8;i<8;i++)for(let j=-8;j<8;j++){
   const mesh=new T.Mesh(new T.BufferGeometry(),mat)
   chunks.push({cx:i*2048+1024,cz:j*2048+1024,key:"",n:0,mesh});group.add(mesh)
 }
 function update(camera:T.Vector3,quality:number){
   for(const tile of chunks){
     const {cx,cz,mesh}=tile
     const distance=Math.hypot(cx-camera.x,cz-camera.z)
     const summit=Math.abs(cx)<1100&&Math.abs(cz+4096)<1100
     const n=summit||distance<1900?[128,256,512][quality]:distance<3600?[64,128,256][quality]:distance<8500?[32,64,128][quality]:[16,32,64][quality]
     const key=local.tileKey(cx,cz)
     if(tile.n===n&&tile.key===key)continue
     tile.key=key
     const side=n+3,geo=new T.PlaneGeometry(1,1,side-1,side-1),pos=geo.attributes.position
     for(let j=0;j<side;j++)for(let i=0;i<side;i++){
       const x=cx-1024+2048*T.MathUtils.clamp((i-1)/n,0,1),z=cz-1024+2048*T.MathUtils.clamp((j-1)/n,0,1)
       pos.setXYZ(j*side+i,x,height(x,z)-(i*j===0||i===side-1||j===side-1?80:0),z)
     }
     geo.deleteAttribute('normal');geo.deleteAttribute('uv')
     mesh.geometry.dispose();mesh.geometry=geo;tile.n=n
   }
 }
 // Interpolate the exact two triangles drawn in a cell, excluding the tile skirts.
 function surface(x:number,z:number){
   const ix=Math.floor(x/2048)+8,iz=Math.floor(z/2048)+8
   if(ix<0||ix>=16||iz<0||iz>=16)return height(x,z)
   const {mesh,n,cx,cz}=chunks[ix*16+iz]
   if(!n)return height(x,z)
   const u=(x-cx+1024)*n/2048,v=(z-cz+1024)*n/2048
   const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
   const row=n+3,k=(j+1)*row+i+1,pos=mesh.geometry.attributes.position
   const right=pos.getY(k+1),down=pos.getY(k+row)
   return a+b<=1?pos.getY(k)*(1-a-b)+right*a+down*b:
      pos.getY(k+row+1)*(a+b-1)+right*(1-b)+down*(1-a)
 }
 return {group,height,surface,update,local}
}
