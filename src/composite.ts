import * as T from 'three'
// The terrain remains stationary between camera changes. Keep its depth so a moving
// carrier still passes behind every tower, building and ridge.
export function composite(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:0})
 const pass=new T.Scene()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{colorMap:{value:target.texture},zMap:{value:target.depthTexture}},
   vertexShader:'varying vec2 coords;void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 coords;uniform sampler2D colorMap,zMap;
   void main(){
    gl_FragDepth=texture2D(zMap,coords).x;
    gl_FragColor=texture2D(colorMap,coords);
    #include <colorspace_fragment>
   }`
 }))
 quad.frustumCulled=false;pass.add(quad)
 const size=new T.Vector2()
 let saved=''
 return (key:string,animate:boolean)=>{
   if(!animate){saved='';cam.layers.enableAll();renderer.render(scene,cam);cam.layers.set(0);return}
   if(saved!==key){
     renderer.getDrawingBufferSize(size)
     target.setSize(size.x,size.y)
     cam.layers.set(0);renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null)
     saved=key
   }
   renderer.render(pass,cam)
   renderer.autoClear=false;cam.layers.set(1)
   renderer.render(scene,cam)
   renderer.autoClear=true;cam.layers.set(0)
 }
}
