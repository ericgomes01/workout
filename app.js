'use strict';
const CFG={"preview":false,"flat":false,"img":"https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"}, DATA=window.EMG_DATA;
const P=DATA.programs;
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
const history=name=>alive().filter(r=>canon(r.name)===name);
function byDay(rows){const m=new Map();for(const r of rows){const d=dayOf(r.date);if(!m.has(d))m.set(d,[]);m.get(d).push(r)}for(const v of m.values())v.sort((a,b)=>(a.set||99)-(b.set||99)||a.date.localeCompare(b.date));return m}

/* ---------- program helpers ---------- */
function target(s){let m=s.match(/(\d+)\s*×\s*(\d+)(?:[–-](\d+))?\s*(s)?/);if(m)return{n:+m[1],lo:+m[2],hi:+(m[3]||m[2]),sec:!!m[4]};m=s.match(/(\d+)\s*reps/);return{n:1,lo:m?+m[1]:10,hi:m?+m[1]:10,sec:false}}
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
  let text='';
  if(!withReps.length)text='Log reps today and progression targets start next session.';
  else{const w=Math.max(...withReps.map(s=>s.weight)),top=withReps.filter(s=>s.weight===w);
    if(isBody(name)&&w===0)text='Beat last time by a rep.';
    else if(top.length>=t.n&&top.every(s=>s.reps>=t.hi))text='▲ Every set hit '+t.hi+'. Try '+num(w+(isLower(name)?10:5))+' lb.';
    else text='Stay at '+num(w)+' lb and add reps toward '+t.hi+'.'}
  return{text,last:{d,sets,summary}};
}

/* ---------- state ---------- */
const WD=['SUN','MON','TUE','WED','THU','FRI','SAT'];
let pi=Math.max(0,P.findIndex(p=>p.name===get('emg-program','')));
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
<span class="x">×</span><input class="reps" data-f="r" inputmode="numeric" type="number" min="1" value="${r}" aria-label="Set ${k+1} ${t.sec?'seconds':'reps'}" ${e?'disabled':''}>
<button class="tick" data-act="${e?'unlog':'log'}" ${e?`data-key="${esc(e.key)}"`:''} aria-label="${e?'Undo set':'Log set'} ${k+1}" aria-pressed="${!!e}">✓</button></div>`;
  }
  return `<article class="ex ${isOpen?'open':''} ${complete?'complete':''}" data-i="${i}">
