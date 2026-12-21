'use strict';
const CFG={"preview":false,"flat":false,"img":"https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"}, DATA=window.EMG_DATA;
// Hiten Thakkar, https://www.instagram.com/p/DhNy3jjgEF1/ (Day 5 follows the exercise slide)
const hybridId=DATA.programs.push({
  name:'5-Day Hybrid Workout Split',
  rest:{SAT:'Active recovery, no extra cardio.',SUN:'Rest or take an easy 20–30 min walk.'},
  days:[
    {d:'MON',t:'Upper Strength',f:'Upper body strength · 15 min moderate incline treadmill walk',x:[
      ['Flat barbell bench press','4 × 5–6'],['Weighted pull-ups','4 × 5–6'],['Barbell overhead press','4 × 5–6'],
      ['Barbell bent-over row','4 × 6–8'],['Incline dumbbell press','3 × 8–10'],['Face pull','3 × 12–15']]},
    {d:'TUE',t:'Lower Strength',f:'Lower body strength · 20 min moderate stationary cycling',x:[
      ['Barbell back squat','4 × 5–6'],['Romanian deadlift','4 × 6–8'],['Leg press','3 × 8–10'],
      ['Lying leg curl','3 × 10–12'],['Standing calf raise','4 × 12–15']]},
    {d:'WED',t:'Conditioning + Core',f:'Intervals and core · No additional cardio',x:[
      ['Rowing machine intervals','5 × 250 m'],['Sled push','5 × 20–30 m'],['Battle ropes','5 × 30 s'],['Farmer’s walk','4 × 30–40 m'],
      ['Hanging knee raise','3 × 12–15'],['Plank','3 × 45–60 s']]},
    {d:'THU',t:'Upper Hypertrophy',f:'Upper body hypertrophy · 15 min moderate incline treadmill walk',x:[
      ['Incline dumbbell press','3 × 8–12'],['Chest-supported row','3 × 8–12'],['Machine chest press','3 × 10–12'],
      ['Lat pulldown','3 × 10–12'],['Lateral raise','3 × 12–15'],['Cable biceps curl','3 × 12–15'],['Triceps rope pushdown','3 × 12–15']]},
    {d:'FRI',t:'Arm Specialization',f:'Biceps and triceps · 20 min moderate stationary cycling',x:[
      ['Barbell curl, straight bar','4 × 6–8'],['Incline dumbbell curl','3 × 8–12'],['Hammer curl','3 × 10–12'],
      ['Triceps rope pushdown','4 × 8–12'],['Overhead dumbbell tricep extension','3 × 10–12'],['Close-grip bench press','3 × 8–10']]}
  ]
})-1;
// Keep archived positions available for historical workout summaries.
const P=DATA.programs.map((p,i)=>({...p,name:({1:'6-Day PPL',2:'4-Day PPL'})[i]||p.name}));
const programIDs=[1,2,3,4,5,6,hybridId].sort((a,b)=>P[a].name.localeCompare(P[b].name,undefined,{numeric:true}));
function selectedProgram(name){
  if(name==='6-Days PPL')return 1;
  const id=P.findIndex((p,i)=>p.name===name||DATA.programs[i].name===name);
  return id===7?1:programIDs.includes(id)?id:6;
}
const API='https://yrbqyewpvnghlmslausy.supabase.co/functions/v1/fitness-pin';
const APIKEY='sb_publishable_DjfQR_JGRKXmDAnPsVbzzw_y2GE788y';
// Same movement, different spelling across programs: one shared history.
const ALIAS={'Lateral raises':'Lateral raise','Flat dumbbell chest press':'Flat dumbbell press','Dumbbell flyes':'Flat dumbbell fly','Reverse pec dec (rear delts)':'Reverse machine fly','Lat pulldown':'Wide-grip lat pulldown'};
const canon=n=>{const c=String(n).replace('&deg;','°').replace(/\s*\*$/,'').trim();return ALIAS[c]||c};

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mem={};
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?(k in mem?mem[k]:d):JSON.parse(v)}catch{return k in mem?mem[k]:d}};
let storageBroken=false;
const put=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{storageBroken=true}};

