import {haul} from '../src/ropeway.ts'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=n=>readFileSync('public/data/'+n),data=JSON.parse(read('lifts.json'))
const base=new Uint16Array(read('range.bin').buffer)
const tiles=JSON.parse(read('zones.json')).filter(t=>['meadows','east','timberline','palmer'].includes(t.name))
for(const t of tiles){
 const bytes=read('detail/'+t.name+'.dat'),raw=gunzipSync(bytes.subarray(4,4+bytes.readUInt32LE()))
 t.h=new Uint16Array(raw.buffer,raw.byteOffset,1536**2)
 for(let i=1;i<t.h.length;i++)if(i%1536)t.h[i]+=t.h[i-1]
}
function ground(x,z){
 for(const t of tiles){
  const u=Math.floor((x-t.x)/2+768),w=Math.floor((z-t.z)/2+768)
  if(u>=0&&u<1536&&w>=0&&w<1536)return t.h[w*1536+u]/10
 }
 return base[Math.floor(z/16+1024)*2048+Math.floor(x/16+1024)]/10
}
assert.equal(data.lines.length,10)
for(const l of data.lines){
 const tr=haul(l,ground)
 assert.equal(tr.posts.length,l.towers+2)
 assert(tr.at(0).p.distanceTo(tr.at(tr.period-.001).p)<.02)
 let min=1e3
 for(let i=0;i<tr.period;i+=.2){
   const {p}=tr.at(i)
   const d=p.distanceTo(tr.at(i+.01).p)
   assert(Number.isFinite(d)&&d<tr.speed*.01001)
   min=Math.min(min,p.y-ground(p.x,p.z))
 }
 assert(min>3, l.name+" cable clearance")
 console.log(l.name,tr.count,Math.round(tr.period),Math.round(tr.end.y-tr.start.y),min.toFixed(2),Math.max(...tr.posts.map(p=>p.y-ground(p.x,p.z))).toFixed(1))
}
