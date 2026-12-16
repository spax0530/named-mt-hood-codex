import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {solarDay,angleAt,beam,wind,daily,indices} from '../src/physics.ts'
const t=JSON.parse(gunzipSync(readFileSync('public/data/detail/segments.dat')))
const {runs}=JSON.parse(readFileSync('public/data/runs.json'))
for(const r of runs)assert.equal(indices(t,r.ways).length>0,!!r.profile)
assert.equal(t.rows.length,3833)
for(const [start,n,step] of Object.values(t.index))assert(n>0&&step>0&&step<=20&&start+n<=t.rows.length)
const winter=solarDay('2026-12-21'),summer=solarDay('2026-06-21')
for(const [day,offset,noon] of [[winter,-8,21.2],[summer,-7,68.1]]){
 assert.equal(day.offset,offset)
 assert(Math.abs(Math.max(...day.samples.map(s=>s.alt))-noon)<.4)
 assert(day.sun(day.samples[0].minutes-10).alt<=0)
 assert(day.sun(day.samples.at(-1).minutes+10).alt<=0)
 const {hours,first}=daily(t,day.samples)
 for(let i=0;i<t.rows.length;i++){
   assert(hours[i]>=0&&hours[i]<=day.samples.length/6)
   assert.equal(first[i]===-1,hours[i]===0)
   assert.equal(t.horizon[i].length,72)
   assert(t.horizon[i].every((v,k)=>v>=t.upwind[i][k]))
   assert(wind(t,i,0,60)<=60&&wind(t,i,0,0)===0)
 }
 console.log('Daylight samples',day.samples.length,'hours range',Math.min(...hours),Math.max(...hours))
}
assert.equal(solarDay('2026-03-08').offset,-7)
assert.equal(solarDay('2026-11-01').offset,-8)
const flat={rows:[[0,0,0,0,180,0,0,0]],horizon:[Array(72).fill(0)],upwind:[Array(72).fill(0)]}
assert(Math.abs(beam(flat,0,{alt:30,az:180})-.5)<1e-6)
flat.horizon[0][36]=70
assert.equal(beam(flat,0,{alt:30,az:180}),0)
flat.upwind[0][0]=50
assert(wind(flat,0,0,40)<wind(flat,0,180,40))
assert.equal(angleAt(flat.upwind[0],357.5),12.5)
console.log('Geometry, horizon, daylight, DST, beam and exposure checks passed')
