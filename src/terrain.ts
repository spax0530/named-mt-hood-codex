import {detail,raster} from './detail'
import * as T from 'three'
export const extent=32768, half=extent/2
export const file=(name:string)=>'./data/'+name
function sampler(values:Uint16Array,n:number){
 if(values.length!==n*n)throw Error('Elevation file missing or incomplete')
 return (u:number,v:number)=>{
   const x=T.MathUtils.clamp(u*n-.5,0,n-1.0001),y=T.MathUtils.clamp(v*n-.5,0,n-1.0001)
   const i=Math.floor(x)+Math.floor(y)*n,a=x%1,b=y%1
   return ((values[i]*(1-a)+values[i+1]*a)*(1-b)+(values[i+n]*(1-a)+values[i+n+1]*a)*b)*.1
 }
}
export async function terrain(){
 async function area(name:string,old:string,image:string,n:number){
   try{
     const r=await raster(file(name+'.dat'),2048)
     return {get:sampler(r.height,2048),tex:r.texture,legacy:false}
   }catch(error){
     console.warn('Using backup terrain',error)
     const [raw,tex]=await Promise.all([fetch(file(old+'.bin')).then(r=>r.arrayBuffer()),new T.TextureLoader().loadAsync(file(image+'.jpg'))])
     tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
     return {get:sampler(new Uint16Array(raw),n),tex,legacy:true}
   }
 }
 const [local,{get:base,tex:range},{get:peak,tex:ice,legacy}]=await Promise.all([
   detail(),area('valleys','range','winter',2048),area('summit24','peak','ice',1024)])
 const center=legacy?4096:3584,width=legacy?2048:4096,edge=width/2
 function height(x:number,z:number){
   const a=local.sample(x,z,base(.5+x/extent,.5+z/extent)),d=Math.max(Math.abs(x),Math.abs(z+center))
   return d>=edge?a:T.MathUtils.lerp(peak(.5+x/width,.5+(z+center)/width),a,T.MathUtils.smoothstep(d,edge*.88,edge))
 }
 const shadeMap={value:null as T.Texture|null},lightMatrix={value:new T.Matrix4()},hasShade={value:false}
 const mat=new T.ShaderMaterial({uniforms:{shadeMap,lightMatrix,hasShade,...local.uniforms,land:{value:range},ice:{value:ice}},vertexShader:`
 varying vec3 point;
 void main(){point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 point;
 uniform sampler2D land,ice,shadeMap;
 uniform bool hasShade;
 uniform mat4 lightMatrix;
 ${local.declarations}
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
  vec2 p=point.xz, q=p+vec2(0.,${center}.);
  float dist=distance(point,cameraPosition);
  vec3 c=texture2D(land,.5+p/32768.).rgb;
  ${local.blend}
  c=mix(texture2D(ice,.5+q/${width}.).rgb,c,smoothstep(0.88*${edge}.,${edge}.,max(abs(q.x),abs(q.y))));
  if(hasShade){
    vec3 uv=(lightMatrix*vec4(point,1.)).xyz*.5+.5;
    float fade=1.-smoothstep(.41,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
    if(fade>0.&&uv.z>0.&&uv.z<1.){
      float shadow=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        float d=texture2D(shadeMap,uv.xy+vec2(float(i),float(j))/2048.).r;
        shadow+=step(d+.00015,uv.z);
      }
      c*=mix(vec3(1.),vec3(.34,.48,.65),fade*shadow/9.);
    }
  }
  float grain=hash(floor(p*3.))-.5;
  c*=1.+grain*.12*(1.-smoothstep(150.,1600.,dist));
  float haze=1.-exp(-pow(dist/22600.,1.75)*clamp(2.1-point.y*.00048,.4,1.75));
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
 // Reuse index buffers and allocate just the changing position channel.
 const layouts=new Map<number,T.BufferAttribute>()
 function geometry(side:number){
   let index=layouts.get(side)
   if(!index){
     const ids=side*side>65535?new Uint32Array((side-1)**2*6):new Uint16Array((side-1)**2*6)
     let k=0
     for(let j=0;j<side-1;j++)for(let i=0;i<side-1;i++){
       const a=j*side+i,b=a+side
       ids[k++]=a;ids[k++]=b;ids[k++]=a+1
       ids[k++]=b;ids[k++]=b+1;ids[k++]=a+1
     }
     index=new T.BufferAttribute(ids,1);layouts.set(side,index)
   }
   const geo=new T.BufferGeometry()
   geo.setIndex(index)
   geo.setAttribute('position',new T.BufferAttribute(new Float32Array(side*side*3),3))
   return geo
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
     const side=n+3,geo=geometry(side),pos=geo.attributes.position
     for(let j=0;j<side;j++)for(let i=0;i<side;i++){
       const x=cx-1024+2048*T.MathUtils.clamp((i-1)/n,0,1),z=cz-1024+2048*T.MathUtils.clamp((j-1)/n,0,1)
       pos.setXYZ(j*side+i,x,height(x,z)-(i*j===0||i===side-1||j===side-1?80:0),z)
     }
     mesh.geometry.setIndex(null)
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
 // Only project built structures onto the prelit snow.
 const light=new T.OrthographicCamera(-295,295,295,-295,.5,1800)
 light.layers.set(2)
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 const atlas=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048)})
 let shadowKey=''
 function shadows(renderer:T.WebGLRenderer,scene:T.Scene,focus:T.Vector3,key:string){
   if(!key){hasShade.value=false;shadowKey='';return}
   const x=Math.round(focus.x/140)*140,z=Math.round(focus.z/140)*140
   const k=[key,x,z,local.revision].join()
   if(k===shadowKey)return
   shadowKey=k
   const y=height(x,z)
   light.position.set(x-700,y+308,z+350);light.lookAt(x,y,z)
   scene.overrideMaterial=depth;renderer.setRenderTarget(atlas);renderer.render(scene,light)
   renderer.setRenderTarget(null);scene.overrideMaterial=null
   lightMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
   shadeMap.value=atlas.depthTexture;hasShade.value=true
 }
 return {group,height,surface,update,local,shadows}
}
