import type {View} from './camera'
type Run={name:string,ways:Record<string,string>,aliases:string[],uncertain:boolean,partial?:boolean,length:number,drop:number,avg:number,steep:number|null,face:string,profile:number[],start:number[]}
type Place=[number,string,number[][]]
type Lift={name:string,path:number[][]}
type Entry={name:string,kind:string,run?:Run,view?:View,lift?:number,aliases?:string[]}
export const symbols:Record<string,string>={easy:'● Easy',novice:'● Novice',intermediate:'■ Intermediate',advanced:'◆ Advanced',expert:'◆◆ Expert',park:'▲ Park'}
const byId=(id:string)=>document.getElementById(id)!
const slug=(s:string)=>s.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-')
const difficulty=(r:Run)=>[...new Set(Object.values(r.ways))].map(d=>symbols[d]||d).join(' / ')
const mapLink='https://www.skihood.com/explore/trail-maps'
export async function explorer(paths:[number,string,string,number[][]][],views:View[],go:(v:View,i:number)=>void,lift:(i:number)=>void){
 const load=async(name:string)=>(await fetch('./data/'+name+'.json')).json()
 const [{runs,unlocated},{lines},{sites,lots}]:[{runs:Run[],unlocated:string[]},{lines:Lift[]},{sites:Place[],lots:Place[]}]=await Promise.all([load('runs'),load('lifts'),load('meadows')])
 const entries:Entry[]=[],byWay=new Map<number,Run>()
 const geometry=new Map(paths.map(([id,,,p])=>[id,p]))
 function fit(name:string,points:number[][],radius=0):View{
   const axis=(k:number)=>points.map(p=>p[k])
   const x=axis(0),z=axis(1),w=Math.max(...x)-Math.min(...x),h=Math.max(...z)-Math.min(...z)
   const phone=innerWidth<=760||innerHeight<=580
   const dual=!byId('analysis').hidden&&!phone
   const range=radius||Math.max(220,w*(phone?2.25:1.95)*innerHeight/(phone?innerWidth:innerWidth-(dual?630:425)),h*(phone?3.8:2.22))
   return [name,Math.min(...x)+w/2-(phone?0:range*(dual?18:111)/innerHeight),Math.min(...z)+h/2+(phone?range*.086:0),range,180,radius?42:62]
 }
 for(const r of runs){
   for(const key of Object.keys(r.ways))byWay.set(+key,r)
   entries.push({name:r.name,kind:r.profile?'Run':'Area',run:r,aliases:r.aliases})
 }
 for(const [i,l] of lines.entries())entries.push({name:l.name,kind:'Chairlift',lift:i})
 for(const [id,name,p] of [...sites,...lots])if(name)entries.push({name:name==='Sahale'?'Sahale Lodge':name,kind:lots.some(l=>l[0]===id)?'Parking':'Building',view:fit(name,p,lots.some(l=>l[0]===id)?680:165)})
 entries.push({name:'Ballroom Carpet',kind:'Conveyor location',view:['Ballroom Carpet',2389,471,175,180,45]})
 views.forEach((v,i)=>{if(![4,12,13,15,16].includes(i))entries.push({name:v[0],kind:'View',view:v})})
 entries.unshift({name:'Mt. Hood Meadows',kind:'Trail map',aliases:['overview','mhm'],view:['Meadows',2520,-640,6450,180,63]})
 for(const name of unlocated)entries.push({name,kind:'Official map only'})
 const search=byId('query') as HTMLInputElement,drawer=byId('finder'),list=byId('matches'),card=byId('runInfo')
 const filter=byId('level') as HTMLSelectElement,trails=byId('trails') as HTMLInputElement
 const read=(key:string):string[]=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
 const save=(k:string,v:string[])=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
 const saved=new Set(read('saved')),recent=read('recent')
 const id=(e:Entry)=>slug(e.kind+'-'+e.name)
 let tab='',selected:Run|undefined,version=0
 const matches=(d:string)=>!filter.value||filter.value===d||(d==='novice'&&filter.value==='easy')
 function favorite(e:Entry){
   const b=document.createElement('button'),key=id(e)
   b.className='star'
   const paint=()=>{b.textContent=saved.has(key)?'★':'☆';b.setAttribute('aria-label',(saved.has(key)?'Unsave ':'Save ')+e.name)}
   b.onclick=()=>{if(saved.has(key))saved.delete(key);else saved.add(key);save('saved',[...saved]);paint();render();if(selected===e.run&&e.run)details(e.run)}
   paint();return b
 }
 function details(r:Run){
   const feet=(byId('feet') as HTMLInputElement).checked
   const fmt=(x:number)=>Math.round(x*(feet?3.28084:1)).toLocaleString('en-US')+(feet?' ft':' m')
   let html=''
   if(r.profile){
     const h=r.profile,lo=Math.min(...h),hi=Math.max(...h)
     const curve=h.map((y,i)=>i*260/(h.length-1)+','+(5+61*(hi-y)/Math.max(1,hi-lo))).join(' ')
     const dist=(l:Lift)=>Math.hypot(l.path.at(-1)![0]-r.start[0],l.path.at(-1)![1]-r.start[1])
     const near=[...lines].sort((a,b)=>dist(a)-dist(b))[0]
     html='<div class="metrics">'+[['Length',fmt(r.length)],['Vertical',fmt(r.drop)],['Mean pitch',r.avg+'°'],['Max over 50 m',r.steep===null?'—':r.steep+'°']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div>'+
       '<div class="scale">'+fmt(h[0])+' <span>'+r.face+' facing</span> '+fmt(h.at(-1)!)+'</div><svg viewBox="0 0 260 74" role="img" aria-label="Elevation along run, top to bottom"><polygon points="0,74 '+curve+' 260,74" fill="#94dffa30"/><polyline points="'+curve+'" stroke="#98e3ff" stroke-width="2.5" fill="none"/></svg>'+
       (r.partial?'<small>Profile covers the longest mapped section.</small>':'')+
       '<div>Nearest lift top · '+near.name+'<br><small>'+fmt(dist(near))+' straight line to start · access unverified</small></div>'
   }else html='<p>Mapped area only. No downhill profile available.</p>'
   byId('runBody').innerHTML='<small>MT. HOOD MEADOWS</small><h2></h2><div>'+difficulty(r)+'</div>'+html+
    '<small>'+(r.uncertain?'Map match uncertain. ':'')+'Estimates from mapped terrain. Grooming and opening status unknown.</small><a target="_blank" rel="noopener" href="'+mapLink+'">Official trail map ↗</a>'
   byId('runBody').querySelector('h2')!.textContent=r.name
   byId('runBody').prepend(favorite(entries.find(e=>e.run===r)!))
 }
 byId('moreRuns').onclick=()=>byId('explore').click()
 function clear(){
   if(selected){selected=undefined;version++;if(location.hash.startsWith('#run-'))history.replaceState(null,'','#4')}
   card.hidden=true;drawer.hidden=true
 }
 function choose(e:Entry){
   const key=id(e),i=recent.indexOf(key)
   if(i>=0)recent.splice(i,1)
   recent.unshift(key);save('recent',recent.slice(0,12))
   clear();search.blur()
   if(e.run){
     const r=e.run
     selected=r;version++;trails.checked=true
     const p=Object.keys(r.ways).flatMap(i=>geometry.get(+i)!)
     go(fit(r.name,p),4)
     history.replaceState(null,'','#run-'+slug(r.name))
     card.hidden=false;details(r)
   }else if(e.lift!==undefined)lift(e.lift)
   else if(e.view){
     if(e.kind==='Trail map'){trails.checked=true;filter.value='';version++;e.view[3]=Math.max(6450,8100*innerHeight/innerWidth)}
     if(['Building','Parking'].includes(e.kind))(byId('buildings') as HTMLInputElement).checked=true
     go(e.view,Math.max(0,views.includes(e.view)?views.indexOf(e.view):4))
   }else window.open(mapLink,'_blank','noopener')
 }
 function render(){
   list.replaceChildren()
   const q=slug(search.value.trim()).replaceAll('-','')
   const results=entries.filter(e=>[e.name,...e.aliases||[]].some(n=>slug(n).replaceAll('-','').includes(q))&&
     (!filter.value||e.run&&Object.values(e.run.ways).some(matches))&&
     (!tab||tab==='saved'&&saved.has(id(e))||tab==='recent'&&recent.includes(id(e))||tab==='runs'&&e.run||tab==='chairs'&&e.lift!==undefined))
   if(tab==='recent')results.sort((a,b)=>recent.indexOf(id(a))-recent.indexOf(id(b)))
   byId('count').textContent=results.length+' results'
   if(!results.length)list.textContent='No matches. Try All or clear the difficulty filter.'
   for(const e of results){
     const row=document.createElement('div'),btn=document.createElement('button'),note=document.createElement('small')
     btn.textContent=e.name;note.textContent=e.run?difficulty(e.run)+(e.run.uncertain?' · Unconfirmed':''):e.kind
     btn.append(note);btn.onclick=()=>choose(e)
     row.append(btn,favorite(e));list.append(row)
   }
   list.scrollTop=0
 }
 function switchTab(value:string){
   tab=value
   for(const b of document.querySelectorAll<HTMLButtonElement>('#tabs button'))b.classList.toggle('active',b.value===tab)
   render()
 }
 for(const b of document.querySelectorAll<HTMLButtonElement>('#tabs button'))b.onclick=()=>{filter.value='';version++;switchTab(b.value)}
 filter.onchange=()=>{version++;trails.checked=true;switchTab(filter.value?'runs':'')}
 search.oninput=()=>{if(tab==='recent'||tab==='saved')switchTab('');else render()}
 search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
 byId('explore').onclick=()=>{
   drawer.hidden=!drawer.hidden
   if(drawer.hidden)return
   byId('guide').hidden=byId('panel').hidden=true
   search.value='';switchTab('');search.focus()
 }
 byId('closeFinder').onclick=()=>drawer.hidden=true
 byId('closeRun').onclick=clear
 byId('feet').addEventListener('change',()=>{if(selected)details(selected)})
 trails.addEventListener('change',()=>{if(!trails.checked)clear()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape')clear()})
 function open(r:Run){choose(entries.find(e=>e.run===r)!)}
 return {byWay,open,clear,matches,get selected(){return selected},get version(){return version},
 initial(hash:string){const e=entries.find(e=>e.run&&'#run-'+slug(e.name)===hash);if(e)choose(e);else if(hash==='#meadows')choose(entries[0])}}
}
