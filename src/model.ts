import * as T from 'three'
export type Point=[number,number,number]
export const v=(...p:Point)=>new T.Vector3(...p)
export const steel=0x96a3aa, charcoal=0x29343d,snow=0xf4f9ff,glass=0x365268,cedar=0xaf7541
const cube=new T.BoxGeometry().toNonIndexed()
const cylinder=new T.CylinderGeometry(1,1,1,10).toNonIndexed()
const unit=v(0,1,0)
export const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
// Assemble local components into one triangle buffer per static site or carrier variant.
export class Model {
 points:number[]=[]
 colors:number[]=[]
 anchor=new T.Matrix4()
 place(x=0,y=0,z=0,angle=0){this.anchor.makeRotationY(angle).setPosition(x,y,z)}
 primitive(g:T.BufferGeometry,c:number,p:T.Vector3,scale:T.Vector3,q=new T.Quaternion()){
   const m=new T.Matrix4().compose(p,q,scale).premultiply(this.anchor),a=g.getAttribute('position'),pt=v(0,0,0),color=new T.Color(c)
   for(let i=0;i<a.count;i++){
     pt.fromBufferAttribute(a,i).applyMatrix4(m)
     this.points.push(pt.x,pt.y,pt.z);this.colors.push(color.r,color.g,color.b)
   }
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
   this.primitive(cube,c,v(x,y,z),v(w,h,d),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
 }
 rod(c:number,a:Point,b:Point,r:number,round=true){
   const d=v(...b).sub(v(...a)),l=d.length()
   if(l<.0001)return
   this.primitive(round?cylinder:cube,c,v(...a).addScaledVector(d,.5),round?v(r,l,r):v(2*r,l,2*r),new T.Quaternion().setFromUnitVectors(unit,d.normalize()))
 }
 face(c:number,a:Point,b:Point,d:Point,e?:Point){
   const color=new T.Color(c)
   for(const p of e?[a,b,d,a,d,e]:[a,b,d]){
     const pt=v(...p).applyMatrix4(this.anchor)
     this.points.push(pt.x,pt.y,pt.z);this.colors.push(color.r,color.g,color.b)
   }
 }
 build(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.computeVertexNormals()
   return g
 }
}
export function sign(group:T.Group,text:string,position:T.Vector3,angle:number,width:number,height:number,light=false){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle=light?'#e8eceb':'#193041';ctx.fillRect(0,0,1024,128)
 ctx.fillStyle=light?'#202831':'white';ctx.textAlign='center';ctx.font='bold 86px Arial';ctx.fillText(text,512,94,945)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex}))
 panel.position.copy(position);panel.rotation.y=angle;group.add(panel)
}
