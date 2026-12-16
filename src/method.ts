import {packed} from './buildings'
import {solarDay,clock,beam,wind,indices,pacificDay,type Table} from './physics'
const $=(id:string)=>document.getElementById(id)!
const control=(id:string)=>$(id) as HTMLInputElement
const names=['N','NE','E','SE','S','SW','W','NW']
const average=(a:number[])=>a.reduce((s,x)=>s+x,0)/a.length
const label=(x:number,y:number,text:string,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+text+'</text>'
function chart(id:string,title:string,series:[number[],string][],low:number,high:number,unit:string,ticks:string[]){
 const width=innerWidth<660?440:940,h=150
 let html=''
 for(const f of [0,.5,1]){
   const y=15+h*(1-f)
   html+=label(65,y+5,Math.round(low+f*(high-low))+unit,'end')+'<path d="M75 '+y+' H'+(width-24)+'" stroke="#d6e1ea"/>'
 }
 ticks.forEach((s,i)=>html+=label(75+(width-105)*i/(ticks.length-1),194,s))
 for(const [data,color] of series){
   const pts=data.map((x,i)=>[75+(width-105)*i/Math.max(1,data.length-1),15+h*(high-x)/Math.max(.001,high-low)].join(',')).join(' ')
   html+='<polygon points="75,165 '+pts+' '+(width-30)+',165" fill="'+color+'" opacity=".09"/><polyline points="'+pts+'" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" fill="none"/>'
 }
 return '<svg viewBox="0 0 '+width+' 206" role="img" aria-label="'+title+'" id="'+id+'">'+html+'</svg>'
}
async function main(){
 const [table,doc]:[Table,{runs:{name:string,ways:Record<string,string>,profile?:number[],partial?:boolean}[]}]=await Promise.all([packed('segments'),fetch('./data/runs.json').then(r=>r.json())])
 const picker=$('example') as HTMLSelectElement
 const runs=doc.runs.filter(r=>r.profile)
 const params=new URLSearchParams(location.search)
 for(const r of runs)picker.add(new Option(r.name,r.name))
 picker.value=params.get('run')||'Shooting Star Ridge'
 if(!picker.value)picker.selectedIndex=0
 control('when').value=params.get('date')||pacificDay()
 for(const [id,param,limit,suffix] of [['loss','cloud',100,'%'],['mph','mph',60,'']] as const){
   const v=Number(params.get(param))
   if(!params.has(param)||!Number.isInteger(v)||v<0||v>limit)continue
   const select=$(id) as HTMLSelectElement
   if(!Array.from(select.options).some(o=>+o.value===v))select.add(new Option(v+suffix,String(v)))
   select.value=String(v)
 }
 if(!control('when').validity.valid)control('when').value=pacificDay()
 $('status').textContent=''
 function update(){
   const run=runs[picker.selectedIndex],ids=indices(table,run.ways)
   const groups=Object.keys(run.ways).filter(w=>table.index[w]).map(w=>indices(table,{[w]:''}))
   const elev=(i:number)=>table.rows[i][2]
   for(const g of groups)if(elev(g[0])<elev(g.at(-1)!))g.reverse()
   groups.sort((a,b)=>elev(b[0])-elev(a[0]))
   const line=run.partial?groups.sort((a,b)=>b.length-a.length)[0]:groups.flat()
   const heights=line.map(elev),angles=line.map(i=>table.rows[i][3])
   const lo=Math.floor(Math.min(...heights)/10)*10,hi=Math.ceil(Math.max(...heights)/10)*10
   const ticks=['Top','Halfway','Bottom']
   $('profile').innerHTML=chart('height','Elevation',[ [heights,'#126b92'] ],lo,hi,' m',ticks)+chart('pitch','Terrain slope',[[angles,'#007664']],0,Math.ceil(Math.max(...angles)/10)*10,'°',ticks)
   $('drop').textContent=ids.length+' segments · '+average(angles).toFixed(1)+'° mean terrain slope'
   $('terrainNote').textContent=ids.filter(i=>table.rows[i][7]!==null).length+' of '+ids.length+' sections have canopy estimates.'+(run.partial?' Profile shows the longest section.':'')
   if(!control('when').validity.valid)control('when').value=pacificDay()
   const samples=solarDay(control('when').value||pacificDay()).samples
   const loss=Number(control('loss').value)
   const strength=samples.map(s=>ids.map(i=>beam(table,i,s)))
   const share=strength.map(v=>100*v.filter(b=>b>0).length/v.length)
   const energy=strength.map(v=>average(v)*(100-loss))
   const first=share.findIndex(x=>x>0)
   $('first').textContent=first<0?'No direct sun':'First light · '+clock(samples[first].minutes)+' PT'
   $('timeline').innerHTML=chart('light','Sunlit share and beam strength',[[share,'#126b92'],[energy,'#ce7b08']],0,100,'%',[0,.25,.5,.75,1].map(f=>clock(samples[Math.round(f*(samples.length-1))].minutes)))
   $('sunText').textContent=(energy.reduce((a,b)=>a+b,0)/600).toFixed(2)+' equivalent hours of direct light. At peak coverage, '+Math.round(Math.max(...share))+'% of sampled sections have a clear line to the sun.'
   const values=names.map((_,k)=>average(ids.map(i=>wind(table,i,k*45,+control('mph').value)/60*100)))
   let rose=''
   for(const r of [25,50,75,100])rose+='<circle cx="145" cy="145" r="'+r+'" stroke="#cbdde4" fill="none"/>'
   values.forEach((v,i)=>{
     const a=i*Math.PI/4,x=Math.sin(a),y=-Math.cos(a)
     rose+='<path d="M145 145 l'+v*x+' '+v*y+'" stroke="#117c7d" stroke-width="11" stroke-linecap="round"/>'+label(145+x*128,150+y*128,names[i])
   })
   $('windGraph').innerHTML='<svg viewBox="0 0 290 290" role="img" aria-label="Wind exposure by direction on a 0 to 100 scale">'+rose+'</svg>'
   const k=values.indexOf(Math.max(...values)),j=values.indexOf(Math.min(...values))
   $('windText').textContent='Highest from '+names[k]+' · '+values[k].toFixed(1)+'/100. Lowest from '+names[j]+' · '+values[j].toFixed(1)+'/100.'
 }
 document.querySelectorAll('select,input').forEach(e=>e.addEventListener('change',update))
 window.addEventListener('resize',update);update()
}
main().catch(e=>{$('status').textContent='Terrain data unavailable. Reload to retry.';console.error(e)})
