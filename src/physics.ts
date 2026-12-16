// Local civil date. Compute UTC offset at Pacific noon, after either DST change.
export function pacificDay(){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(new Date())
 return parts
}
const rad=Math.PI/180
export function solarDay(date:string){
 const utc=Date.parse(date+'T00:00Z'),year=new Date(utc).getUTCFullYear()
 const localHour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',hourCycle:'h23'}).format(utc+20*3600000))
 const offset=localHour-20,lat=45.34*rad,lon=-121.665
 const day=(utc-Date.UTC(year,0,1))/86400000
 const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000
 function sun(minutes:number){
  const g=2*Math.PI/days*(day+minutes/1440-.5)
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g))
  const d=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
  const a=((minutes+eq+4*lon-60*offset)/4-180)*rad
  const alt=Math.asin(Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(a))/rad
  const az=(180+Math.atan2(Math.sin(a),Math.cos(a)*Math.sin(lat)-Math.tan(d)*Math.cos(lat))/rad)%360
  return {alt,az,minutes}
 }
 const samples=Array.from({length:144},(_,i)=>sun(i*10)).filter(s=>s.alt>0)
 return {sun,samples,offset}
}
export type Sun=ReturnType<ReturnType<typeof solarDay>['sun']>
export type Row=[number,number,number,number,number,number,number,number|null,number,number]
export type Table={index:Record<string,[number,number,number]>,rows:Row[],horizon:number[][],upwind:number[][]}
export function angleAt(bins:number[],az:number){
 const k=(az+360)%360/5,i=Math.floor(k)
 return (bins[i]*(1+i-k)+bins[(i+1)%72]*(k-i))/2
}
export function beam(t:Table,i:number,s:Sun){
 if(s.alt<=0||s.alt<=angleAt(t.horizon[i],s.az))return 0
 const row=t.rows[i],tilt=row[3]*rad
 return Math.max(0,Math.sin(s.alt*rad)*Math.cos(tilt)+Math.cos(s.alt*rad)*Math.sin(tilt)*Math.cos((s.az-row[4])*rad))
}
export function wind(t:Table,i:number,from:number,speed:number){
 const a=t.upwind[i],angle=(angleAt(a,from-15)+2*angleAt(a,from)+angleAt(a,from+15))/4
 const canopy=t.rows[i][7]
 const openness=Math.max(.05,Math.min(1,(22-angle)/25))
 return speed*openness*(canopy===null?1:1-.005*canopy)
}
export const clock=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export function daily(t:Table,samples:Sun[]){
 const hours=new Float32Array(t.rows.length),first=new Int16Array(t.rows.length).fill(-1)
 for(const s of samples)for(let i=0;i<hours.length;i++){
   const b=beam(t,i,s)
   if(b>0){hours[i]+=b/6;if(first[i]<0)first[i]=s.minutes}
 }
 return {hours,first}
}
export function indices(t:Table,ways:Record<string,string>){
 return Object.keys(ways).flatMap(w=>{
   const a=t.index[w]
   return a?Array.from({length:a[1]},(_,j)=>a[0]+j):[]
 })
}