/* ---------- data ---------- */
const keyOf=x=>JSON.stringify([x.name,x.date,Number(x.weight)]);
function valid(x){return x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&typeof x.date==='string'&&x.date.length<=40&&/^\d{4}-\d{2}-\d{2}/.test(x.date)&&!isNaN(Date.parse(x.date))&&x.weight!==''&&x.weight!==null&&Number(x.weight)>=0&&Number(x.weight)<=5000}
function rec(x){const r={name:x.name,date:x.date,weight:Number(x.weight),u:Number(x.u)||0};if(Number(x.reps)>0)r.reps=Math.round(Number(x.reps));if(Number(x.set)>0)r.set=Math.round(Number(x.set));if(x.del)r.del=1;r.key=typeof x.key==='string'?x.key:keyOf(r);return r}
let db=new Map();
function load(){
  for(const x of get('emg-logs-v3',[]))if(valid(x)){const r=rec(x);if(x.ok)r.ok=x.ok;db.set(r.key,r)}
  // Records written by the previous version of the app (same browser).
  let old=[];try{old=JSON.parse(localStorage.getItem('emg-preview-logs')||'[]')}catch{}
  if(Array.isArray(old))for(const x of old)if(valid(x)){const r=rec(x);if(!db.has(r.key))db.set(r.key,r)}
}
function save(){
  put('emg-logs-v3',[...db.values()]);
  // Mirror in the old format so rolling back to the previous version loses nothing.
  put('emg-preview-logs',alive().map(({name,weight,date})=>({name,weight,date})));
}
const alive=()=>[...db.values()].filter(r=>!r.del).sort((a,b)=>a.date.localeCompare(b.date));
// Local calendar day. Date-only strings are already local; timestamps get converted.
const dayOf=s=>{if(s.length===10)return s;const d=new Date(s);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const today=()=>dayOf(new Date().toISOString());
const nice=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const num=n=>Number(n.toFixed(1)).toLocaleString('en-US');
const setKind=r=>r.key?.startsWith('ios-w-')?'Warm-up':r.key?.startsWith('ios-d-')?'Drop':'';
const workingSets=()=>alive().filter(r=>!setKind(r));
const history=name=>workingSets().filter(r=>canon(r.name)===name);
function byDay(rows){const m=new Map();for(const r of rows){const d=dayOf(r.date);if(!m.has(d))m.set(d,[]);m.get(d).push(r)}for(const v of m.values())v.sort((a,b)=>(a.set||99)-(b.set||99)||a.date.localeCompare(b.date));return m}

/* ---------- program helpers ---------- */
function target(s){let m=s.match(/(\d+)\s*×\s*(\d+)(?:[–-](\d+))?\s*([sm])?/);if(m)return{n:+m[1],lo:+m[2],hi:+(m[3]||m[2]),sec:m[4]==='s',meters:m[4]==='m'};m=s.match(/(\d+)\s*reps/);return{n:1,lo:m?+m[1]:10,hi:m?+m[1]:10,sec:false}}
const isCompound=n=>/press|squat|deadlift|row|pulldown|lunge|thrust|clean|swing|thruster|high pull/i.test(n)&&!/french|tricep/i.test(n);
const isLower=n=>/leg press|squat|deadlift|hip thrust/i.test(n)&&!/goblet/i.test(n);
const isBody=n=>/crunch|plank|push-up|dips|leg raise|twist/i.test(n)&&!/cable|machine/i.test(n);
const restFor=n=>isCompound(n)?get('emg-rest-c',150):get('emg-rest-i',90);
function suggestion(name,t){
  const days=[...byDay(history(name))].filter(([d])=>d<today());
  if(!days.length)return{text:'First time. Pick a load you could do for 1–2 more reps.',last:null};
  const [d,sets]=days.at(-1);
  const summary=sets.map(s=>num(s.weight)+(s.reps?'×'+s.reps:' lb')).join(', ');
  const withReps=sets.filter(s=>s.reps);
  const last={d,sets,summary};
  if(!withReps.length)return {last,text:'Log reps today to start personalized targets.'};
  const top=Math.max(...withReps.map(x=>x.weight)),unit=t.meters?'meters':t.sec?'seconds':'reps';
  const complete=sets.length>=t.n&&sets.slice(0,t.n).every(x=>x.weight===top&&x.reps>=t.hi);
  const increase=complete&&top>0&&!t.sec&&!t.meters;
  let bumped=false;
  const plan=Array.from({length:t.n},(_,i)=>{
    const prev=sets[i]||withReps.at(-1);
    const w=increase?top+(isLower(name)?10:5):prev.weight;
    let r=increase?t.lo:Math.min(t.hi,prev.reps||t.lo);
    if(!increase&&!bumped&&prev.reps&&r<t.hi){
      r=Math.min(t.hi,r+(t.sec?5:1));bumped=true;
    }
    return {w,r};
  });
  const reason=increase?'All targets met. Try the next load.':bumped?'Add '+(t.meters?'one meter':t.sec?'up to 5 seconds':'one rep')+' on one set.':'Repeat with controlled form.';
  const targetText=plan.map(x=>num(x.w)+' × '+x.r).join(' · ');
  return {last,plan,text:reason+' Target (lb × '+unit+') · '+targetText};
}

/* ---------- state ---------- */
const WD=['SUN','MON','TUE','WED','THU','FRI','SAT'];
let pi=selectedProgram(get('emg-program',''));
let di=0,restDay=false,open=-1,extra={},drafts={},view='train',renderedOn=today();
function pickToday(){const days=P[pi].days,i=days.findIndex(x=>x.d===WD[new Date().getDay()]);const weekly=days.some(x=>WD.includes(x.d));restDay=weekly&&i<0;di=i>=0?i:weekly?nextDay():Math.min(get('emg-day-'+pi,0),days.length-1);open=-1}
function nextDay(){const days=P[pi].days,now=new Date().getDay();for(let k=1;k<8;k++){const i=days.findIndex(x=>x.d===WD[(now+k)%7]);if(i>=0)return i}return 0}

/* ---------- images ---------- */
function urls(name){const p=DATA.photos[name];if(p&&CFG.inline)return[0,1].map(i=>CFG.inline[p[0]+'__'+i]);if(p)return[0,1].map(i=>CFG.img+p[0]+(CFG.flat?'__':'/')+i+'.jpg');return !CFG.preview&&DATA.old[name]?['https://workout.emgit.net'+DATA.old[name]]:[]}
function thumb(name){const u=urls(name);return u.length?`<button class="thumb" data-act="photo" data-name="${esc(name)}" aria-label="Show ${esc(name)} technique photos"><img loading="lazy" src="${esc(u[0])}" alt=""></button>`:'<span class="thumb none" aria-hidden="true">'+esc(name[0])+'</span>'}

/* ---------- train view ---------- */
const todays=name=>byDay(history(name)).get(today())||[];
function setCount(name,t,i){return Math.max(t.n+(extra[pi+'-'+di+'-'+i]||0),todays(name).length)}
function card(i){
  const [raw,s,side]=P[pi].days[di].x[i],name=canon(raw),t=target(s),done=todays(name),sug=suggestion(name,t),isOpen=open===i,n=setCount(name,t,i),complete=done.length>=t.n;
  let rows='';
  if(isOpen)for(let k=0;k<n;k++){
    const e=done[k],prev=sug.last&&(sug.last.sets[k]||sug.last.sets.at(-1)),dk=name+'|'+k,dr=drafts[dk]||{};
    const w=e?e.weight:dr.w??done.at(-1)?.weight??prev?.weight??(isBody(name)?0:'');
    const r=e?(e.reps||''):dr.r??prev?.reps??done.at(-1)?.reps??t.lo;
    rows+=`<div class="set ${e?'logged':''}" data-k="${k}"><span class="sn">${k+1}</span>
<div class="step"><button data-act="step" data-for="w" data-v="-5" ${e?'disabled':''} aria-label="Minus 5 pounds">−</button><input data-f="w" inputmode="decimal" type="number" min="0" step="any" value="${w}" placeholder="lb" aria-label="Set ${k+1} weight in pounds" ${e?'disabled':''}><button data-act="step" data-for="w" data-v="5" ${e?'disabled':''} aria-label="Plus 5 pounds">+</button></div>
<span class="x">×</span><input class="reps" data-f="r" inputmode="numeric" type="number" min="1" value="${r}" aria-label="Set ${k+1} ${t.meters?'meters':t.sec?'seconds':'reps'}" ${e?'disabled':''}>
<button class="tick" data-act="${e?'unlog':'log'}" ${e?`data-key="${esc(e.key)}"`:''} aria-label="${e?'Undo set':'Log set'} ${k+1}" aria-pressed="${!!e}">✓</button></div>`;
  }
  return `<article class="ex ${isOpen?'open':''} ${complete?'complete':''}" data-i="${i}">
<div class="exhead">${thumb(name)}<button class="exmain" data-act="toggle" aria-expanded="${isOpen}"><b>${esc(name)}</b><small>${esc(s)}${side?' · per side':''}</small></button><span class="count">${complete?'✓':done.length+'/'+t.n}</span></div>
${isOpen?`<div class="exbody"><p class="last">${sug.last?'<span>'+esc(nice(sug.last.d))+'</span> '+esc(sug.last.summary):'No earlier sessions'}</p><p class="tip">${esc(sug.text)}</p>${sug.plan&&!complete?'<button class="ghost full" data-act="usePlan">Apply to untouched sets</button>':''}
<div class="cols"><span></span><span>Weight (lb)</span><span></span><span>${t.meters?'Meters':t.sec?'Seconds':'Reps'}</span><span></span></div>${rows}
<div class="exfoot"><button class="ghost" data-act="addset">+ Set</button><button class="ghost" data-act="timer" data-s="${restFor(name)}">Rest ${mmss(restFor(name))}</button><button class="ghost" data-act="chart" data-name="${esc(name)}">Progress</button></div></div>`:''}</article>`;
}
function progressBar(){const day=P[pi].days[di];let a=0,b=0;for(const [raw,s] of day.x){const t=target(s);b+=t.n;a+=Math.min(t.n,todays(canon(raw)).length)}return `<div class="bar"><i style="width:${b?a/b*100:0}%"></i></div><small>${a} of ${b} sets today${a===b&&b?' · Session done 💪':''}</small>${a===b&&b?summaryButton():''}`}
function renderTrain(){
  const p=P[pi],day=p.days[di];
  $('#train').innerHTML=`<div class="top"><label class="sel"><span>Program</span><select data-change="program">${programIDs.map(i=>`<option value="${i}" ${i===pi?'selected':''}>${esc(P[i].name)}</option>`).join('')}</select></label></div>
<div class="days">${p.days.map((x,i)=>`<button data-act="day" data-i="${i}" class="${i===di?'on':''}" aria-pressed="${i===di}"><b>${esc(WD.includes(x.d)?x.d:'Day '+(i+1))}</b><small>${esc(x.t)}</small></button>`).join('')}</div>
${restDay?`<div class="note"><b>Rest day.</b> ${esc(p.rest?.[WD[new Date().getDay()]]||'')} Next up: ${esc(day.d)} ${esc(day.t)}, shown below.</div>`:''}
<h1>${esc(day.t)}</h1><p class="muted">${esc(day.f)}${pi===hybridId?' · Daily goal: 8,000–10,000 steps':''}${pi===hybridId&&day.d==='WED'?' · Use 0 lb for unweighted rounds':' · leave 1–2 reps in reserve'}</p>
<div id="prog">${progressBar()}</div>${day.x.map((_,i)=>card(i)).join('')}`;
  // Keep the selected day visible when the strip scrolls.
  const on=$('.days .on'),strip=on.parentElement;strip.scrollLeft=on.offsetLeft-strip.offsetLeft-(strip.clientWidth-on.offsetWidth)/2;
}
// Redraw one card only, so values typed elsewhere are never wiped.
function redraw(i){const el=$(`.ex[data-i="${i}"]`);if(el)el.outerHTML=card(i);$('#prog').innerHTML=progressBar()}

/* ---------- history view ---------- */
let hx='',metric='w',range='0',shown=10;
function chart(){
  const names=[...new Set(workingSets().map(r=>canon(r.name)))].sort();
  if(!names.length)return '<article class="card"><p class="muted">Log a set, or sign in under Settings to pull your saved records.</p></article>';
  if(!names.includes(hx))hx=names[0];
  const calc={w:s=>Math.max(...s.map(x=>x.weight)),e:s=>{const v=s.filter(x=>x.reps&&x.reps<=15).map(x=>x.weight*(1+x.reps/30));return v.length?Math.max(...v):null},v:s=>{const v=s.filter(x=>x.reps);return v.length?v.reduce((a,x)=>a+x.weight*x.reps,0):null}}[metric];
  let pts=[...byDay(history(hx))].map(([d,s])=>({d,t:Date.parse(d+'T12:00:00'),y:calc(s)})).filter(p=>p.y!==null);
  if(range!=='0')pts=pts.filter(p=>p.t>=Date.now()-range*864e5);
  const opt=(v,cur,l)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(l)}</option>`;
  const controls=`<div class="controls"><label class="sel wide"><span>Exercise</span><select data-change="hx">${names.map(n=>opt(n,hx,n)).join('')}</select></label><label class="sel"><span>Measure</span><select data-change="metric">${opt('w',metric,'Top weight')}${opt('e',metric,'Est. 1-rep max')}${opt('v',metric,'Volume')}</select></label><label class="sel"><span>Range</span><select data-change="range">${opt('0',range,'All time')}${opt('30',range,'30 days')}${opt('90',range,'90 days')}</select></label></div>`;
  if(!pts.length)return `<article class="card">${controls}<p class="muted">Nothing to plot here yet. Estimated max and volume need sets with reps.</p></article>`;
  const ys=pts.map(p=>p.y),mn=Math.min(...ys),mx=Math.max(...ys),pad=Math.max(5,(mx-mn)*.15),lo=Math.max(0,mn-pad),hi=mx+pad,W=340,H=190,L=44,R=10,T=10,B=24,a=pts[0].t,z=pts.at(-1).t;
  const X=t=>a===z?(L+W-R)/2:L+(t-a)/(z-a)*(W-L-R),Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const grid=[0,1,2,3].map(i=>lo+(hi-lo)*i/3).map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${num(Math.round(v))}</text>`).join('');
  const lab=(p,anchor)=>`<text x="${X(p.t)}" y="${H-6}" text-anchor="${anchor}">${new Date(p.t).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</text>`;
  const delta=ys.at(-1)-ys[0];
  return `<article class="card">${controls}<div class="metrics"><div><small>Latest</small><strong>${num(Math.round(ys.at(-1)*10)/10)}</strong></div><div><small>Best</small><strong>${num(Math.round(mx*10)/10)}</strong></div><div><small>Change</small><strong>${delta>0?'+':''}${num(delta)}</strong></div></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(hx)} over time">${grid}${a===z?lab(pts[0],'middle'):lab(pts[0],'start')+lab(pts.at(-1),'end')}<path d="${pts.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+','+Y(p.y).toFixed(1)).join('')}"/>${pts.map(p=>`<circle cx="${X(p.t)}" cy="${Y(p.y)}" r="3.5"><title>${esc(nice(p.d))}: ${num(p.y)} lb</title></circle>`).join('')}</svg><p class="muted">${pts.length} session${pts.length>1?'s':''} · lb</p></article>`;
}
let panel='Overview',selectedDate=today(),weekShift=0,muscle='',period='Week',periodShift=0;
const groups=['Chest','Back','Shoulders','Biceps','Triceps','Forearms','Core','Quads','Glutes','Hamstrings','Calves'];
// Primary regions only. First matching rule wins.
const regions=[
 [/leg press|squat|lunge/,'Quads Glutes'],[/leg extension/,'Quads'],[/leg curl/,'Hamstrings'],
 [/deadlift|swing/,'Hamstrings Glutes'],[/hip thrust/,'Glutes'],[/calf/,'Calves'],
 [/wrist/,'Forearms'],[/curl/,'Biceps'],[/french|tricep|dips/,'Triceps'],
 [/crunch|leg raise|plank|twist|woodchopper|pass-through/,'Core'],
 [/thruster/,'Quads Shoulders'],[/clean/,'Glutes Shoulders'],[/high pull/,'Back Shoulders'],
 [/shoulder|arnold|push press|halo|reverse.*fly|lateral raise|front raise/,'Shoulders'],
 [/row|pulldown|shrug|pullover/,'Back'],[/press|fly|pec dec|crossover|push-up/,'Chest']
];
function musclesFor(name){
  return regions.find(([re])=>re.test(canon(name).toLowerCase()))?.[1].split(' ')||[];
}
function offsetDate(d,n){
  const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return dayOf(x.toISOString());
}
function monthAt(d,n){
  const x=new Date(d.slice(0,7)+'-01T12:00:00');x.setMonth(x.getMonth()+n);return dayOf(x.toISOString());
}
function monday(n){return dateOffset(7*n-(new Date().getDay()+6)%7)}
function pager(label,shift){
  return `<div class="award"><button data-act="movePeriod" data-n="-1" aria-label="Previous period">‹</button><b>${label}</b><button data-act="movePeriod" data-n="1" aria-label="Next period" ${shift>=0?'disabled':''}>›</button></div>`;
}
function shortDate(d){return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}
function insightTabs(){
  return '<div class="panels">'+['Overview','Muscles','Calendar','Calories'].map(n=>`<button data-act="panel" aria-pressed="${panel===n}">${n}</button>`).join('')+'</div>';
}
function trainingCalendar(){
  const logs=byDay(workingSets()),start=monthAt(selectedDate,0),end=monthAt(start,1);
  const program=P[pi],scheduled=program.days.some(x=>WD.includes(x.d));
  const label=new Date(start+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const first=(new Date(start+'T12:00:00').getDay()+6)%7;
  let cells='<span></span>'.repeat(first),count=0;
  for(let d=start;d<end;d=offsetDate(d,1)){
    const wd=WD[new Date(d+'T12:00:00').getDay()],rest=scheduled&&!program.days.some(x=>x.d===wd);
    const done=logs.has(d);if(done)count++;
    const state=done?'Trained':rest?'Scheduled rest':d>today()?'Upcoming':'No log';
    cells+=`<button data-act="pickDate" data-date="${d}" class="${done?'trained':rest?'rest':''}" aria-pressed="${d===selectedDate}" aria-label="${nice(d)} · ${state}" ${d>today()?'disabled':''}>${Number(d.slice(-2))}</button>`;
  }
  const items=logs.get(selectedDate)||[],names=[...new Set(items.map(x=>canon(x.name)))];
  const rest=scheduled&&!program.days.some(x=>x.d===WD[new Date(selectedDate+'T12:00:00').getDay()]);
  return `<article class="card">${pager(label,start===monthAt(today(),0)?0:-1)}
  <div class="calendar">${'MTWTFSS'.split('').map(x=>'<small>'+x+'</small>').join('')}${cells}</div>
  <p class="muted">${count} training days · <b class="lime">Lime</b> = trained · Blue = planned rest under ${esc(program.name)}. Gray days have no log.</p></article>
  <article class="card"><h2>${nice(selectedDate)}</h2>${names.map(n=>`<p><b>${esc(n)}</b><br><small>${items.filter(r=>canon(r.name)===n).map(r=>num(r.weight)+' lb'+(r.reps?' × '+r.reps+(/plank/i.test(n)?' s':''):'')).join(' · ')}</small></p>`).join('')||(rest?'Scheduled rest · no sets logged':'No sets logged')}</article>`;
}
function silhouette(back,counts){
  const parts=back?[
    ['Back','M1 35L17 42L20 55L11 80L1 87Z'],
    ['Triceps','M21 56Q29 53 30 78L23 79Z'],
    ['Glutes','M1 91Q10 87 16 93L18 109Q9 117 1 109Z'],
    ['Hamstrings','M2 114L18 112L15 144L7 145Z'],
    ['Calves','M7 151L16 149Q22 166 11 180Q5 167 7 151Z']
  ]:[
    ['Chest','M1 44Q10 39 18 46L17 60Q9 66 1 60Z'],
    ['Core','M1 64L14 65L11 90L1 98Z'],
    ['Biceps','M21 56Q30 57 28 75L23 78Q19 70 21 56Z'],
    ['Quads','M3 104L16 97Q21 113 15 142L7 142Z']
  ];
  parts.push(['Shoulders','M14 41Q27 38 28 55L20 55Z'],['Forearms','M24 82L31 80L36 102L32 104Z']);
  const half=`<path fill="#293645" d="M0 29H6L8 36L21 40Q28 42 29 56L32 78L37 102L40 112L37 118L31 108L30 102L21 81L17 63L13 82L18 98Q23 114 16 145Q22 161 15 179L15 190L19 197H8L7 184Q4 164 6 146L1 112L0 111Z"/>`+
    parts.map(([g,d])=>`<path data-act="region" data-group="${g}" fill="${shade(counts[g])}" stroke="${g===muscle?'white':'#10161e'}" d="${d}"><title>${g} · ${counts[g]} sets</title></path>`).join('');
  return `<svg class="anatomy" viewBox="-44 0 88 212" aria-label="${back?'Back':'Front'} muscle map" role="img"><ellipse cx="0" cy="18" rx="10" ry="14" fill="#344457"/>${half}<g transform="scale(-1 1)">${half}</g><text x="0" y="210" text-anchor="middle">${back?'BACK':'FRONT'}</text></svg>`;
}
function shade(n){return n>=8?'#c4f82a':n>=4?'#67caa5':n?'#5695d2':'#415065'}
function musclePanel(){
  const start=monday(weekShift),end=offsetDate(start,6);
  const rows=workingSets().filter(x=>dayOf(x.date)>=start&&dayOf(x.date)<=end);
  const mapped=rows.map(r=>({name:canon(r.name),groups:musclesFor(r.name)}));
  const counts=Object.fromEntries(groups.map(g=>[g,mapped.filter(x=>x.groups.includes(g)).length]));
  const focus=muscle||groups.slice().sort((a,b)=>counts[b]-counts[a])[0];
  const detail=mapped.filter(x=>x.groups.includes(focus)).map(x=>x.name);
  const unknown=mapped.filter(x=>!x.groups.length).length;
  return `<article class="card"><h2>Weekly muscle map</h2>${pager(shortDate(start)+' – '+shortDate(end),weekShift)}
  <div class="bodies">${silhouette(false,counts)}${silhouette(true,counts)}</div>
  <div class="legend">${[0,1,4,8].map((n,i)=>`<span style="border-color:${shade(n)}">${['0','1–3','4–7','8+'][i]} sets</span>`).join('')}</div>
  <div class="award"><b>${focus} · ${counts[focus]} sets</b></div>
  <p class="muted">${[...new Set(detail)].map(n=>esc(n)+' × '+detail.filter(x=>x===n).length).join(' · ')||'No sets logged for this region.'}</p>
  <div class="groupList">${groups.map(g=>`<button data-act="region" data-group="${g}" aria-pressed="${focus===g}">${g} <b style="color:${counts[g]?shade(counts[g]):'#adbacc'}">${counts[g]}</b></button>`).join('')}</div>
  <p class="muted">Estimated primary muscles. A set can count toward multiple regions. ${unknown?unknown+' unmapped sets excluded.':''}</p></article>`;
}
let energyMetric='kcal';
function healthLinked(v){
  return /^[0-9a-f]{64}$/.test(v.healthID)&&Number.isSafeInteger(v.healthMinutes)&&v.healthMinutes>0&&Number.isSafeInteger(v.healthKcal)&&v.healthKcal>0;
}
function reportEnergy(v){
  return healthLinked(v)?{min:v.healthMinutes,kcal:v.healthKcal}:{min:v.minutes,kcal:activeCalories(v.lb,v.minutes,v.met)};
}
function energyPanel(){
  const weekly=period==='Week',at=n=>weekly?monday(n):monthAt(today(),n);
  const start=at(periodShift),prev=at(periodShift-1),end=at(periodShift+1);
  const dates=[];for(let d=start;d<end;d=offsetDate(d,1))dates.push(d);
  const rows=metricRows('s').map(({k,v})=>({date:k.slice(2,12),...reportEnergy(v),linked:healthLinked(v),key:k}));
  const sum=(list,key='kcal')=>list.reduce((a,x)=>a+x[key],0);
  const current=rows.filter(r=>r.date>=start&&r.date<end);
  const elapsed=dates.filter(d=>d<=today()).length;
  const limit=periodShift===0?[start,offsetDate(prev,elapsed)].sort()[0]:start;
  const prior=rows.filter(r=>r.date>=prev&&r.date<limit);
  const total=sum(current),diff=total-sum(prior);
  const measure=b=>sum(b,energyMetric);
  const buckets=dates.map(d=>rows.filter(r=>r.date===d)),max=Math.max(1,...buckets.map(measure));
  return `<article class="card"><h2>Active calories</h2>
    <div class="ranges">${['Week','Month'].map(x=>`<button data-act="period" aria-pressed="${period===x}">${x}</button>`).join('')}</div>
    ${pager(shortDate(start)+' – '+shortDate(dates.at(-1))+' · '+start.slice(0,4),periodShift)}
    <div class="energyTotal">${current.length?'≈ '+num(total):'—'} kcal</div>
    <p class="muted">${current.length&&prior.length?(diff>0?'+':'')+num(diff)+' kcal vs '+shortDate(prev)+(elapsed===1?'':' – '+shortDate(offsetDate(limit,-1))):'Comparison needs saved summaries in both periods.'}</p>
    <div class="ranges">${['kcal','min'].map(key=>`<button data-act="plot" data-key="${key}" aria-pressed="${energyMetric===key}">${key==='min'?'Minutes':'Active kcal'}</button>`).join('')}</div>
    <div class="bars">${buckets.map((b,i)=>`<div title="${dates[i]} · ${b.length?measure(b)+' '+energyMetric:'—'}"><i style="height:${b.length?Math.max(2,100*measure(b)/max):0}%"></i></div>`).join('')}</div>
    <div class="axis">${dates.map((d,i)=>`<small>${weekly?'MTWTFSS'[i]:i%5===0?i+1:''}</small>`).join('')}</div>
    <div class="metrics"><div><small>Summaries</small><strong>${current.length}</strong></div><div><small>Avg kcal</small><strong>${current.length?num(total/current.length):'—'}</strong></div><div><small>Minutes</small><strong>${current.length?num(sum(current,'min')):'—'}</strong></div></div>
    <p class="muted">${current.filter(r=>r.linked).length} from Apple Health · ${current.filter(r=>!r.linked).length} estimated. Gaps mean no saved summary. ${prior.length?'Previous period · '+prior.length+(prior.length===1?' summary, ':' summaries, ')+num(sum(prior,'min'))+' min.':''}</p>
    ${buckets.map((b,i)=>b.length?`<div class="award"><small>${nice(dates[i])}</small><b>${sum(b,'min')} min · ${num(sum(b))} kcal</b></div>`:'').join('')||'Save a summary after your final set to start the chart.'}
    ${current.filter(r=>r.linked).map(r=>`<button class="ghost full" data-act="unlinkHealth" data-key="${esc(r.key)}">Unlink Apple Health · ${nice(r.date)} · ${r.kcal} kcal</button>`).join('')}</article>`;
}

function renderHistory(){
  if(panel!=='Overview'){
    $('#history').innerHTML='<h1>Progress</h1>'+insightTabs()+({Calendar:trainingCalendar,Muscles:musclePanel,Calories:energyPanel})[panel]();
    return;
  }
  const days=[...byDay(alive())].sort((a,b)=>b[0].localeCompare(a[0]));
  const week=days.filter(([d])=>d>=dateOffset(-6)&&d<=today());
  $('#history').innerHTML=`<h1>Progress</h1>${insightTabs()}<p class="muted">${week.length} training day${week.length===1?'':'s'} and ${week.reduce((a,[,s])=>a+s.length,0)} entries in the last 7 days</p>${monthlyReport()}<h2>Strength</h2>${chart()}${bodyPanel()}${measurementPanel()}<h2>Log</h2>${days.slice(0,shown).map(([d,s])=>{
    const g=new Map();for(const r of [...s].sort((a,b)=>a.date.localeCompare(b.date))){const n=canon(r.name);if(!g.has(n))g.set(n,[]);g.get(n).push(r)}
    return `<article class="card day"><h3>${esc(nice(d))}</h3>${[...g].map(([n,v])=>`<div class="line"><span>${esc(n)}</span><div>${v.map(r=>`<button class="chip" data-act="edit" data-key="${esc(r.key)}">${setKind(r)?setKind(r)+" ":""}${num(r.weight)}${r.reps?'×'+r.reps:' lb'}</button>`).join('')}</div></div>`).join('')}</article>`}).join('')}${days.length>shown?'<button class="ghost full" data-act="more">Show older</button>':''}${days.length?'<p class="muted">Tap any entry to fix or delete it.</p>':''}`;
}

/* ---------- library and settings ---------- */
function allNames(){return [...new Set(P.flatMap(p=>p.days.flatMap(d=>d.x.map(e=>canon(e[0])))))].sort()}
function results(q=''){const l=allNames().filter(n=>n.toLowerCase().includes(q.trim().toLowerCase()));$('#results').innerHTML=l.map(n=>{const last=history(n).at(-1);return `<div class="lib">${thumb(n)}<button class="exmain" data-act="chart" data-name="${esc(n)}"><b>${esc(n)}</b><small>${last?'Last '+num(last.weight)+' lb · '+esc(nice(dayOf(last.date))):'Not logged yet'}</small></button></div>`}).join('')||'<p class="muted">No matches.</p>'}
function renderLibrary(){$('#library').innerHTML='<h1>Exercises</h1><input class="search" type="search" placeholder="Search exercises" aria-label="Search exercises"><div id="results"></div><p class="muted">Photos: Free Exercise DB (public domain).</p>';results()}
function renderSettings(){
  const o=(v,c)=>`<option value="${v}" ${v===c?'selected':''}>${mmss(v)}</option>`;
  $('#settings').innerHTML=`<h1>Settings</h1><article class="card"><label class="sel">Name for Today (this device)<input id="displayName" maxlength="24" placeholder="Optional" value="${esc(get('emg-display',''))}"></label></article><article class="card"><h2>Cloud sync</h2><small>Unlocking merges workouts, weigh-ins, measurements and calorie summaries with the shared PIN profile. Signing out keeps local copies.</small><p id="syncStatus" aria-live="polite">${esc(syncText)}</p>${CFG.preview?'<p class="muted">Sync is switched off in this preview. It works on fitness.emgit.net.</p>':token?'<div class="btns"><button class="solid" data-act="sync">Sync now</button><button class="ghost" data-act="signout">Sign out</button></div>':`<form id="pinForm"><label class="sel wide"><span>8-digit PIN</span><input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password"></label><details><summary>First-time setup</summary><label class="sel wide"><span>One-time activation code</span><input id="setupCode" type="password" autocomplete="off"></label></details><button class="solid">Unlock</button></form>`}${backend===1&&token?'<p class="warn">The server stores weight and date only. Reps and deletions stay on this device until the sync upgrade is applied.</p>':''}</article>
<article class="card"><h2>Rest timer</h2><div class="controls"><label class="sel"><span>Compound lifts</span><select data-change="rc">${[120,150,180].map(v=>o(v,get('emg-rest-c',150))).join('')}</select></label><label class="sel"><span>Isolation</span><select data-change="ri">${[60,90,120].map(v=>o(v,get('emg-rest-i',90))).join('')}</select></label></div></article>
<article class="card"><h2>Backup</h2><p class="muted">${alive().length} entries on this device.${storageBroken?' This browser is blocking storage, so export before closing.':''}</p><div class="btns">${CFG.preview?'':'<button class="ghost" data-act="export">Export JSON</button><button class="ghost" data-act="csv">Export CSV</button>'}<label class="ghost btn">Import file<input type="file" accept=".json,application/json" data-change="import" hidden></label></div><p class="muted" id="importMsg"></p></article>
<article class="card"><h2>Training rules</h2><ul><li>Working sets: keep 1–2 reps in reserve.</li><li>Hit the top of the rep range on every set, then add weight.</li><li>Rest 2–3 min on compounds, 1–2 min on isolation.</li></ul><p><a href="https://workout.emgit.net/" target="_blank" rel="noopener">Original site ↗</a></p></article>`;
}
const R={today:renderToday,train:renderTrain,history:renderHistory,library:renderLibrary,settings:renderSettings};
function show(v){view=v;for(const k in R)$('#'+k).hidden=k!==v;document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.view===v?'page':'false'));R[v]();scrollTo(0,0)}

/* ---------- timer ---------- */
function mmss(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let end=0,tick=0,audio=null,wake=null;
function startTimer(s){end=Date.now()+s*1000;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}$('#timer').hidden=false;clearInterval(tick);tick=setInterval(beat,250);beat();keepAwake()}
function beat(){const left=Math.max(0,Math.ceil((end-Date.now())/1000));$('#clock').textContent=left?mmss(left):'Go';$('#timer').classList.toggle('go',!left);if(!left){clearInterval(tick);tick=0;try{navigator.vibrate?.([150,80,150])}catch{}try{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.35)}catch{}}}
async function keepAwake(){try{if(!wake&&navigator.wakeLock){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}}catch{}}

/* ---------- sync ---------- */
let token=CFG.preview?'':(()=>{try{return localStorage.getItem('emg-fitness-pin-session')||''}catch{return''}})();
let syncing=false,again=false,later=0,backend=0,syncText=CFG.preview?'Preview mode. Records stay in this browser.':token?'Connecting…':'Signed out. Records are saved on this device.';
function status(text,state){syncText=text;const p=$('#pill');p.textContent=CFG.preview?'Preview':state||'Local';p.dataset.state=state||'';const s=$('#syncStatus');if(s)s.textContent=text}
async function call(action,body={}){const r=await fetch(action==='metrics'?API.replace('fitness-pin','fitness-metrics'):API,{method:'POST',headers:{'Content-Type':'application/json',apikey:APIKEY},body:JSON.stringify({action,...body})});const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw new Error(j.error||'Cloud request failed');return j}
// Wait a moment after the last change so a mis-tap can be undone before it is uploaded.
function syncSoon(){if(!token)return;clearTimeout(later);status('Changes waiting to upload.','Saving');later=setTimeout(sync,15000)}
async function sync(){
  clearTimeout(later);later=0;if(!token)return;if(syncing){again=true;return}syncing=true;status('Syncing…','Syncing');
  try{
    let j=null,changed=false;
    if(backend!==1)try{j=await call('sync2',{token,entries:[...db.values()].filter(r=>r.ok!==2)});backend=2}catch(e){if(e.message!=='Invalid action')throw e;backend=1}
    if(backend===1)j=await call('sync',{token,entries:alive().filter(r=>!r.ok).map(r=>({key:keyOf(r),name:r.name,weight:r.weight,date:r.date}))});
    for(const x of j.entries||[])if(valid(x)){const r=rec(x),mine=db.get(r.key);if(!mine||(backend===2&&r.u>mine.u)){r.ok=backend;db.set(r.key,r);changed=true}else if(backend===1||r.u===mine.u)mine.ok=backend}
    save();changed=await syncMetrics(token)||changed;status('Synced '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+alive().length+' entries.','Synced');
    // Never redraw while someone is typing.
    if(changed&&!/INPUT|SELECT/.test(document.activeElement?.tagName))R[view]();
  }catch(e){if(e.message==='Sign in required'){token='';try{localStorage.removeItem('emg-fitness-pin-session')}catch{}status('Session expired. Enter your PIN again.','Sign in')}else status(e.message+'. Records are safe on this device.','Offline')}
  finally{syncing=false;if(again){again=false;sync()}}
}

/* ---------- editing ---------- */
function commit(){save();syncSoon()}
function remove(key){const r=db.get(key);if(r){db.set(key,{...r,del:1,u:Date.now(),ok:0});commit()}}
function add(x){const r=rec({...x,u:Date.now()});r.key=keyOf(r);db.set(r.key,r);commit()}
let editing='';
function openEdit(key){const r=db.get(key);if(!r)return;editing=key;$('#eName').textContent=canon(r.name)+' · '+nice(dayOf(r.date));$('#eW').value=r.weight;$('#eR').value=r.reps||'';const b=$('#eDel');b.textContent='Delete';b.dataset.armed='';$('#editDialog').showModal()}
function download(name,type,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function importFile(input){
  const msg=$('#importMsg');
  try{let raw=JSON.parse(await input.files[0].text());if(raw&&raw.log)raw=raw.log;
    // Accepts this app's export, or the original site's {exercise:[{d,w}]} format.
    const list=Array.isArray(raw)?raw:Object.entries(raw).flatMap(([name,v])=>Array.isArray(v)?v.map(x=>({name,date:x.d,weight:x.w})):[]);
    let n=0;for(const x of list)if(valid(x)){const r=rec({...x,key:undefined,del:0});if(!db.has(r.key)){r.u=Date.now();db.set(r.key,r);n++}}
    commit();renderSettings();$('#importMsg').textContent='Imported '+n+' new entries. Existing entries untouched.';
  }catch{msg.textContent='That file is not a workout export.'}
  input.value='';
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act],[data-view]');if(!b)return;
  if(b.dataset.view){if(b.dataset.view==='history')panel='Overview';return show(b.dataset.view)}
  const a=b.dataset.act,ex=b.closest('.ex'),i=ex?+ex.dataset.i:-1,row=b.closest('.set');
  if(a==='unlinkHealth'){
    const key=b.dataset.key,old=metrics[key]?.v;
    if(old&&healthLinked(old)&&confirm('Restore the original estimate for this summary? Apple Health stays unchanged.')){
      const {lb,minutes,met}=old;
      saveMetric(key,{lb,minutes,met});renderHistory();
    }
    return;
  }
  if(a==='plot'){energyMetric=b.dataset.key;return renderHistory()}
  if(a==='usePlan'){
    const [raw,s]=P[pi].days[di].x[i],name=canon(raw),plan=suggestion(name,target(s)).plan;
    plan?.forEach((v,k)=>{if(k>=todays(name).length)drafts[name+'|'+k]??={...v}});
    return redraw(i);
  }
  if(['panel','region','period','pickDate','movePeriod'].includes(a)){
    if(a==='panel')panel=b.textContent;
    if(a==='region')muscle=b.dataset.group;
    if(a==='period'){period=b.textContent;periodShift=0}
    if(a==='pickDate')selectedDate=b.dataset.date;
    if(a==='movePeriod'){
      const step=+b.dataset.n;
      if(panel==='Calendar')selectedDate=monthAt(selectedDate,step);
      if(panel==='Calories')periodShift+=step;
      if(panel==='Muscles')weekShift+=step;
    }
    renderHistory();
    if(a==='region')$('#history .groupList button[aria-pressed=true]')?.focus({preventScroll:true});
    return;
  }
  if(a==='measure')return measureDialog(b.dataset.date);
  if(a==='weigh')return weightDialog(b.dataset.date);
  if(a==='bodyRange'){bodyRange=+b.dataset.days;return renderHistory()}
  if(a==='begin'){
    open=restDay?-1:P[pi].days[di].x.findIndex(([n,s])=>todays(canon(n)).length<target(s).n);
    return show('train');
  }
  if(a==='summary')return showSummary();
  if(a==='day'){di=+b.dataset.i;restDay=false;open=-1;put('emg-day-'+pi,di);renderTrain()}
  else if(a==='toggle'){const was=open;open=open===i?-1:i;if(was>=0&&was!==i)redraw(was);redraw(i)}
  else if(a==='step'){const f=row.querySelector(`input[data-f="${b.dataset.for}"]`);f.value=Math.max(0,(parseFloat(f.value)||0)+Number(b.dataset.v));f.dispatchEvent(new Event('input',{bubbles:true}))}
  else if(a==='log'){
    const raw=P[pi].days[di].x[i][0],name=canon(raw),wi=row.querySelector('[data-f="w"]'),ri=row.querySelector('[data-f="r"]'),w=wi.value===''?NaN:+wi.value,r=Math.round(+ri.value);
    if(!(w>=0&&w<=5000)){wi.focus();wi.classList.add('bad');return}
    if(!(r>0&&r<=1000)){ri.focus();ri.classList.add('bad');return}
    const prior=history(name);
    if(prior.some(x=>dayOf(x.date)<today())&&prior.every(x=>x.weight<w))celebrate(name,w);
    const wasComplete=!!$('#prog [data-act="summary"]');
    const k=+row.dataset.k,count=todays(name).length;delete drafts[name+'|'+k];
    add({name,weight:w,reps:r,set:Math.max(count,...todays(name).map(x=>x.set||0))+1,date:new Date().toISOString()});
    const t=target(P[pi].days[di].x[i][1]);const finished=!wasComplete&&progressBar().includes('data-act="summary"');
    if(finished){$('#prToast').hidden=true;showSummary()}else startTimer(restFor(name));
    if(todays(name).length===t.n&&i+1<P[pi].days[di].x.length){open=i+1;redraw(i);redraw(i+1);$(`.ex[data-i="${i+1}"]`).scrollIntoView({block:'nearest',behavior:'smooth'})}else redraw(i)}
  else if(a==='unlog'){remove(b.dataset.key);redraw(i)}
  else if(a==='addset'){const [raw,s]=P[pi].days[di].x[i],t=target(s),k=pi+'-'+di+'-'+i;extra[k]=setCount(canon(raw),t,i)-t.n+1;redraw(i)}
  else if(a==='timer')startTimer(+b.dataset.s);
  else if(a==='plus'){end=Math.max(end,Date.now())+30000;if(!tick)tick=setInterval(beat,250);beat()}
  else if(a==='stop'){clearInterval(tick);tick=0;$('#timer').hidden=true}
  else if(a==='chart'){hx=b.dataset.name;panel='Overview';show('history')}
  else if(a==='photo'){const n=b.dataset.name,p=DATA.photos[n];$('#pName').textContent=n;$('#frames').innerHTML=urls(n).map((u,k)=>`<img src="${esc(u)}" alt="${esc(n)} position ${k+1}">`).join('');$('#pNote').textContent=p&&p[1]?'Closest available photo. Grip or stance differs.':'';$('#photoDialog').showModal()}
  else if(a==='close')b.closest('dialog').close();
  else if(a==='edit')openEdit(b.dataset.key);
  else if(a==='del'){if(!b.dataset.armed){b.dataset.armed='1';b.textContent='Tap again to delete';return}remove(editing);$('#editDialog').close();renderHistory()}
  else if(a==='more'){shown+=15;const y=scrollY;renderHistory();scrollTo(0,y)}
  else if(a==='sync'){backend=0;sync()}
  else if(a==='signout'){call('logout',{token}).catch(()=>{});token='';try{localStorage.removeItem('emg-fitness-pin-session')}catch{}status('Signed out. Records are kept on this device.','');renderSettings()}
  else if(a==='export')download('emg-workouts-'+today()+'.json','application/json',JSON.stringify(alive(),null,2));
  else if(a==='csv')download('emg-workouts-'+today()+'.csv','text/csv','date,exercise,set,weight_lb,reps\n'+alive().map(r=>[dayOf(r.date),'"'+canon(r.name).replace(/"/g,'""')+'"',r.set||'',r.weight,r.reps||''].join(',')).join('\n'));
});
document.addEventListener('input',e=>{
  if(e.target.id==='displayName')return put('emg-display',e.target.value.trim());
  if(e.target.matches('.search'))return results(e.target.value);
  const row=e.target.closest('.set');if(!row)return;e.target.classList.remove('bad');
  const i=+row.closest('.ex').dataset.i,name=canon(P[pi].days[di].x[i][0]),k=name+'|'+row.dataset.k;
  drafts[k]={w:row.querySelector('[data-f="w"]').value,r:row.querySelector('[data-f="r"]').value};
});
document.addEventListener('change',e=>{
  const c=e.target.dataset.change,v=e.target.value;if(!c)return;
  if(c==='month'){reportMonth=v;return renderHistory()}
  if(c==='program'){pi=+v;put('emg-program',P[pi].name);extra={};pickToday();renderTrain()}
  else if(c==='import')importFile(e.target);
  else if(c==='rc')put('emg-rest-c',+v);else if(c==='ri')put('emg-rest-i',+v);
  else{if(c==='hx')hx=v;if(c==='metric')metric=v;if(c==='range')range=v;renderHistory()}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.id==='pinForm'){const pin=$('#pin').value,code=$('#setupCode').value.trim();if(!/^\d{8}$/.test(pin))return status('Enter exactly eight digits.','');
    try{const j=await call(code?'setup':'login',{pin,setup_code:code||undefined});token=j.token;try{localStorage.setItem('emg-fitness-pin-session',token)}catch{}renderSettings();await sync();renderSettings()}catch(x){status(x.message,'')}}
  if(e.target.id==='editForm'){const r=db.get(editing),w=$('#eW').value,reps=$('#eR').value;if(!r||w===''||!(+w>=0&&+w<=5000))return;
    const next={...r,weight:+w,reps:+reps||undefined,key:undefined,del:0};
    // A new weight is a new record on the server, so retire the old one.
    if(+w!==r.weight&&!setKind(r))remove(r.key);
    if(+w===r.weight||setKind(r)){db.set(r.key,rec({...next,key:r.key,u:Date.now()}));commit()}else add(next);
    $('#editDialog').close();renderHistory()}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(later)sync();return}
  if(tick)keepAwake();
  if(token&&!syncing)sync();
  if(renderedOn!==today()){renderedOn=today();pickToday();drafts={};extra={};show('today')}
});
addEventListener('online',()=>sync());
$('#pill').onclick=()=>show('settings');


if(!CFG.preview&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});

function activeCalories(lb, minutes, met) {
  return Math.round((met - 1) * 0.45359237 * lb * minutes / 60);
}
function summaryButton() {
  return '<button class="solid full" style="margin:12px 0" data-act="summary">View workout summary</button>';
}
function showSummary(sample=false) {
  const day=P[pi].days[di];
  const times=day.x.flatMap(([n])=>todays(canon(n)).map(r=>Date.parse(r.date)));
  const span=Math.round((Math.max(...times)-Math.min(...times))/60000);
  const key='s-'+today()+'-'+pi+'-'+di;
  const saved=sample?{}:(metrics[key]?.v||{});
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<small>${sample?'SAMPLE WORKOUT · PREVIEW ONLY':'WORKOUT COMPLETE'}</small>
  <h1>${esc(day.t)} · ${sample?16:times.length} sets</h1>
  <div style="text-align:center;padding:16px;background:#10161e;border-radius:14px">
  <strong aria-live="polite" style="font-size:34px;color:var(--lime)"></strong>
  <div>${healthLinked(saved)?'Apple Health · '+saved.healthMinutes+' min':'Estimated active calories'}</div></div>
  ${sample?'':awards(records().filter(r=>r.d===today()&&day.x.some(([n])=>canon(n)===r.name))).replace(/^(.+)/,'<h3>★ Personal bests</h3>$1')}
  <form style="display:grid;gap:12px;margin-top:16px">
  <div class="controls"><label class="sel">Body weight (lb)<input name="lbs" type="number" min="1" max="1500" step="any" inputmode="decimal" required></label>
  <label class="sel">Minutes<input name="mins" type="number" min="1" max="1440" required></label></div>
  <small>${healthLinked(saved)?'These inputs keep your fallback estimate. Unlink under Progress → Calories to use it.':'Check the time from first to last set. Include normal rests and exclude long breaks.'}</small>
  <label class="sel">Overall effort<select name="effort"><option value="3.5">Standard lifting</option><option value="6">Vigorous lifting</option></select></label>
  <small>Approximate energy above rest, based on weight, time and effort. ${sample?'Sample values only.':'Syncs when signed in.'}</small>
  <button class="solid">${sample?'Done':'Save summary'}</button><button class="ghost" type="button" data-act="close">Close</button></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),{lbs,mins,effort}=form.elements;
  lbs.value=sample?180:saved.lb??weights().at(-1)?.[1]??get('emg-body-lb','');
  mins.value=sample?52:saved.minutes??(span>0?span:'');
  effort.value=saved.met||3.5;
  function update(){
    if(healthLinked(saved)){dialog.querySelector('strong').textContent=saved.healthKcal+' kcal';return}
    dialog.querySelector('strong').textContent=form.checkValidity()?'≈ '+activeCalories(+lbs.value,+mins.value,+effort.value)+' kcal':'—';
  }
  form.oninput=update;
  form.onsubmit=e=>{
    e.preventDefault();
    if(!sample){
      put('emg-body-lb',+lbs.value);
      saveMetric(key,{...(metrics[key]?.v||{}),lb:+lbs.value,minutes:+mins.value,met:+effort.value});
      if(storageBroken){dialog.querySelector('small').textContent='Storage unavailable. Saved in memory only.';return}
    }
    dialog.close();
  };
  dialog.onclose=()=>dialog.remove();
  update();dialog.showModal();
}

// Weigh-ins use local calendar dates and stay separate from synced lifting records.
function weights() {
  return metricRows('w').map(r=>[r.k.slice(2),r.v.lb]);
}
function dateOffset(n) {
  const d=new Date(today()+'T12:00:00');
  d.setDate(d.getDate()+n);
  return dayOf(d.toISOString());
}
function weightDialog(day=today()) {
  const all=Object.fromEntries(weights()), modal=document.createElement('dialog');
  modal.innerHTML=`<form class="weigh"><h2>Log weight</h2>
    <label>Date<input required type="date" name="day" max="${today()}" value="${day}"></label>
    <label>Body weight (lb)<input required type="number" name="lb" inputmode="decimal" min="0.1" max="1500" step="0.1"></label>
    <small>One entry per day. Saving replaces that date’s weight. Syncs when signed in. Excluded from workout exports.</small>
    <button class="solid">Save weight</button>
    <button type="button" class="ghost" data-act="close">Cancel</button></form>`;
  document.body.append(modal);
  const form=modal.querySelector('form'),{day:date,lb}=form.elements;
  date.onchange=()=>{lb.value=all[date.value]??''};
  date.onchange();
  form.onsubmit=e=>{
    e.preventDefault();
    saveMetric('w-'+date.value,{lb:+lb.value});
    modal.close();
    R[view]();
  };
  modal.onclose=()=>modal.remove();
  modal.showModal();
}
function records(){
  const best=new Map(),wins=[];
  for(const [d,rows] of byDay(workingSets())){
    const daily=new Map();
    for(const r of rows){
      const n=canon(r.name);
      daily.set(n,Math.max(daily.get(n)||0,r.weight));
    }
    for(const [name,lb] of daily){
      const prior=best.get(name);
      if(prior!==undefined&&lb>prior)wins.push({name,lb,d,prior});
      best.set(name,Math.max(prior||0,lb));
    }
  }
  return wins.reverse();
}
function awards(list){
  return list.map(r=>`<div class="award"><div><b>${esc(r.name)}</b><br><small>${nice(r.d)} · +${num(r.lb-r.prior)} lb</small></div><strong>${num(r.lb)} lb</strong></div>`).join('');
}
let toastTimeout;
function celebrate(name,w){
  const el=$('#prToast');
  el.textContent='★ New personal best · '+name+' · '+num(w)+' lb';
  el.hidden=false;
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>el.hidden=true,4500);
}
function renderToday(){
  pickToday();
  const p=P[pi],day=p.days[di],days=byDay(workingSets()),offset=(new Date().getDay()+6)%7;
  const week=Array.from({length:7},(_,i)=>dateOffset(i-offset));
  const total=week.filter(d=>days.has(d)).length;
  const latest=weights().at(-1),wins=records().slice(0,3);
  const done=day.x.every(([n,s])=>todays(canon(n)).length>=target(s).n);
  const started=day.x.some(([n])=>todays(canon(n)).length);
  const hour=new Date().getHours();
  $('#today').innerHTML=`<small>${nice(today())}</small>
    <h1>Good ${hour<12?'morning':hour<18?'afternoon':'evening'}${get('emg-display','')?', '+esc(get('emg-display','')):''}</h1>
    <article class="card focusDay"><h3>${esc(p.name)}</h3>
    <h2>${restDay?'Rest day':esc(day.t)}</h2>
    <p>${restDay?'Next up · '+esc(day.d)+' '+esc(day.t):esc(day.f)}</p>
    ${restDay?'':progressBar()}
    <button class="${done?'ghost':'solid'} full" data-act="begin">${restDay?'Preview next workout':done?'Review workout':started?'Continue workout':'Start workout'} →</button></article>
    <article class="card"><h2>This week</h2><div class="weekStrip">${week.map((d,i)=>`<div class="${d===today()?'current':''}"><small>${WD[(i+1)%7]}</small><span class="${days.has(d)?'trained':''}" aria-label="${nice(d)} · ${days.get(d)?.length||0} sets">${days.has(d)?'✓':+d.slice(-2)}</span></div>`).join('')}</div>
    <p class="muted">${total} training day${total===1?'':'s'} · ${week.reduce((n,d)=>n+(days.get(d)?.length||0),0)} sets logged</p></article>
    <article class="card"><div class="award"><div><h2>Body weight</h2>${latest?`<b>${num(latest[1])} lb</b> · <small>${nice(latest[0])}</small>`:'<small>Start your weight trend</small>'}</div><button data-act="weigh">Log weight</button></div></article>
    <article class="card"><h2>Personal bests</h2>${awards(wins)||'<small>Beat a previous day’s top weight to earn your first record.</small>'}
    <button class="ghost full" data-view="history">View progress →</button></article>`;
}
let bodyRange=0;
function twoYearsAgo(d){
  const year=Number(d.slice(0,4))-2;
  const md=d.slice(4);
  return year+(md==='-02-29'?'-02-28':md);
}
function bodyPanel(){
  const entries=weights(),cut=bodyRange===-2?twoYearsAgo(today()):dateOffset(1-bodyRange);
  const pts=entries.filter(([d])=>!bodyRange||d>=cut);
  const recent=entries.filter(([d])=>d>=dateOffset(-6));
  const avg=recent.reduce((s,[,w])=>s+w,0)/recent.length;
  let plot='<p class="muted">No weigh-ins in this range.</p>';
  if(pts.length){
    const values=pts.map(a=>a[1]),low=Math.min(...values),high=Math.max(...values);
    const start=Date.parse(pts[0][0]),span=Date.parse(pts.at(-1)[0])-start;
    const change=values.at(-1)-values[0];
    const points=pts.map(([d,w])=>[span?12+316*(Date.parse(d)-start)/span:170,94-80*(w-low+.5)/(high-low+1)]);
    plot=`<div class="metrics"><div><small>Latest</small><strong>${num(values.at(-1))}</strong></div><div><small>7-day avg</small><strong>${recent.length?num(avg):'—'}</strong></div><div><small>Change</small><strong>${span?(change>0?'+':'')+num(change):'—'}</strong></div></div>
    <svg viewBox="0 0 340 108" role="img" aria-label="Body weight from ${values[0]} to ${values.at(-1)} pounds"><path d="M${points.join(' L')}"/>${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${points.length>90?1:3}"><title>${pts[i][0]} · ${values[i]} lb</title></circle>`).join('')}</svg>
    <div class="award"><small>${pts[0][0]}</small><small>${span?pts.at(-1)[0]:'Add another date to see a trend'}</small></div>`;
  }
  return `<article class="card"><div class="award"><h2>Body weight · lb</h2><button data-act="weigh">Log weight</button></div>
    <div class="ranges">${[30,90,-2,0].map(n=>`<button aria-pressed="${bodyRange===n}" data-act="bodyRange" data-days="${n}">${n===-2?'2 years':n?n+' days':'All time'}</button>`).join('')}</div>
    ${plot}${pts.length?`<small>${pts.length} weigh-ins · ${num(pts[0][1])} → ${num(pts.at(-1)[1])} lb</small>`:''}${entries.length?`<details><summary>Weigh-ins · tap to edit</summary>${entries.reverse().map(([d,w])=>`<button class="ghost full" data-act="weigh" data-date="${d}">${d} · ${num(w)} lb</button>`).join('')}</details>`:''}</article>`;
}

const bodyFields=['Waist','Hips','Chest','Upper arm','Thigh'];
const metrics=get('emg-metrics-v1',{});
let reportMonth=today().slice(0,7);
function validMetric({k,u,v}){
  if(!Number.isSafeInteger(u)||!v||typeof v!=='object'||!/^([wm]-\d{4}-\d\d-\d\d|s-\d{4}-\d\d-\d\d-\d{1,3}-\d{1,3})$/.test(k))return false;
  const ok=(n,max)=>Number.isFinite(n)&&n>0&&n<=max;
  if(k[0]==='m')return Object.keys(v).length>0&&Object.entries(v).every(([f,n])=>bodyFields.includes(f)&&ok(n,300));
  return ok(v.lb,1500)&&(k[0]==='w'||(ok(v.minutes,1440)&&[3.5,6].includes(v.met)));
}
function migrateMetrics(){
  const seed=(k,v)=>{const row={k,u:1,v};if(!metrics[k]&&validMetric(row))metrics[k]=row};
  for(const [d,lb] of Object.entries(get('emg-weigh-ins',{})))seed('w-'+d,{lb});
  try{
    for(const key of Object.keys(localStorage))if(key.startsWith('emg-summary-'))seed('s-'+key.slice(12),get(key,null));
  }catch{}
  put('emg-metrics-v1',metrics);
}
function saveMetric(k,v){
  const row={k,v,u:Math.max(Date.now(),(metrics[k]?.u||0)+1)};
  if(!validMetric(row))throw Error('Invalid measurement');
  metrics[k]=row;
  put('emg-metrics-v1',metrics);
  if(storageBroken)status('Storage full. Changes may be lost on reload.','Storage');
  if(token)sync();
}
async function syncMetrics(session){
  const entries=Object.values(metrics).filter(r=>!r.synced).map(({k,u,v})=>({k,u,v}));
  const data=await call('metrics',{token:session,entries});
  if(session!==token||!Array.isArray(data.entries))throw Error('Measurements not synced');
  let changed=false;
  for(const row of data.entries){
    if(!validMetric(row))continue;
    const {k,u,v}=row,old=metrics[k];
    if(!old||u>=old.u){
      if(!old||u!==old.u)changed=true;
      metrics[k]={k,u,v,synced:true};
    }
  }
  put('emg-metrics-v1',metrics);
  if(Object.values(metrics).some(r=>!r.synced))throw Error('Measurements pending');
  return changed;
}
function metricRows(type){
  return Object.values(metrics).filter(r=>r.k.startsWith(type+'-')).sort((a,b)=>a.k.localeCompare(b.k));
}
function measureDialog(day=today()){
  const modal=document.createElement('dialog');
  modal.innerHTML=`<form class="weigh"><h2>Measurements · inches</h2>
    <label>Date<input name="date" type="date" required max="${today()}" value="${day}"></label>
    <div class="tape">${bodyFields.map((f,i)=>`<label>${f}<input name="m${i}" type="number" min="0.1" max="300" step="0.1" inputmode="decimal"></label>`).join('')}</div>
    <small>Enter at least one measurement. Saving replaces this date’s measurements. Syncs when signed in.</small>
    <button class="solid">Save measurements</button><button type="button" data-act="close">Cancel</button></form>`;
  document.body.append(modal);
  const form=modal.querySelector('form'),fields=form.elements;
  const fill=()=>bodyFields.forEach((f,i)=>{fields['m'+i].value=metrics['m-'+fields.date.value]?.v[f]??''});
  fields.date.onchange=fill;fill();
  form.onsubmit=e=>{
    e.preventDefault();
    const values={};
    bodyFields.forEach((f,i)=>{if(fields['m'+i].value)values[f]=+fields['m'+i].value});
    if(!Object.keys(values).length){fields.m0.focus();modal.querySelector('small').textContent='Add at least one value to save.';return}
    saveMetric('m-'+fields.date.value,values);modal.close();R[view]();
  };
  modal.onclose=()=>modal.remove();modal.showModal();
}
function measurementPanel(){
  const list=metricRows('m').reverse();
  return `<article class="card"><div class="award"><h2>Measurements</h2><button data-act="measure">Log inches</button></div>
  ${list.length?list.map(({k,v},i)=>`${i===1?'<details><summary>Earlier measurements</summary>':''}<button class="ghost full" data-act="measure" data-date="${k.slice(2)}">${k.slice(2)}<br><small>${Object.entries(v).map(([f,n])=>f+' '+num(n)+'″').join(' · ')}</small></button>`).join('')+(list.length>1?'</details>':''):'<small>Track waist, hips, chest, upper arm and thigh.</small>'}</article>`;
}
function monthlyReport(){
  const logs=alive(),all=Object.values(metrics);
  const months=[...new Set([today().slice(0,7),reportMonth,...logs.map(x=>dayOf(x.date).slice(0,7)),...all.map(r=>r.k.slice(2,9))])].sort().reverse();
  const rows=logs.filter(x=>dayOf(x.date).startsWith(reportMonth));
  const byType=t=>metricRows(t).filter(r=>r.k.slice(2,9)===reportMonth);
  const summaries=byType('s'),mins=summaries.reduce((a,{v})=>a+reportEnergy(v).min,0);
  const kcal=summaries.reduce((a,{v})=>a+reportEnergy(v).kcal,0);
  const wins=records().filter(x=>x.d.startsWith(reportMonth));
  function trend(label,vals,unit){
    if(!vals.length)return '';
    const delta=vals.at(-1)-vals[0];
    return `<div class="award"><span>${label}</span><b>${vals.length>1?num(vals[0])+' → ':''}${num(vals.at(-1))} ${unit}${vals.length>1?' ('+(delta>0?'+':'')+num(delta)+')':''}</b></div>`;
  }
  return `<article class="card"><div class="award"><h2>Monthly report</h2><select aria-label="Report month" data-change="month">${months.map(m=>`<option value="${esc(m)}" ${m===reportMonth?'selected':''}>${new Date(m+'-01T12:00:00').toLocaleDateString('en-US',{month:'short',year:'numeric'})}</option>`).join('')}</select></div>
    <div class="metrics"><div><small>Days trained</small><strong>${byDay(rows).size}</strong></div><div><small>Sets</small><strong>${rows.length}</strong></div><div><small>Records</small><strong>${wins.length}</strong></div></div>
    <p class="muted">${summaries.length?num(mins)+' min · ≈ '+num(kcal)+' active kcal from '+summaries.length+' saved workout '+(summaries.length===1?'summary':'summaries'):'Save a workout summary to include minutes and estimated active calories.'}</p>
    ${summaries.some(r=>healthLinked(r.v))?`<small>Includes ${summaries.filter(r=>healthLinked(r.v)).length} from Apple Health</small>`:''}
    ${trend('Weight',byType('w').map(r=>r.v.lb),'lb')}
    ${bodyFields.map(f=>trend(f,byType('m').map(r=>r.v[f]).filter(Boolean),'in')).join('')}
    ${wins.length?'<details><summary>Personal bests</summary>'+awards(wins)+'</details>':''}</article>`;
}
migrateMetrics();
load();save();pickToday();show('today');status(syncText,token?'Syncing':'');if(token)sync();
