import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const {runs,unlocated}=JSON.parse(readFileSync('public/data/runs.json'))
const paths=new Map(JSON.parse(gunzipSync(readFileSync('public/data/detail/trails.dat'))).trails.map(([id,,,p])=>[id,p]))
const seen=new Set()
for(const r of runs){
 assert(!seen.has(r.name)&&!unlocated.includes(r.name))
 seen.add(r.name)
 const lines=Object.keys(r.ways).map(i=>paths.get(+i))
 assert(lines.every(Boolean))
 const area=lines.every(p=>p[0].join()===p.at(-1).join())
 assert.equal(!r.profile,area)
 if(area)continue
 assert(r.length>r.drop&&r.drop>=0&&r.avg>=0&&r.avg<90)
 assert(r.profile.every(h=>h>1000&&h<3429))
 assert(Math.abs(r.profile[0]-r.profile.at(-1)-r.drop)<=1)
 assert(r.steep===null||r.steep>=0&&r.steep<90)
}
assert.equal(new Set(Object.values(runs.find(r=>r.name==='North Canyon').ways)).size,2)
console.log(seen.size,'mapped names,',runs.filter(r=>r.profile).length,'profiles,',unlocated.length,'unlocated')