<div class="exhead">${thumb(name)}<button class="exmain" data-act="toggle" aria-expanded="${isOpen}"><b>${esc(name)}</b><small>${esc(s)}${side?' · per side':''}</small></button><span class="count">${complete?'✓':done.length+'/'+t.n}</span></div>
${isOpen?`<div class="exbody"><p class="last">${sug.last?'<span>'+esc(nice(sug.last.d))+'</span> '+esc(sug.last.summary):'No earlier sessions'}</p><p class="tip">${esc(sug.text)}</p>
<div class="cols"><span></span><span>Weight (lb)</span><span></span><span>${t.sec?'Seconds':'Reps'}</span><span></span></div>${rows}
<div class="exfoot"><button class="ghost" data-act="addset">+ Set</button><button class="ghost" data-act="timer" data-s="${restFor(name)}">Rest ${mmss(restFor(name))}</button><button class="ghost" data-act="chart" data-name="${esc(name)}">Progress</button></div></div>`:''}</article>`;
}
function progressBar(){const day=P[pi].days[di];let a=0,b=0;for(const [raw,s] of day.x){const t=target(s);b+=t.n;a+=Math.min(t.n,todays(canon(raw)).length)}return `<div class="bar"><i style="width:${b?a/b*100:0}%"></i></div><small>${a} of ${b} sets today${a===b&&b?' · Session done 💪':''}</small>${a===b&&b?summaryButton():''}`}
function renderTrain(){
  const p=P[pi],day=p.days[di];
  $('#train').innerHTML=`<div class="top"><label class="sel"><span>Program</span><select data-change="program">${P.map((x,i)=>`<option value="${i}" ${i===pi?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>
<div class="days">${p.days.map((x,i)=>`<button data-act="day" data-i="${i}" class="${i===di?'on':''}" aria-pressed="${i===di}"><b>${esc(WD.includes(x.d)?x.d:'Day '+(i+1))}</b><small>${esc(x.t)}</small></button>`).join('')}</div>
${restDay?`<div class="note"><b>Rest day.</b> ${esc(p.rest?.[WD[new Date().getDay()]]||'')} Next up: ${esc(day.d)} ${esc(day.t)}, shown below.</div>`:''}
<h1>${esc(day.t)}</h1><p class="muted">${esc(day.f)} · leave 1–2 reps in reserve</p>
<div id="prog">${progressBar()}</div>${day.x.map((_,i)=>card(i)).join('')}`;
  // Keep the selected day visible when the strip scrolls.
  const on=$('.days .on'),strip=on.parentElement;strip.scrollLeft=on.offsetLeft-strip.offsetLeft-(strip.clientWidth-on.offsetWidth)/2;
}
// Redraw one card only, so values typed elsewhere are never wiped.
function redraw(i){const el=$(`.ex[data-i="${i}"]`);if(el)el.outerHTML=card(i);$('#prog').innerHTML=progressBar()}

/* ---------- history view ---------- */
let hx='',metric='w',range='0',shown=10;
function chart(){
  const names=[...new Set(alive().map(r=>canon(r.name)))].sort();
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
function renderHistory(){
  const days=[...byDay(alive())].sort((a,b)=>b[0].localeCompare(a[0]));
  const week=days.filter(([d])=>Date.parse(d+'T12:00:00')>Date.now()-7*864e5);
  $('#history').innerHTML=`<h1>Progress</h1><p class="muted">${week.length} training day${week.length===1?'':'s'} and ${week.reduce((a,[,s])=>a+s.length,0)} entries in the last 7 days</p>${chart()}<h2>Log</h2>${days.slice(0,shown).map(([d,s])=>{
    const g=new Map();for(const r of [...s].sort((a,b)=>a.date.localeCompare(b.date))){const n=canon(r.name);if(!g.has(n))g.set(n,[]);g.get(n).push(r)}
    return `<article class="card day"><h3>${esc(nice(d))}</h3>${[...g].map(([n,v])=>`<div class="line"><span>${esc(n)}</span><div>${v.map(r=>`<button class="chip" data-act="edit" data-key="${esc(r.key)}">${num(r.weight)}${r.reps?'×'+r.reps:' lb'}</button>`).join('')}</div></div>`).join('')}</article>`}).join('')}${days.length>shown?'<button class="ghost full" data-act="more">Show older</button>':''}${days.length?'<p class="muted">Tap any entry to fix or delete it.</p>':''}`;
}

/* ---------- library and settings ---------- */
function allNames(){return [...new Set(P.flatMap(p=>p.days.flatMap(d=>d.x.map(e=>canon(e[0])))))].sort()}
function results(q=''){const l=allNames().filter(n=>n.toLowerCase().includes(q.trim().toLowerCase()));$('#results').innerHTML=l.map(n=>{const last=history(n).at(-1);return `<div class="lib">${thumb(n)}<button class="exmain" data-act="chart" data-name="${esc(n)}"><b>${esc(n)}</b><small>${last?'Last '+num(last.weight)+' lb · '+esc(nice(dayOf(last.date))):'Not logged yet'}</small></button></div>`}).join('')||'<p class="muted">No matches.</p>'}
function renderLibrary(){$('#library').innerHTML='<h1>Exercises</h1><input class="search" type="search" placeholder="Search exercises" aria-label="Search exercises"><div id="results"></div><p class="muted">Photos: Free Exercise DB (public domain).</p>';results()}
function renderSettings(){
  const o=(v,c)=>`<option value="${v}" ${v===c?'selected':''}>${mmss(v)}</option>`;
  $('#settings').innerHTML=`<h1>Settings</h1><article class="card"><h2>Cloud sync</h2><p id="syncStatus" aria-live="polite">${esc(syncText)}</p>${CFG.preview?'<p class="muted">Sync is switched off in this preview. It works on fitness.emgit.net.</p>':token?'<div class="btns"><button class="solid" data-act="sync">Sync now</button><button class="ghost" data-act="signout">Sign out</button></div>':`<form id="pinForm"><label class="sel wide"><span>8-digit PIN</span><input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password"></label><details><summary>First-time setup</summary><label class="sel wide"><span>One-time activation code</span><input id="setupCode" type="password" autocomplete="off"></label></details><button class="solid">Unlock</button></form>`}${backend===1&&token?'<p class="warn">The server stores weight and date only. Reps and deletions stay on this device until the sync upgrade is applied.</p>':''}</article>
<article class="card"><h2>Rest timer</h2><div class="controls"><label class="sel"><span>Compound lifts</span><select data-change="rc">${[120,150,180].map(v=>o(v,get('emg-rest-c',150))).join('')}</select></label><label class="sel"><span>Isolation</span><select data-change="ri">${[60,90,120].map(v=>o(v,get('emg-rest-i',90))).join('')}</select></label></div></article>
<article class="card"><h2>Backup</h2><p class="muted">${alive().length} entries on this device.${storageBroken?' This browser is blocking storage, so export before closing.':''}</p><div class="btns">${CFG.preview?'':'<button class="ghost" data-act="export">Export JSON</button><button class="ghost" data-act="csv">Export CSV</button>'}<label class="ghost btn">Import file<input type="file" accept=".json,application/json" data-change="import" hidden></label></div><p class="muted" id="importMsg"></p></article>
<article class="card"><h2>Training rules</h2><ul><li>Working sets: keep 1–2 reps in reserve.</li><li>Hit the top of the rep range on every set, then add weight.</li><li>Rest 2–3 min on compounds, 1–2 min on isolation.</li></ul><p><a href="https://workout.emgit.net/" target="_blank" rel="noopener">Original site ↗</a></p></article>`;
}
const R={train:renderTrain,history:renderHistory,library:renderLibrary,settings:renderSettings};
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
async function call(action,body={}){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',apikey:APIKEY},body:JSON.stringify({action,...body})});const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw new Error(j.error||'Cloud request failed');return j}
// Wait a moment after the last change so a mis-tap can be undone before it is uploaded.
function syncSoon(){if(!token)return;clearTimeout(later);status('Changes waiting to upload.','Saving');later=setTimeout(sync,15000)}
async function sync(){
  clearTimeout(later);later=0;if(!token)return;if(syncing){again=true;return}syncing=true;status('Syncing…','Syncing');
  try{
    let j=null,changed=false;
    if(backend!==1)try{j=await call('sync2',{token,entries:[...db.values()].filter(r=>r.ok!==2)});backend=2}catch(e){if(e.message!=='Invalid action')throw e;backend=1}
    if(backend===1)j=await call('sync',{token,entries:alive().filter(r=>!r.ok).map(r=>({key:keyOf(r),name:r.name,weight:r.weight,date:r.date}))});
    for(const x of j.entries||[])if(valid(x)){const r=rec(x),mine=db.get(r.key);if(!mine||(backend===2&&r.u>mine.u)){r.ok=backend;db.set(r.key,r);changed=true}else if(backend===1||r.u===mine.u)mine.ok=backend}
    save();status('Synced '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+alive().length+' entries.','Synced');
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
  if(b.dataset.view)return show(b.dataset.view);
  const a=b.dataset.act,ex=b.closest('.ex'),i=ex?+ex.dataset.i:-1,row=b.closest('.set');
  if(a==='summary')return showSummary();
  if(a==='day'){di=+b.dataset.i;restDay=false;open=-1;put('emg-day-'+pi,di);renderTrain()}
  else if(a==='toggle'){const was=open;open=open===i?-1:i;if(was>=0&&was!==i)redraw(was);redraw(i)}
  else if(a==='step'){const f=row.querySelector(`input[data-f="${b.dataset.for}"]`);f.value=Math.max(0,(parseFloat(f.value)||0)+Number(b.dataset.v));f.dispatchEvent(new Event('input',{bubbles:true}))}
  else if(a==='log'){
    const raw=P[pi].days[di].x[i][0],name=canon(raw),wi=row.querySelector('[data-f="w"]'),ri=row.querySelector('[data-f="r"]'),w=wi.value===''?NaN:+wi.value,r=Math.round(+ri.value);
    if(!(w>=0&&w<=5000)){wi.focus();wi.classList.add('bad');return}
    if(!(r>0&&r<=1000)){ri.focus();ri.classList.add('bad');return}
    const wasComplete=!!$('#prog [data-act="summary"]');
    const k=+row.dataset.k,count=todays(name).length;delete drafts[name+'|'+k];
    add({name,weight:w,reps:r,set:Math.max(count,...todays(name).map(x=>x.set||0))+1,date:new Date().toISOString()});
    const t=target(P[pi].days[di].x[i][1]);const finished=!wasComplete&&progressBar().includes('data-act="summary"');
    if(finished)showSummary();else startTimer(restFor(name));
    if(todays(name).length===t.n&&i+1<P[pi].days[di].x.length){open=i+1;redraw(i);redraw(i+1);$(`.ex[data-i="${i+1}"]`).scrollIntoView({block:'nearest',behavior:'smooth'})}else redraw(i)}
  else if(a==='unlog'){remove(b.dataset.key);redraw(i)}
  else if(a==='addset'){const [raw,s]=P[pi].days[di].x[i],t=target(s),k=pi+'-'+di+'-'+i;extra[k]=setCount(canon(raw),t,i)-t.n+1;redraw(i)}
  else if(a==='timer')startTimer(+b.dataset.s);
  else if(a==='plus'){end=Math.max(end,Date.now())+30000;if(!tick)tick=setInterval(beat,250);beat()}
  else if(a==='stop'){clearInterval(tick);tick=0;$('#timer').hidden=true}
  else if(a==='chart'){hx=b.dataset.name;show('history')}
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
  if(e.target.matches('.search'))return results(e.target.value);
  const row=e.target.closest('.set');if(!row)return;e.target.classList.remove('bad');
  const i=+row.closest('.ex').dataset.i,name=canon(P[pi].days[di].x[i][0]),k=name+'|'+row.dataset.k;
  drafts[k]={w:row.querySelector('[data-f="w"]').value,r:row.querySelector('[data-f="r"]').value};
});
document.addEventListener('change',e=>{
  const c=e.target.dataset.change,v=e.target.value;if(!c)return;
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
    if(+w!==r.weight)remove(r.key);
    if(+w===r.weight){db.set(r.key,rec({...next,key:r.key,u:Date.now()}));commit()}else add(next);
    $('#editDialog').close();renderHistory()}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(later)sync();return}
  if(tick)keepAwake();
  if(renderedOn!==today()){renderedOn=today();pickToday();drafts={};extra={};show('train')}
});
addEventListener('online',()=>sync());
$('#pill').onclick=()=>show('settings');

load();save();pickToday();show('train');status(syncText,token?'Syncing':'');if(token)sync();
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
  const key='emg-summary-'+today()+'-'+pi+'-'+di;
  const saved=sample?{}:get(key,{});
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<small>${sample?'SAMPLE WORKOUT · PREVIEW ONLY':'WORKOUT COMPLETE'}</small>
  <h1>${esc(day.t)} · ${sample?16:times.length} sets</h1>
  <div style="text-align:center;padding:16px;background:#10161e;border-radius:14px">
  <strong aria-live="polite" style="font-size:34px;color:var(--lime)"></strong>
  <div>Estimated active calories</div></div>
  <form style="display:grid;gap:12px;margin-top:16px">
  <div class="controls"><label class="sel">Body weight (lb)<input name="lbs" type="number" min="1" max="1500" step="any" inputmode="decimal" required></label>
  <label class="sel">Minutes<input name="mins" type="number" min="1" max="1440" required></label></div>
  <small>Check the time from first to last set. Include normal rests and exclude long breaks.</small>
  <label class="sel">Overall effort<select name="effort"><option value="3.5">Standard lifting</option><option value="6">Vigorous lifting</option></select></label>
  <small>Approximate energy above rest, based on weight, time and effort. ${sample?'Sample values only.':'Saved on this device only.'}</small>
  <button class="solid">${sample?'Done':'Save summary'}</button><button class="ghost" type="button" data-act="close">Close</button></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),{lbs,mins,effort}=form.elements;
  lbs.value=sample?180:saved.lb??get('emg-body-lb','');
  mins.value=sample?52:saved.minutes??(span>0?span:'');
  effort.value=saved.met||3.5;
  function update(){
    dialog.querySelector('strong').textContent=form.checkValidity()?'≈ '+activeCalories(+lbs.value,+mins.value,+effort.value)+' kcal':'—';
  }
  form.oninput=update;
  form.onsubmit=e=>{
    e.preventDefault();
    if(!sample){
      put('emg-body-lb',+lbs.value);
      put(key,{lb:+lbs.value,minutes:+mins.value,met:+effort.value});
      if(storageBroken){dialog.querySelector('small').textContent='Storage unavailable. Saved in memory only.';return}
    }
    dialog.close();
  };
  dialog.onclose=()=>dialog.remove();
  update();dialog.showModal();
}
