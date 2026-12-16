import * as T from 'three'
export async function packed(name:string){
 const r=await fetch('./data/detail/'+name+'.dat')
 if(!r.ok||!r.body)throw Error('Cannot load '+name)
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
type Structure=[number,string,string,number,number,number[],number[],number[][]]
export async function buildings(){
 const items:Structure[]=await packed('structures')
 const points:number[]=[],colors:number[]=[],coords:number[]=[]
 const palette=[0x805d45,0x665344,0x805549,0x524d46,0x846f59,0x514840]
 for(const [id,,,base,count,xyz,indices] of items){
   if(xyz[0]>1250&&xyz[0]<5100&&xyz[2]>-2000&&xyz[2]<2400)continue
   const color=new T.Color(id===149173768?0x736657:id===368567702?0xc19767:id===368567705?0x765541:palette[id%6])
   const vertex=(i:number,y:number,u:number,v:number,roof=false)=>{
     points.push(xyz[i*3],y,xyz[i*3+2])
     colors.push(color.r,color.g,color.b)
     coords.push(u,v,roof?1:0)
   }
   for(const i of indices)vertex(i,xyz[i*3+1]+.25,0,0,true)
   let length=0
   for(let i=0;i<count;i++){
     const j=(i+1)%count
     const span=Math.hypot(xyz[3*i]-xyz[3*j],xyz[3*i+2]-xyz[3*j+2])
     for(const k of [i,j,i,i,j,j].entries()){
       const [idx,a]=k
       const h=[0,1,4].includes(idx)?xyz[3*a+1]+.25:base-10
       vertex(a,h,length+(a===j?span:0),h-base)
     }
     length+=span
   }
 }
 const g=new T.BufferGeometry()
 for(const [name,values] of [['position',points],['tint',colors],['surface',coords]] as const)
   g.setAttribute(name,new T.Float32BufferAttribute(values,3))
 const material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 attribute vec3 tint,surface;
 varying vec3 world,paint,s;
 void main(){world=position;s=surface;paint=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 world,paint,s;
 void main(){
   vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
   if(s.z>.5 && normal.y<0.) normal=-normal;
   float sun=max(0.,dot(normal,normalize(vec3(-1.,.44,.5))));
   float dist=distance(world,cameraPosition);
   vec3 c;
   if(s.z>.5){
     c=mix(vec3(.12,.19,.26),vec3(.32,.44,.62)+sun*vec3(.74,.66,.52),smoothstep(.22,.65,normal.y));
   }else{
     float crisp=1.-smoothstep(180.,630.,dist);
     vec2 uv=abs(fract(s.xy/vec2(3.4,3.25))-.5);
     float siding=smoothstep(.015,.055,abs(fract(s.y/.21)-.5));
     c=paint*(.88+.12*siding*crisp);
     float block=fract(s.x/.66+floor(s.y/.32)*.5);
     float mortar=step(.05,block)*step(.08,fract(s.y/.32));
     if(s.y<.75)c=vec3(.13,.12,.11)*(.63+.37*mortar);
     if(fract(s.y/3.25)<.065 && s.y>.75)c*=.62;
     if(s.y>.8 && max(uv.x,uv.y)<.263){
       vec3 glass=vec3(.024,.055,.09)+.07*normal.z;
       c=mix(c,(uv.x<.222&&uv.y<.217&&uv.x>.012)?glass:vec3(.38,.32,.23),crisp);
     }
     c*=vec3(.64,.75,.9)+sun*1.14;
   }
   gl_FragColor=vec4(mix(c,vec3(.61,.77,.95),1.-exp(-pow(dist/15500.,1.75))),1.);
   #include <colorspace_fragment>
 }`})
 const group=new T.Group()
 group.add(new T.Mesh(g,material))
 // Timberline's central lantern, approximate from the winter photograph.
 const lantern=new T.MeshBasicMaterial({color:0x483d34})
 const cap=new T.MeshBasicMaterial({color:0xe4edf8})
 for(const [geometry,y,m] of [[new T.CylinderGeometry(1.3,1.45,3.8,6),1833,lantern],[new T.ConeGeometry(1.9,1.6,6),1835.6,cap]] as const){
   const mesh=new T.Mesh(geometry,m);mesh.position.set(-1123,y,630);group.add(mesh)
 }
 // Timberline's roof windows and masonry stack, aligned to the fitted wing axes.
 const timber=new T.MeshBasicMaterial({color:0x796350})
 const glass=new T.MeshBasicMaterial({color:0x34475b})
 const snow=new T.MeshBasicMaterial({color:0xc0d3e8})
 function part(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
   const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
   obj.position.set(x,y,z);parent.add(obj);return obj
 }
 function dormer(x:number,y:number,z:number,angle:number){
   const window=new T.Group()
   window.position.set(x,y,z);window.rotation.y=angle;group.add(window)
   part(window,timber,0,0,0,3.6,3.2,4.8)
   part(window,glass,0,.15,2.42,2.95,2.1,.1)
   part(window,timber,0,0,2.5,.18,2.6,.13)
   part(window,snow,0,1.6,.1,4.3,.48,5.5).rotation.x=.15
 }
 for(const x of [-1177,-1152,-1145])dormer(x,1823.7,640.4-(x+1137)*.25,.245)
 for(const x of [-1108,-1102])dormer(x,1823.7,636+(x+1119)+6.4,-.785)
 part(group,lantern,-1165,1826,643,3.1,10,3.5).rotation.y=.245
 part(group,snow,-1165,1831,643,3.5,.42,3.9).rotation.y=.245
 part(group,glass,-1126,1820.8,651.4,6,2.6,.5)
 part(group,snow,-1126,1822.4,651.4,6.6,.48,1.6)
 return group
}
