import {beam,clock,daily,indices,pacificDay,solarDay,wind,type Table} from './physics'
import {packed} from './buildings'
const $=(id:string)=>document.getElementById(id)!
const input=(id:string)=>$(id) as HTMLInputElement
const scales:Record<string,[string,string,string,string[]]>={
 sun:['Direct sun','Shade','Full beam',['#363599','#317bba','#ffbd38','#fff68b']],
 first:['First direct light','Earlier','Later',['#f49d16','#d83a61','#523895','#164273']],
 total:['Daily sun','0 h','8+ h',['#343283','#348bcb','#ef7639','#ffe675']],
 wind:['Wind exposure','Sheltered','Exposed',['#006455','#24b6a6','#e4932d','#c12558']],
 elevation:['Elevation','1,350 m','2,600 m',['#125b63','#109b9f','#7842cc','#dc327c']],
 slope:['Slope angle','0°','45°+',['#008974','#3d83cc','#f79229','#b11246']],
 aspect:['Slope direction','N   ·   E','S   ·   W   ·   N',['#3648b0','#00a189','#ffac1c','#cb3478','#3648b0']],
 trees:['Canopy proxy','0%','100%',['#bf6c38','#94af32','#169b72','#093d38']],
 ridge:['Ridge & hollow','−15 m','+15 m',['#6637a9','#3885c6','#de902d','#e34b31']],
 lift:['Lift base distance','0 m','1,500+ m',['#00857c','#4b69ca','#a1388d','#a62639']],
 trails:['Trail difficulty','Easy · Intermediate','Advanced · Expert',['#008456','#146aef','#171f2a','#10141c']]
}
function ramp(colors:string[]){
 const a=colors.map(c=>parseInt(c.slice(1),16))
 return Array.from({length:256},(_,i)=>{
   const f=i*(a.length-1)/255,k=Math.min(a.length-2,Math.floor(f))
   return [16,8,0].reduce((v,b)=>v+(Math.round(((a[k]>>b)&255)*(1-f+k)+((a[k+1]>>b)&255)*(f-k))<<b),0)
 })
}
export function analysis(overview:(flat:boolean)=>void,shade:(az:number,alt:number,strength:number)=>void){
 const menu=$('analysis'),layer=input('layer'),date=input('date'),time=input('time'),cloud=input('cloud'),speed=input('speed'),dir=input('dir'),trails=input('trails')
 for(const [key,[name]] of Object.entries(scales)) (layer as unknown as HTMLSelectElement).add(new Option(name,key))
 let table:Table|undefined,version=0,last='',day=solarDay(pacificDay()),totals:ReturnType<typeof daily>,colors:number[]=[],selected:{name:string,ways:Record<string,string>}|undefined
 date.value=pacificDay()
 const active=()=>!menu.hidden&&!!table&&layer.value!=='trails'
 function refresh(){
   if(!table||menu.hidden)return
   const t=table,key=layer.value
   if(!date.value||!date.validity.valid){date.value=last||pacificDay()}
   if(last!==date.value){
     last=date.value;day=solarDay(last);totals=daily(t,day.samples)
     time.min=String(day.samples[0].minutes);time.max=String(day.samples.at(-1)!.minutes)
   }
   const now=day.sun(+time.value),factor=1-Number(cloud.value)/100
   const solar=key==='sun'||key==='total'||key==='first'
   $('cloud').hidden=key==='first'
   $('sky').parentElement!.hidden=key==='first'
   const start=+time.min,end=+time.max
   const params=new URLSearchParams({date:last,cloud:cloud.value,mph:speed.value})
   if(selected)params.set('run',selected.name)
   ;($('how') as HTMLAnchorElement).href='./methodology.html?'+params
   $('solar').hidden=!solar;$('wind').hidden=key!=='wind'
   $('instant').hidden=key!=='sun'
   $('hour').textContent=clock(+time.value)+' PT'
   $('sky').textContent=cloud.value+'%'
   $('windspeed').textContent=speed.value+' mph'
   $('direction').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(+dir.value/45)%8]+' · '+dir.value+'°'
   const [,low,high,palette]=scales[key],lut=ramp(palette)
   $('gradient').style.background='linear-gradient(90deg,'+palette.join(',')+')'
   $('low').textContent=key==='first'?clock(start):low;$('high').textContent=key==='first'?clock(end):high
   const values=t.rows.map((r,i)=>{
     switch(key){
       case 'sun':return beam(t,i,now)*factor
       case 'first':return totals.first[i]<0?NaN:(totals.first[i]-start)/(end-start)
       case 'total':return totals.hours[i]*factor/8
       case 'wind':return wind(t,i,+dir.value,+speed.value)/60
       case 'elevation':return (r[2]-1350)/1250
       case 'slope':return r[3]/45
       case 'aspect':return r[4]/360
       case 'trees':return r[7]===null?NaN:r[7]/100
       case 'ridge':return (r[6]+15)/30
       case 'lift':return r[9]/1500
       default:return 0
     }
   })
   colors=values.map(v=>Number.isNaN(v)?0x77818c:lut[Math.round(Math.max(0,Math.min(1,v))*255)])
   const ids=selected?indices(t,selected.ways):[]
   const valid=ids.filter(i=>Number.isFinite(values[i]))
   const avg=valid.reduce((s,i)=>s+values[i],0)/valid.length
   let note:Record<string,string>={
     sun:'Sun '+now.alt.toFixed(0)+'° high · '+now.az.toFixed(0)+'° from north',
     first:'Pacific time · gray for no light or no path',
     total:'Equivalent full-beam hours over the day',
     wind:'Relative index · assumes 60 mph at full scale. Missing canopy uses terrain alone.',
     trees:'Gray means no data. Tall returns can include buildings.',
     lift:'Straight line only. Access unknown.',
     ridge:'Height relative to the surrounding 80 m ring.',
     slope:'Local terrain inclination, across all directions.',
     aspect:'Downhill compass bearing · true north',
     elevation:'Ground elevation in meters',trails:'Select a run for its profile.'
   }
   let summary=''
   if(selected&&active()){
     const first=Math.min(...ids.map(i=>totals.first[i]).filter(m=>m>=0))
     const stats:Record<string,string>={
       sun:Math.round(avg*100)+'% mean beam · first light '+(isFinite(first)?clock(first):'none'),
       first:'First lit segment '+(isFinite(first)?clock(first):'none'),
       total:(avg*8).toFixed(1)+' equivalent hours',
       wind:Math.round(avg*100)+'/100 exposure index',
       trees:Math.round(avg*100)+'% · '+valid.length+'/'+ids.length+' segments covered',
       elevation:Math.round(1350+avg*1250)+' m mean elevation',
       slope:(avg*45).toFixed(1)+'° mean terrain slope',
       aspect:'See segment colors for orientation',
       ridge:(avg*30-15).toFixed(1)+' m relative relief',
       lift:Math.round(avg*1500)+' m mean distance'
     }
     summary=selected.name+' · '+(valid.length?stats[key]:'No segment data')
   }
   $('modelNote').textContent=note[key];$('modelResult').textContent=summary
   shade(now.az,now.alt,key==='sun'?factor:-1)
   version++
 }
 function close(){
   menu.hidden=true;shade(0,0,-1);version++
 }
 async function open(){
   if(!menu.hidden){close();return}
   menu.hidden=false;trails.checked=true;compact(false)
   if(!selected)overview(false)
   try{
     table??=await packed('segments') as Table
     $('layer').removeAttribute('disabled')
     refresh()
   }catch{$('modelNote').textContent='Terrain table unavailable. Close and reopen to retry.'}
 }
 function compact(on:boolean){
   menu.classList.toggle('compact',on)
   $('compact').setAttribute('aria-expanded',String(!on))
 }
 $('compact').onclick=()=>compact(!menu.classList.contains('compact'))
 $('analyze').onclick=open;$('exitAnalysis').onclick=close
 $('flat').onclick=()=>overview(true);$('oblique').onclick=()=>overview(false)
 $('opacity').oninput=()=>version++
 date.onchange=refresh
 for(const e of [layer,time,dir,speed,cloud])e.oninput=refresh
 trails.addEventListener('change',()=>{if(!trails.checked)close()})
 return {open,close,get active(){return active()},get version(){return version},
 get opacity(){return menu.hidden?.87:+input('opacity').value/100},
 select(r:typeof selected){if(selected!==r){selected=r;if(r&&innerWidth<=760)compact(true);refresh()}},
 color(id:number,dist:number){
   const a=table?.index[id]
   return a?colors[a[0]+Math.min(a[1]-1,Math.floor(dist/a[2]))]:0x77818c
 }}
}
