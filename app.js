(function(){
'use strict';
const KEY='gymtracker.v1';
const VERSION='0.12.0';
const GEN=window.GTGen;
const SP=window.GTSpin;

/* ---------------- state ---------------- */
let S=null;
try{ S=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ S=null; }
if(!S||!S.exercises||!Array.isArray(S.plans)) S=window.GT_SEED();
// Migration 0.3: Feld "strava" enthält jetzt Stravas exercise_type (z. B. BARBELL_DEADLIFT)
(function(){ const seed=window.GT_SEED().exercises; let ch=false;
  Object.values(S.exercises).forEach(e=>{ const v=e.strava||''; if(!v||/^[A-Z0-9_]+$/.test(v)) return;
    e.strava=seed[e.id]&&seed[e.id].strava||v.toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,''); ch=true; });
  if(ch) save();
})();
// Migration 0.5: Maschinen/Kabelzug in 1-kg-Schritten (Armin, 22.11.), nur wenn noch der alte Standard drin ist
(function(){ if(S.mig05) return; const l=S.exercises.legpress, f=S.exercises.face;
  if(l&&l.step===2.5) l.step=1; if(f&&f.step===5) f.step=1; S.mig05=true; save(); })();
// Migration 0.7: Pläne A/B mit den BWS-Vorlagen abgeglichen (Armin, 28.11.). Nur Werte ändern, die noch exakt den
// Startdaten entsprechen (selbst Angepasstes bleibt), und je eine Abs-Übung in den Mattenblock vor den Seitstütz.
(function(){ if(S.mig07) return;
  const P=id=>S.plans.find(p=>p.id===id), I=(p,ex)=>p&&p.items.find(i=>i.ex===ex);
  const fix=(i,from,to)=>{ if(i&&Object.keys(from).every(k=>(i[k]||0)===from[k])) Object.assign(i,to); };
  const addAbs=(p,ex,sets,reps,secs)=>{ if(!p||p.items.some(i=>i.ex===ex)) return; adoptEx(ex); if(!S.exercises[ex]) return;
    const k=p.items.findIndex(i=>i.ex==='plank'); const it={ex,sets,reps,secs};
    if(k<0) p.items.push(it); else p.items.splice(k,0,it); };
  const a=P('A'), b=P('B');
  fix(I(a,'plank'),{sets:6,secs:40},{sets:4,secs:30});
  addAbs(a,'hollow',3,0,30);
  addAbs(b,'legraise',3,10,0);
  S.mig07=true; save(); })();
// Migration 0.7.1: Armin trainiert bewusst leichter mit 10–15 Wdh. und 1 min Pause (29.11.), Kreuzheben also zurück auf 3 × 10
(function(){ if(S.mig071) return; const a=S.plans.find(p=>p.id==='A'), i=a&&a.items.find(x=>x.ex==='dl');
  if(S.mig07&&i&&i.sets===3&&i.reps===8) i.reps=10; S.mig071=true; save(); })();
// Migration 0.7.2: Rudern und Negativ-Klimmzüge in Plan A doch wieder 3 Sätze (Armin, 29.11.)
(function(){ if(S.mig072) return; const a=S.plans.find(p=>p.id==='A');
  if(S.mig07&&a) a.items.forEach(i=>{ if((i.ex==='row'||i.ex==='negpu')&&i.sets===2) i.sets=3; }); S.mig072=true; save(); })();
// Migration 0.4: die zwei „Unbekannt“-Übungen sind geklärt (Armin, 22.11.): in seinen eigenen Trainings und Plan B
// war Unbekannt 1 = Rudern brustgestützt, Unbekannt 2 = Seitheben; in den Strava-Startdaten genau umgekehrt.
(function(){
  const u1=S.exercises.u1, u2=S.exercises.u2;
  if(!u1&&!u2) return;
  const auto=e=>e&&/^Unbekannt/.test(e.name);
  if(!auto(u1)||!auto(u2)) return; // schon selbst umbenannt: nichts anfassen
  if(!S.exercises.latraise) S.exercises.latraise={id:'latraise',name:'Seitheben KH',type:'weight',strava:'LATERAL_RAISE_GENERIC',step:2.5,rest:60};
  const own={u1:'row',u2:'latraise'}, fromStrava={u1:'latraise',u2:'row'};
  S.plans.forEach(p=>p.items.forEach(i=>{ if(own[i.ex]) i.ex=own[i.ex]; }));
  S.history.forEach(h=>{ const m=h.source==='strava'?fromStrava:own; h.ex.forEach(e=>{ if(m[e.ex]) e.ex=m[e.ex]; }); });
  if(S.active) S.active.ex.forEach(e=>{ if(own[e.ex]) e.ex=own[e.ex]; });
  delete S.exercises.u1; delete S.exercises.u2; save();
})();
// Migration 0.9: Heimtraining nur mit Körpergewicht und Bändern (Armin, 03.12.), für Tage ohne Studio.
// Eigener Plan „H“, läuft nicht in der Studio-Rotation mit und verschiebt den Generator-Schwerpunkt nicht.
(function(){ if(S.mig09) return;
  if(!S.plans.some(p=>p.home)){
    const it=(ex,sets,reps,secs,ss)=>{ adoptEx(ex); const o={ex,sets,reps:reps||0,secs:secs||0}; if(ss) o.ss=ss; return o; };
    S.plans.push({id:'H',name:'Zuhause · Körpergewicht & Band',home:true,focus:'home',archived:false,items:[
      it('cardio',1,0,300),
      it('h_row',3,15,0,1), it('h_push',3,12,0,1),
      it('h_squat',3,15,0,2), it('h_pullap',3,15,0,2),
      it('h_lunge',3,20,0,3), it('h_pallof',3,10,0,3),
      it('hipraise',3,15), it('bdeadbug',3,16), it('plank',4,0,30),
      it('st_hipflex',1,0,30), it('st_glute',1,0,30)]});
  }
  S.mig09=true; save(); })();
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){ toast('Speichern fehlgeschlagen'); } }
try{ navigator.storage&&navigator.storage.persist&&navigator.storage.persist(); }catch(e){}

// UI state (not persisted)
let view='home', genSwap=-1, editPlan=null, editItem=-1, sheet=null, sheetArg=null, confirmKey=null;
let up=null; // laufender Strava-Upload {id,msg,err}
const SV=window.GTStrava;

const app=document.getElementById('app');
const restEl=document.getElementById('rest');
const toastEl=document.getElementById('toast');

/* ---------------- helpers ---------------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fw=w=>Number(w).toLocaleString('de-DE',{maximumFractionDigits:2});
const mmss=sec=>{sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
const dfmt=t=>new Date(t).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'});
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// Dehnen (Armin, 13.12.): ein lockerer Abschlussblock ohne eigene Uhr, Sätze und Pausen. Die Dehnübungen aus Plan
// bzw. Generator stehen darin nur als Gedächtnisstütze, ein Tipp auf „Fertig“ schließt den Block ab.
const STRETCH_BLOCK={id:'stretch',name:'Dehnen zum Abschluss',type:'block',stretch:true,rest:0};
const EX=id=>id==='stretch'?STRETCH_BLOCK:S.exercises[id]||GEN.CAT[id]||{id,name:'?',type:'weight',step:2.5,rest:60};
const A=()=>S.active;
const curItem=()=>A()&&A().ex[A().cur];

function setStr(e,s){
  if(s.s!=null) return mmss(s.s);
  if(s.b!=null) return GEN.bandName(s.b)+' × '+s.r;
  if(EX(e).type==='bodyweight') return (s.w?'+'+fw(s.w)+' kg × ':'')+s.r;
  return fw(s.w)+' × '+s.r;
}
function setsLine(e,sets){
  if(!sets||!sets.length) return '–';
  const strs=sets.map(s=>setStr(e,s));
  return strs.every(x=>x===strs[0])&&strs.length>1 ? sets.length+'× '+strs[0] : strs.join(' · ');
}
function lastSets(exId,beforeStart){
  for(let i=S.history.length-1;i>=0;i--){
    const h=S.history[i]; if(beforeStart&&h.start>=beforeStart) continue;
    const e=h.ex.find(x=>x.ex===exId&&x.sets.length); if(e) return {sets:e.sets,date:h.start};
  }
  return null;
}
function planLastUsed(pid){ let t=0; S.history.forEach(h=>{ if(h.plan===pid&&h.start>t) t=h.start; }); return t; }
function activePlans(){ return S.plans.filter(p=>!p.archived); }
// Heimpläne laufen nicht in der Studio-Rotation mit
function gymPlans(){ return activePlans().filter(p=>!p.home); }
function homePlans(){ return activePlans().filter(p=>p.home); }
function nextPlan(){ return gymPlans().slice().sort((a,b)=>planLastUsed(a.id)-planLastUsed(b.id))[0]||null; }
function clampCap(e,w){ const c=EX(e).cap; return (c>0&&w>c)?c:w; }

// Zielgewicht einer Plan-Übung: manuell gesetzt (it.weight) oder letzter Satz aus dem letzten Training
function targetW(it,before){
  const e=EX(it.ex); if(e.type==='time'||e.type==='band') return null;
  if(it.weight!=null&&it.weight!=='') return clampCap(it.ex,+it.weight);
  const l=lastSets(it.ex,before); const ws=l?l.sets.filter(s=>s.w!=null):[];
  return clampCap(it.ex, ws.length?ws[ws.length-1].w:(e.type==='bodyweight'?0:20));
}
// Band: Stärke vom letzten Mal (letzter Satz), sonst „Leicht“
function targetBand(it,before){
  const l=lastSets(it.ex,before); const bs=l?l.sets.filter(s=>s.b!=null):[];
  return bs.length?bs[bs.length-1].b:2;
}
// Einarmig/einbeinig: Sätze gelten pro Seite, im Training wird verdoppelt (links, rechts, links, …)
function isSide(id){ const o=S.exercises[id]; if(o&&o.side!=null) return !!o.side; return !!(GEN.CAT[id]&&GEN.CAT[id].side); }
const sideOf=i=>i%2===0?'links':'rechts';
function targetStr(it,before){
  const e=EX(it.ex);
  if(e.stretch) return it.block?'locker, ohne Uhr':'locker';
  const sd=it.sides!=null?it.sides:isSide(it.ex), per=it.sides?Math.ceil(it.sets/2):it.sets, js=sd?' je Seite':'';
  if(e.type==='time') return per+' × '+mmss(it.secs||30)+js;
  if(e.type==='band') return per+' × '+(it.reps||10)+js+' · Band '+GEN.bandName(targetBand(it,before));
  const w=targetW(it,before);
  return per+' × '+(it.reps||10)+js+(e.type==='bodyweight'?(w?' · +'+fw(w)+' kg':' · Eigengew.'):' · '+fw(w)+' kg');
}
function suggest(it){
  const e=EX(it.ex), idx=it.done.length;
  if(e.type==='time'){
    if(it.secs) return {s:it.secs};
    const l=lastSets(it.ex); return {s:l?(l.sets[Math.min(idx,l.sets.length-1)].s||30):30};
  }
  if(e.type==='band'){ const own=it.done.filter(x=>x.b!=null); return {b:own.length?own[own.length-1].b:targetBand(it,A()&&A().start),r:it.reps||10}; }
  let w, r=it.reps||0;
  const own=it.done.filter(x=>x.w!=null);
  w=own.length?own[own.length-1].w:targetW(it,A()&&A().start);
  if(!r) r=10;
  return {w:clampCap(it.ex,w),r};
}
function draft(it){ if(!it.draft) it.draft=suggest(it); return it.draft; }

/* ---------------- audio, wake lock ---------------- */
let actx=null, wake=null;
function unlockAudio(){
  try{
    if(!actx){ actx=new (window.AudioContext||window.webkitAudioContext)();
      const b=actx.createBuffer(1,1,22050), s=actx.createBufferSource(); s.buffer=b; s.connect(actx.destination); s.start(0); }
    if(actx.state!=='running') actx.resume();
  }catch(e){}
}
function beep(kind){
  if(!S.settings.sound) return;
  try{
    if(!actx) return; if(actx.state!=='running') actx.resume();
    if(S.settings.ignoreMute&&navigator.audioSession){ try{ navigator.audioSession.type='playback'; setTimeout(()=>{try{navigator.audioSession.type='auto'}catch(e){}},1600); }catch(e){} }
    // [Startzeit s, Frequenz Hz, Dauer s]
    const tones=kind==='short'?[[0,1046,.25]]:kind==='tick'?[[0,880,.13]]:kind==='go'?[[0,1320,.7]]
      :kind==='demo'?[[0,880,.13],[1,880,.13],[2,880,.13],[3,880,.13],[4,1320,.7]]:[[0,880,.25],[.3,880,.25],[.6,1320,.25]];
    const vol=S.settings.volume||0.8;
    tones.forEach(([t,f,d])=>{
      const o=actx.createOscillator(), g=actx.createGain(); o.type='sine'; o.frequency.value=f; o.connect(g); g.connect(actx.destination);
      const s=actx.currentTime+t+.03; g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(vol,s+.02); g.gain.setValueAtTime(vol,s+Math.max(.03,d-.08)); g.gain.exponentialRampToValueAtTime(.0001,s+d); o.start(s); o.stop(s+d+.02);
    });
  }catch(e){}
  try{ navigator.vibrate&&navigator.vibrate([200,100,200]); }catch(e){}
}
async function lockScreen(){
  try{ if((A()||S.spin)&&'wakeLock' in navigator&&!wake){ wake=await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>{wake=null;}); } }catch(e){}
}
function unlockScreen(){ try{ wake&&wake.release(); }catch(e){} wake=null; }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'){ lockScreen(); render(); } });

/* ---------------- toast + undo ---------------- */
let toastT=0, undoFn=null;
function toast(msg,undo){
  undoFn=undo||null;
  toastEl.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button type="button" data-a="undo">Rückgängig</button>':'');
  toastEl.hidden=false; clearTimeout(toastT);
  toastT=setTimeout(()=>{toastEl.hidden=true;undoFn=null;},5000);
}

/* ---------------- workout logic ---------------- */
function startWorkout(plan){
  const items=plan?plan.items:[];
  S.active={plan:plan?plan.id:null,name:plan?plan.name:'Freies Training',focus:plan&&plan.focus||null,start:Date.now(),cur:0,rest:null,clock:null,
    ex:items.filter(i=>!EX(i.ex).stretch).map(i=>{ const sd=isSide(i.ex); return {ex:i.ex,sets:sd?i.sets*2:i.sets,sides:sd,reps:i.reps,secs:i.secs,weight:i.weight,isNew:!!i.isNew,ss:i.ss||0,done:[],skipped:false,draft:null}; })};
  // alle Dehnübungen zu einem Abschlussblock zusammenfassen, der steht immer am Ende
  const st=items.filter(i=>EX(i.ex).stretch).map(i=>i.ex);
  if(st.length) S.active.ex.push({ex:'stretch',block:true,list:st,sets:1,sides:false,ss:0,done:[],skipped:false,draft:null});
  view='home'; sheet=S.active.ex.length?null:'swap'; sheetArg='add';
  save(); lockScreen(); render();
}
/* ---------------- generator ---------------- */
// Vorschlag bleibt stehen, bis ein neues Training gespeichert wird (dann kommt der nächste Schwerpunkt)
function ensureGen(){
  const g=S.gen;
  // Vorschlag aus 0.7 behalten, nur Supersätze nachträglich bilden
  if(g&&g.v===GEN.V-1&&g.items){ g.items=GEN.finalize(S,g.items); g.v=GEN.V; save(); }
  // gespeicherter Vorschlag fliegt auch raus, wenn eine Übung inzwischen nicht mehr im Katalog ist (z. B. Seal Row)
  if(g&&g.v===GEN.V&&!S.history.some(h=>h.start>=g.created)&&g.items.every(i=>GEN.CAT[i.ex])) return g;
  S.gen=GEN.generate(S,GEN.suggestFocus(S)); save(); return S.gen;
}
function regen(focus){ S.gen=GEN.generate(S,focus||S.gen.focus); save(); }
function startGen(){
  const g=ensureGen();
  // neue Katalogübungen in deine Übungsliste übernehmen (danach gelten deine Einstellungen dafür)
  g.items.forEach(i=>adoptEx(i.ex));
  startWorkout({id:'gen:'+g.focus,name:GEN.focusName(g.focus),focus:g.focus,items:g.items});
}
function adoptEx(id){ if(S.exercises[id]||!GEN.CAT[id]) return; const c=GEN.CAT[id];
  const e={id:c.id,name:c.name,type:c.type,strava:c.strava,step:c.step,rest:c.rest}; if(c.home) e.home=true; if(c.cap) e.cap=c.cap; if(c.note) e.note=c.note; if(c.stretch) e.stretch=true; if(c.side) e.side=true; S.exercises[c.id]=e; }
function genNewCount(g){ return g.items.filter(i=>i.isNew).length; }

function itemDone(it){ return it.skipped||it.done.length>=it.sets; }
function findNext(from){
  const a=A(), n=a.ex.length;
  for(let k=1;k<=n;k++){ const i=(from+k)%n; if(!itemDone(a.ex[i])) return i; }
  return -1;
}
function nextText(i){
  const a=A(); if(i<0) return null; const it=a.ex[i]; const e=EX(it.ex);
  if(it.block) return {name:e.name,val:'locker',set:'Abschluss'};
  const d=draft(it);
  return {name:e.name+(it.sides?' · '+sideOf(it.done.length):''), val: e.type==='time'?mmss(d.s):e.type==='band'?GEN.bandName(d.b)+' × '+d.r:(e.type==='bodyweight'&&!d.w?d.r+' Wdh.':fw(d.w)+' kg × '+d.r), set:'Satz '+(it.done.length+1)+' von '+Math.max(it.sets,it.done.length+1)};
}
/* ---------------- Supersätze ---------------- */
// Partner im Paar (gleiche ss-Nummer), -1 wenn keiner. A = der erste des Paars in der Liste.
function partnerOf(i){ const a=A(), it=a.ex[i]; if(!it||!it.ss) return -1; return a.ex.findIndex((x,k)=>k!==i&&x.ss===it.ss); }
function isSsA(i){ const a=A(), p=partnerOf(i); return p>=0&&i<p; }
/* ---------------- Gerät besetzt (0.10): später machen, ersetzen ---------------- */
// Zustand vorher merken, damit "Rückgängig" alles zurückdreht (Reihenfolge, Paare, aktuelle Übung)
function snapWorkout(){ const a=A(), s=JSON.stringify({ex:a.ex,cur:a.cur});
  return ()=>{ if(A()!==a) return; const o=JSON.parse(s); a.ex=o.ex; a.cur=o.cur; a.clock=null; save(); render(); }; }
function isHomeWorkout(){ const a=A(); return a.focus==='home'||!!(S.plans.find(p=>p.id===a.plan)||{}).home; }
// Gibt es außer der aktuellen noch eine offene Übung?
function otherOpen(){ const a=A(); return a.ex.some((x,i)=>i!==a.cur&&!itemDone(x)); }
// Paar auflösen, falls die Übung in einem steckt. true, wenn getrennt wurde.
function splitPair(i){ const a=A(), p=partnerOf(i); if(p<0) return false; a.ex[i].ss=0; a.ex[p].ss=0; return true; }
// Später machen: Übung ans Ende ihres Blocks (Geräte vor Matte vor Dehnen), weiter mit der nächsten offenen
function doLater(){
  const a=A(), from=a.cur, it=a.ex[from], undo=snapWorkout();
  const split=splitPair(from);
  a.ex.splice(from,1);
  const r=GEN.rank(it); let at=0;
  a.ex.forEach((x,k)=>{ if(GEN.rank(x)<=r) at=k+1; });
  a.ex.splice(at,0,it);
  // nächste offene Übung ab der alten Position (dort steht jetzt die bisher nächste)
  const n=a.ex.length; let nx=-1;
  for(let k=0;k<n;k++){ const i=(from+k)%n; if(a.ex[i]!==it&&!itemDone(a.ex[i])){ nx=i; break; } }
  a.cur=nx>=0?nx:a.ex.indexOf(it); a.clock=null; sheet=null; save(); render();
  toast(split?'Später, Supersatz getrennt':'Kommt später dran',undo);
}
// passende Alternativen: gleiches Bewegungsmuster, bekannte Übungen zuerst, dann zuletzt gemachte
function altsFor(exId){
  const a=A(), c=GEN.CAT[exId]; if(!c||!c.pats) return [];
  const used=new Set(a.ex.map(x=>x.ex)), k=GEN.known(S), pats=c.pats;
  const list=isHomeWorkout()
    ? Object.values(GEN.CAT).filter(e=>e.home&&!used.has(e.id)&&e.pats.some(q=>pats.includes(q))).map(e=>({e:GEN.info(S,e.id),isNew:!k.has(e.id),last:0}))
    : GEN.candidates(S,pats,[...used]);
  return list.sort((x,y)=>((x.e.pats[0]===pats[0]?0:1)-(y.e.pats[0]===pats[0]?0:1))||(x.isNew-y.isNew)||(y.last-x.last)||x.e.name.localeCompare(y.e.name,'de'));
}
// Aktuelle Übung ersetzen. Schon erledigte Sätze bleiben als eigene Übung stehen, der Ersatz kommt direkt dahinter.
// Im Supersatz bleibt das Paar nur, wenn der Ersatz nach den Generator-Regeln zum Partner passt.
function replaceCurrent(id){
  const a=A(), i=a.cur, old=a.ex[i], undo=snapWorkout();
  adoptEx(id);
  const e=GEN.info(S,id)||EX(id), mk=GEN.CAT[id]?GEN.makeItem(S,e,!GEN.known(S).has(id),-1):{sets:old.sides?Math.ceil(old.sets/2):old.sets,reps:e.type==='time'?0:(old.reps||10),secs:e.type==='time'?(old.secs||45):0};
  const sd=isSide(id);
  const nu={ex:id,sets:sd?mk.sets*2:mk.sets,sides:sd,reps:mk.reps,secs:mk.secs,weight:mk.weight,isNew:!!mk.isNew,ss:0,done:[],skipped:false,draft:null};
  const p=partnerOf(i); let split=false;
  if(p>=0){ const pe=GEN.info(S,a.ex[p].ex); if(pe&&e.pats&&GEN.pairScore(e,pe)>0) nu.ss=old.ss; else split=splitPair(i); }
  if(old.done.length){ old.sets=old.done.length; old.skipped=false; old.ss=0; a.ex.splice(i+1,0,nu); a.cur=i+1; }
  else a.ex[i]=nu;
  a.clock=null; sheet=null; save(); render();
  toast(EX(id).name+(split?', Supersatz getrennt':' statt '+EX(old.ex).name),undo);
}
// Wohin geht's, wenn die aktuelle Übung dn erledigte Sätze hat? {i, sec, lbl}
function nextAfter(cur,dn){
  const a=A(), it=a.ex[cur], e=EX(it.ex), done=it.skipped||dn>=it.sets;
  if(it.sides&&!done&&dn%2===1) return {i:cur,sec:10};          // nach links nur kurz wechseln
  const p=partnerOf(cur);
  if(p>=0&&!itemDone(a.ex[p])){
    if(isSsA(cur)) return {i:p,sec:GEN.SS_SWITCH,lbl:'Wechsel zu '+EX(a.ex[p].ex).name};
    return {i:p,sec:Math.max(GEN.SS_REST,e.rest||60,EX(a.ex[p].ex).rest||60)};
  }
  if(!done) return {i:cur,sec:e.rest||60};
  const n=a.ex.length;
  for(let k=1;k<n;k++){ const i=(cur+k)%n; if(!itemDone(a.ex[i])) return {i,sec:it.block||a.ex[i].block?0:e.rest||60}; }
  return {i:-1};
}
function logSet(value){
  const a=A(), it=curItem(); if(!it) return;
  const e=EX(it.ex);
  const rec=e.type==='time'?{s:value!=null?value:draft(it).s,t:Date.now()}:e.type==='band'?{b:draft(it).b,r:draft(it).r,t:Date.now()}:{w:draft(it).w,r:draft(it).r,t:Date.now()};
  if(e.type!=='time'&&!(rec.r>0)){ toast('Erst Wiederholungen einstellen'); return; }
  const prevCur=a.cur;
  it.done.push(rec); it.draft=null; a.clock=null;
  const nx=nextAfter(a.cur,it.done.length), nxt=nx.i;
  if(nxt>=0&&!nx.sec) a.cur=nxt, a.rest=null;  // zum Dehnen gibt's keine Pause-Uhr
  else if(nxt>=0){
    a.cur=nxt;
    a.rest={end:Date.now()+nx.sec*1000,total:nx.sec*1000,beeped:false}; if(nx.lbl) a.rest.lbl=nx.lbl;
  } else a.rest=null;
  save(); render();
  toast((e.type==='time'?mmss(rec.s):setStr(it.ex,rec))+' gespeichert',()=>{
    it.done.pop(); it.draft=null; a.cur=prevCur; a.rest=null; if(sheet==='finish') sheet=null; save(); render();
  });
  if(nxt<0){ sheet='finish'; render(); }
}
// Dehnblock abhaken: kein Satz, nur „erledigt“ mit Zeitpunkt
function doneStretch(){
  const a=A(), it=curItem(); if(!it||!it.block) return;
  const prevCur=a.cur; it.done=[{t:Date.now()}]; it.skipped=false; a.clock=null; a.rest=null;
  const n=findNext(a.cur); if(n>=0) a.cur=n;
  save(); render();
  toast('Dehnen erledigt',()=>{ it.done=[]; a.cur=prevCur; if(sheet==='finish') sheet=null; save(); render(); });
  if(n<0){ sheet='finish'; render(); }
}
function finishWorkout(){
  const a=A();
  const sb=a.ex.find(i=>i.block&&i.done.length);
  const ex=a.ex.filter(i=>!i.block&&i.done.length).map(i=>({ex:i.ex,sets:i.done.map(s=>s.s!=null?{s:s.s,t:s.t}:s.b!=null?{b:s.b,r:s.r,t:s.t}:{w:s.w,r:s.r,t:s.t})}));
  unlockScreen();
  if(!ex.length&&!sb){ S.active=null; sheet=null; save(); render(); toast('Leeres Training verworfen'); return; }
  const w={id:uid('w'),plan:a.plan,name:a.name,start:a.start,end:Date.now(),ex,sync:'offen'}; if(a.focus) w.focus=a.focus;
  if(sb) w.stretch={ex:sb.list,t:sb.done[0].t};
  // manuelles Zielgewicht gilt bis zum nächsten Training dieser Übung, danach zählt das echte Gewicht
  const pl=S.plans.find(p=>p.id===a.plan); if(pl) pl.items.forEach(i=>{ if(ex.some(x=>x.ex===i.ex)) delete i.weight; });
  S.history.push(w); S.active=null; sheet='summary'; sheetArg=w.id; save(); render();
}
function stats(w){
  let sets=0,vol=0; w.ex.forEach(e=>(e.sets||e.done||[]).forEach(s=>{sets++; if(s.w) vol+=s.w*s.r;}));
  return {sets,vol,dur:Math.round(((w.end||Date.now())-w.start)/60000)};
}

/* ---------------- render ---------------- */
function render(){
  const y=document.querySelector('.scroll')?.scrollTop||0;
  if(S.spin) app.innerHTML=vSpin();
  else if(A()) app.innerHTML=vWorkout();
  else if(view==='spinpre') app.innerHTML=vSpinPre();
  else if(view==='plans') app.innerHTML=vPlans();
  else if(view==='plan') app.innerHTML=vPlanEdit();
  else if(view==='item') app.innerHTML=vItemEdit();
  else if(view==='settings') app.innerHTML=vSettings();
  else if(view==='gen') app.innerHTML=vGen();
  else app.innerHTML=vHome();
  if(keepScroll){ const sc=document.querySelector('.scroll'); if(sc) sc.scrollTop=y; } keepScroll=false;
  document.getElementById('sheet')?.remove();
  const sh=sheet?vSheet():'';
  if(sh){ const d=document.createElement('div'); d.id='sheet'; d.innerHTML=sh; document.body.appendChild(d); }
  tick();
}
let keepScroll=false;

function genList(g,interactive){
  return `<ul class="exl gl${interactive?' ia':''}">${g.items.map((i,k)=>{const e=EX(i.ex);
    const ssA=i.ss&&g.items.findIndex(x=>x.ss===i.ss)===k, ssh=ssA?`<li class="ssh"><span>⇄ Supersatz ${i.ss} · abwechselnd</span></li>`:
      e.stretch&&g.items.findIndex(x=>EX(x.ex).stretch)===k?`<li class="ssh"><span>Dehnen zum Abschluss · locker, ohne Uhr</span></li>`:'';
    return ssh+genLi(i,k,e,interactive);}).join('')}</ul>`;
}
function genLi(i,k,e,interactive){ const cls=i.ss?' class="ss"':'';
    const val=e.stretch?'':esc(targetStr(i));
    const nm=`${esc(e.name)}${i.isNew?' <span class="badge new">neu</span>':''}`;
    if(interactive){ const how=i.isNew&&GEN.CAT[i.ex]&&GEN.CAT[i.ex].how?`<span class="how">${esc(GEN.CAT[i.ex].how)}</span>`:'';
      const inner=`<span class="gn"><b>${esc(e.name)}</b>${i.isNew?'<span class="badge new">neu</span>':''}${how}</span><span class="num">${val}${i.ex!=='cardio'?' ›':''}</span>`;
      return i.ex==='cardio'?`<li><div class="gitem static">${inner}</div></li>`:`<li${cls}><button class="gitem" data-a="gen-swap" data-i="${k}">${inner}</button></li>`; }
    return `<li${cls}><span>${nm}</span><span class="num">${val}</span></li>`;
}
function vHome(){
  if(!S.settings.genOff) return vHomeGen();
  return vHomePlans();
}
function weekLine(){ const n=GEN.weekCount(S); return `<p class="note">Diese Woche: <b class="num" style="color:var(--fg)">${n}</b> von 3 Einheiten${n>=3?' ✓':''}</p>`; }
// Hinweis unter dem Titel, nur für Schwerpunkte außerhalb der Rotation (Haltung: wie trainieren)
function focusHint(id,onCard){ const f=GEN.FOCI.find(x=>x.id===id); return f&&f.manual?`<p class="note"${onCard?' style="color:rgba(255,255,255,.85)"':''}>${esc(f.short)}</p>`:''; }
function vHomeGen(){
  const g=ensureGen(), plans=gymPlans();
  const others=GEN.FOCI.filter(f=>f.id!==g.focus);
  const hist=S.history.slice().reverse().slice(0,6);
  return `
  <header class="home-h pad"><h1>Gym<span>Tracker</span></h1><button class="btn sm ghost" data-a="go" data-v="settings" aria-label="Einstellungen">⚙︎</button></header>
  <main class="scroll pad">
    <div class="today">
      <span class="lbl">Heute dran · ca. ${GEN.estimate(S,g.items)} min${genNewCount(g)?' · '+genNewCount(g)+' neu':''}</span><h2>${esc(GEN.focusName(g.focus))}</h2>${focusHint(g.focus,true)}
      ${genList(g,false)}
      <button class="go-btn" data-a="gen-start">▶ Training starten</button>
      <button class="adj-btn" data-a="go" data-v="gen">Ansehen &amp; anpassen</button>
    </div>
    ${weekLine()}
    <section class="sect"><h3>Anderer Schwerpunkt</h3><div class="chips">${others.map(f=>`<button class="chip" data-a="gen-focus" data-v="${f.id}">${esc(f.name)}</button>`).join('')}</div></section>
    ${plans.length?`<section class="sect"><h3>Oder fester Plan</h3><div class="list">${plans.map(p=>`<button class="card" data-a="start" data-id="${esc(p.id)}"><div class="row"><b>${esc(p.name)}</b><span class="muted">▶</span></div><span class="note">${esc(p.items.map(i=>EX(i.ex).name).join(', '))}</span></button>`).join('')}</div></section>`:''}
    ${spinSection()}
    ${homeSection()}
    <div class="links"><button class="btn" data-a="go" data-v="plans">Pläne</button><button class="btn" data-a="start-free">Ohne Plan</button></div>
    ${histSection(hist)}
    <p class="note">Version ${VERSION} · Daten bleiben nur auf diesem Gerät.</p>
  </main>`;
}
// Tage ohne Studio: Heimplan(e) als eigene Karte
function homeSection(){
  const hp=homePlans(); if(!hp.length) return '';
  return `<section class="sect"><h3>Kein Studio heute?</h3><div class="list">${hp.map(p=>`<button class="card home" data-a="start" data-id="${esc(p.id)}"><div class="row"><b>🏠 ${esc(p.name)}</b><span class="muted">▶</span></div><span class="note">ca. 45 min · Matte, Stuhl und Bänder · ${esc(p.items.filter(i=>i.ex!=='cardio'&&!EX(i.ex).stretch).map(i=>EX(i.ex).name).join(', '))}</span></button>`).join('')}</div></section>`;
}
function histSection(hist){
  return hist.length?`<section class="sect"><h3>Letzte Trainings</h3><div class="list">${hist.map(h=>{const st=stats(h);return `<button class="card" data-a="hist" data-id="${esc(h.id)}"><div class="row"><b>${esc(dfmt(h.start))} · ${esc(h.name||planName(h.plan))}</b><span class="muted num">${st.sets} Sätze</span></div><span class="note">${esc(h.ex.map(e=>EX(e.ex).name).join(', '))}${h.source==='strava'?' · <span class="badge">aus Strava</span>':h.stravaId?' · <span class="badge">in Strava ✓</span>':' · <span class="badge" style="color:var(--warn)">nicht hochgeladen</span>'}</span></button>`}).join('')}</div></section>`:'';
}
function vGen(){
  const g=ensureGen(), n=genNewCount(g);
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="home" aria-label="Zurück">‹</button><div class="grow"><b>${esc(GEN.focusName(g.focus))}</b><span class="note">ca. ${GEN.estimate(S,g.items)} min · ${g.items.length-1} Übungen + Cardio</span></div><button class="btn sm" data-a="gen-reroll">🎲 Neu</button></header>
  <main class="scroll pad">
    ${focusHint(g.focus)}
    <p class="note">Tipp auf eine Übung, um sie zu tauschen.${n?` ${n} neue Übung${n>1?'en':''} drin (max. ${GEN.MAX_NEW} plus eine Abs-Übung), die Gewichte dafür sind bewusst leicht.`:''}</p>
    ${genList(g,true)}
    <div class="chips">${GEN.FOCI.map(f=>`<button class="chip${f.id===g.focus?' on':''}" data-a="gen-focus" data-v="${f.id}">${esc(f.name)}</button>`).join('')}</div>
    <p class="note">Gewicht: wie letztes Mal, +1 Schritt wenn du alle Ziel-Wdh. geschafft hast. Kreuzheben höchstens +2,5 kg und nie über deine Obergrenze.</p>
  </main>
  <footer class="dock pad" style="grid-template-columns:1fr"><button class="done-btn" data-a="gen-start">▶ Training starten</button></footer>`;
}
function vHomePlans(){
  const np=nextPlan(), others=gymPlans().filter(p=>p!==np);
  const hist=S.history.slice().reverse().slice(0,6);
  const planLine=p=>p.items.map(i=>EX(i.ex).name).join(', ');
  const planList=p=>`<ul class="exl">${p.items.map(i=>`<li><span>${esc(EX(i.ex).name)}</span><span class="num">${esc(targetStr(i))}</span></li>`).join('')}</ul>`;
  return `
  <header class="home-h pad"><h1>Gym<span>Tracker</span></h1><button class="btn sm ghost" data-a="go" data-v="settings" aria-label="Einstellungen">⚙︎</button></header>
  <main class="scroll pad">
    ${np?`<button class="today" data-a="start" data-id="${esc(np.id)}">
      <span class="lbl">Heute dran</span><h2>${esc(np.name)}</h2>
      ${planList(np)}
      <span class="go">▶ Training starten</span></button>`:`<div class="card"><b>Kein aktiver Plan</b><p class="note">Leg unter „Pläne“ einen an.</p></div>`}
    ${others.length?`<section class="sect"><h3>Oder stattdessen</h3><div class="list">${others.map(p=>`<button class="card" data-a="start" data-id="${esc(p.id)}"><div class="row"><b>${esc(p.name)}</b><span class="muted">▶</span></div><span class="note">${esc(planLine(p))}</span></button>`).join('')}</div></section>`:''}
    ${spinSection()}
    ${homeSection()}
    <div class="links"><button class="btn" data-a="go" data-v="plans">Pläne</button><button class="btn" data-a="start-free">Ohne Plan</button></div>
    ${histSection(hist)}
    <p class="note">Version ${VERSION} · Daten bleiben nur auf diesem Gerät.</p>
  </main>`;
}
function planName(pid){ const p=S.plans.find(x=>x.id===pid); return p?p.name:'Training'; }


/* ---------------- Spinning ---------------- */
// Spotify-Playlists (13.12., per Spotify-KI aus Armins Genres erstellt), in den Einstellungen überschreibbar
const SPIN_PL={s45:'https://open.spotify.com/playlist/10UsYrQ3WEE7alTeKlmpUr',s60:'https://open.spotify.com/playlist/6kQZJfBXkAOgE7lzWwgBgS'};
const spinZones=()=>Array.isArray(S.settings.hrz)&&S.settings.hrz.length===4?S.settings.hrz:SP.HRZ;
const spinPl=id=>(S.settings.spinPl||{})[id]||SPIN_PL[id]||'';
const spinSec=()=>{ const r=S.spin; return Math.max(0,((r.paused||Date.now())-r.start)/1000); };
const spinIdx=()=>SP.segAt(SP.prog(S.spin.prog),spinSec());
const ZC=['','#6b8a99','#3f7ee8','#35a862','#e8b931','#e0524a'];
function spinProfile(pr,mark){
  // Balken je Phase: Höhe = Zone, Farbe = Zone, Stehphasen schraffiert
  const W=1000,H=120; let x=0;
  const bars=pr.segs.map(s=>{ const w=s.d/pr.total*W, h=H*(.18+.82*(s.z[1]-1)/4), r=`<rect x="${x.toFixed(1)}" y="${(H-h).toFixed(1)}" width="${Math.max(1,w-1.5).toFixed(1)}" height="${h.toFixed(1)}" fill="${ZC[s.z[1]]}"${s.pos==='stand'?' fill-opacity="1" stroke="#fff" stroke-width="3"':' fill-opacity=".8"'}/>`; x+=w; return r; }).join('');
  const m=mark!=null?`<rect x="${(mark/pr.total*W).toFixed(1)}" y="0" width="5" height="${H}" fill="#fff"/>`:'';
  return `<svg class="spinprof" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${bars}${m}</svg>`;
}
function spinSection(){
  const last=(S.rides||[]).slice(-1)[0];
  return `<section class="sect"><h3>Spinning</h3><div class="grid2">${SP.PROGS.map(p=>`<button class="card spin" data-a="spin-pre" data-id="${p.id}"><b>🚴 ${p.total/60} min</b><span class="note">${esc(p.sub)}</span>${spinProfile(p)}</button>`).join('')}</div>
    ${last?`<p class="note">Zuletzt: ${esc(dfmt(last.start))} · ${esc(SP.prog(last.prog)?SP.prog(last.prog).name:'Spinning')}</p>`:''}</section>`;
}
function vSpinPre(){
  const pr=SP.prog(sheetArg)||SP.PROGS[0], z=spinZones(), pl=spinPl(pr.id);
  const blocks=[]; pr.segs.forEach(s=>{ const l=blocks[blocks.length-1]; if(l&&l.n===s.blk) l.d+=s.d; else blocks.push({n:s.blk,d:s.d,segs:[]}); blocks[blocks.length-1].segs.push(s); });
  const blkLine=b=>{ const u=[]; b.segs.forEach(s=>{ const k=s.name+'|'+s.pos; if(!u.some(x=>x.k===k)) u.push({k,s}); });
    return u.map(({s})=>`${s.pos==='stand'?'⬆ ':''}${esc(s.name)} ${s.rpm[0]}–${s.rpm[1]}`).join(' · '); };
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="home" aria-label="Zurück">‹</button><div class="grow"><b>${esc(pr.name)}</b><span class="note">${pr.total/60} min · davon ${fw(SP.standSecs(pr)/60)} min stehend</span></div></header>
  <main class="scroll pad">
    ${spinProfile(pr)}
    <div class="zleg">${[1,2,3,4,5].map(i=>`<span><i style="background:${ZC[i]}"></i>Z${i} ${SP.bpm(z,[i,i])}</span>`).join('')}</div>
    <ul class="exl spinblk">${blocks.map(b=>`<li><span><b>${esc(b.n)}</b><br><span class="note">${blkLine(b)} RPM</span></span><span class="num">${mmss(b.d)}</span></li>`).join('')}</ul>
    <p class="note">Weiß umrandet = stehend. Stehen immer mit etwas mehr Widerstand: Rumpf fest, kein Hohlkreuz. Widerstand ist eine grobe Skala 1–10, stell ihn so, dass die Trittfrequenz passt und der Puls in die Zone kommt. Puls liest du auf der Uhr ab.</p>
    <div class="card"><b>⌚ Forerunner: „Indoor-Rad“ starten</b><span class="note">Die Uhr zeichnet Puls und Zeit auf und schickt die Fahrt zu Strava. Die App gibt nur den Takt vor und lädt nichts hoch, so gibt's keine doppelte Aktivität.</span></div>
  </main>
  <footer class="dock pad" style="grid-template-columns:1fr 1fr">${pl?`<a class="btn spinpl" href="${esc(pl)}" target="_blank" rel="noopener">🎵 Playlist</a>`:'<span></span>'}<button class="done-btn" data-a="spin-start" data-id="${pr.id}">▶ Los</button></footer>`;
}
function vSpin(){
  const r=S.spin, pr=SP.prog(r.prog); if(!pr){ S.spin=null; save(); return vHome(); }
  const i=spinIdx(); r.seg=i;
  const head=`<header class="bar pad"><div class="grow"><b>${esc(pr.name)}</b><span class="clock num" id="spEl">0:00</span></div>
    <button class="btn sm ${confirmKey==='spinend'?'danger':''}" data-a="spin-end">${confirmKey==='spinend'?'Wirklich beenden?':'Beenden'}</button></header>`;
  if(i>=pr.segs.length) return head+`<main class="scroll pad spin-done"><h2>Geschafft 🚴</h2><p>${pr.total/60} min Spinning im Kasten.</p>
    <p class="note">Stopp jetzt die Aufzeichnung auf der Forerunner und speichere sie, dann landet die Fahrt mit Puls in Strava.</p></main>
    <footer class="dock pad" style="grid-template-columns:1fr"><button class="done-btn good" data-a="spin-end">Fertig</button></footer>`;
  const s=pr.segs[i], nx=pr.segs[i+1], z=spinZones(), st=s.pos==='stand';
  return head+`<div class="pad spintop">${spinProfile(pr,spinSec())}<span class="note">${esc(s.blk)}${s.rep?' · '+s.rep:''} · Phase ${i+1}/${pr.segs.length}</span></div>
  <main class="scroll pad spinmain${r.paused?' paused':''}">
    <div class="spos ${st?'stand':''}">${st?'⬆ STEHEN':'SITZEN'}<small>${esc(s.name)}</small></div>
    <div class="srpm num">${s.rpm[0]}–${s.rpm[1]}<span>RPM</span></div>
    <div class="sinfo"><span class="zone" style="background:${ZC[s.z[1]]}">${SP.zoneLbl(s.z)} · ${SP.bpm(z,s.z)}</span><span class="res">Widerstand <b class="num">${s.res}</b>/10</span></div>
    <div class="sleft num" id="spLeft">0:00</div>
    ${s.cue?`<p class="cue">${esc(s.cue)}</p>`:''}
    ${nx?`<div class="snext">Danach: <b>${nx.pos==='stand'?'⬆ Stehen':'Sitzen'} · ${esc(nx.name)}</b> · ${nx.rpm[0]}–${nx.rpm[1]} · ${SP.zoneLbl(nx.z)} · ${mmss(nx.d)}</div>`:'<div class="snext">Danach: geschafft</div>'}
  </main>
  <footer class="dock pad"><button class="btn icon" data-a="spin-jump" data-v="-1" aria-label="Vorherige Phase">‹</button>
    <button class="done-btn ${r.paused?'':'stop'}" data-a="spin-pause">${r.paused?'▶ Weiter':'❚❚ Pause'}</button>
    <button class="btn icon" data-a="spin-jump" data-v="1" aria-label="Nächste Phase">›</button></footer>`;
}
function spinTick(){
  const r=S.spin, pr=SP.prog(r.prog); if(!pr) return;
  const sec=spinSec(), i=SP.segAt(pr,sec);
  if(i!==r.seg){ const was=r.seg; r.seg=i; r.cd=null; save(); render();
    if(was>=0&&!r.paused){ const s=pr.segs[i]; beep(i>=pr.segs.length?'long':s&&s.pos==='stand'?'long':'go'); } return; }
  const el=document.getElementById('spEl'); if(el) el.textContent=mmss(sec)+' / '+mmss(pr.total);
  if(i>=pr.segs.length) return;
  const s=pr.segs[i], left=s.t0+s.d-sec;
  const l=document.getElementById('spLeft'); if(l) l.textContent=mmss(Math.ceil(left));
  const m=document.querySelector('.spintop .spinprof rect:last-child'); if(m) m.setAttribute('x',(sec/pr.total*1000).toFixed(1));
  // Vorwarnung: 3 kurze Ticks vor dem Wechsel
  if(!r.paused&&left<=3&&left>0){ const c=Math.ceil(left); if(r.cd!==c){ r.cd=c; beep('tick'); } }
}
function endSpin(){
  const r=S.spin, sec=Math.round(spinSec());
  if(sec>=60){ S.rides=S.rides||[]; S.rides.push({id:uid('r'),prog:r.prog,start:r.start,end:Date.now(),secs:sec}); }
  S.spin=null; view='home'; sheet=null; unlockScreen(); save(); render(); if(sec>=60) toast('Spinning gespeichert');
}
function vSpinSettings(){
  const z=spinZones();
  return `<section class="sect"><h3>Spinning</h3>
    <p class="note">Obergrenze je Herzfrequenzzone in bpm (Start: deine Strava-Zonen). Z5 ist alles darüber.</p>
    <div class="grid4">${z.map((v,k)=>`<label class="field"><span>Z${k+1} bis</span><input class="inp num" inputmode="numeric" data-f="hrz.${k}" value="${v}"></label>`).join('')}</div>
    ${SP.PROGS.map(p=>`<label class="field"><span>Playlist ${p.total/60} min</span><input class="inp" inputmode="url" autocapitalize="off" spellcheck="false" data-f="spl.${p.id}" value="${esc((S.settings.spinPl||{})[p.id]||'')}" placeholder="Standard: meine Spotify-Playlist"></label>`).join('')}
    <p class="note">Leer = die vorgeschlagene Playlist. Eigene Playlist: in Spotify „Teilen → Link kopieren“ und hier einfügen.</p></section>`;
}

function vWorkout(){
  const a=A(), it=curItem();
  const head=`<header class="bar pad">
      <button class="btn icon" data-a="sheet" data-v="exlist" aria-label="Übungsliste">☰</button>
      <div class="grow"><b>${esc(a.name)}</b><span class="clock num" id="elapsed">0:00</span></div>
      <button class="btn sm" data-a="sheet" data-v="finish">Beenden</button></header>`;
  if(!it) return head+`<main class="scroll pad"><h2>Los geht's</h2><p class="note">Füg eine Übung hinzu.</p><button class="btn primary block" data-a="sheet" data-v="swap" data-arg="add">Übung hinzufügen</button></main>`;
  if(it.block) return head+vStretch(it);
  const e=EX(it.ex), d=draft(it), n=Math.max(it.sets,it.done.length+1), idx=it.done.length;
  const l=lastSets(it.ex,a.start);
  let big, mainBtn;
  if(e.type==='time'){
    if(a.clock){
      big=`<div class="clockbig" id="clock">0:00</div><p class="note" style="text-align:center">Ziel ${mmss(d.s)}</p>`;
      mainBtn=`<button class="done-btn stop" data-a="clock-stop">■ Stopp</button>`;
    } else {
      big=`<div class="bigrow"><button data-step="s" data-dir="-1" aria-label="weniger Sekunden">−</button>
        <div class="bigval"><input id="v-s" class="num" value="${mmss(d.s)}" readonly aria-label="Zielzeit"><span class="u">Zielzeit</span></div>
        <button data-step="s" data-dir="1" aria-label="mehr Sekunden">+</button></div>
        <div class="minor"><button class="btn sm" data-a="log-target">✓ ${mmss(d.s)} ohne Uhr eintragen</button></div>`;
      mainBtn=`<button class="done-btn" data-a="clock-start">▶ Start</button>`;
    }
  } else {
    const capped=e.cap>0&&d.w>=e.cap;
    const reps=`<div class="bigrow"><button data-step="r" data-dir="-1" aria-label="Wiederholungen minus">−</button>
        <div class="bigval"><input id="v-r" class="num" inputmode="numeric" value="${d.r}" aria-label="Wiederholungen"><span class="u">Wdh.${it.reps?' · Ziel '+it.reps:''}</span></div>
        <button data-step="r" data-dir="1" aria-label="Wiederholungen plus">+</button></div>`;
    if(e.type==='band') big=`<div class="big">
      <div class="bigrow"><button data-step="b" data-dir="-1" aria-label="leichteres Band">−</button>
        <div class="bigval band"><input id="v-b" value="${esc(GEN.bandName(d.b))}" readonly aria-label="Bandstärke"><span class="u">Band · Stufe ${d.b} von ${GEN.BANDS.length}</span></div>
        <button data-step="b" data-dir="1" aria-label="stärkeres Band">+</button></div>${reps}</div>`;
    // Heimübungen mit Körpergewicht: nur Wdh., kein Zusatzgewicht
    else if(e.type==='bodyweight'&&e.home) big=`<div class="big">${reps}</div>`;
    else big=`<div class="big">
      <div class="bigrow"><button data-step="w" data-dir="-1" aria-label="Gewicht minus">−</button>
        <div class="bigval${capped?' capped':''}"><input id="v-w" class="num" inputmode="decimal" value="${fw(d.w)}" aria-label="Gewicht"><span class="u">${e.type==='bodyweight'?'kg Zusatz':'kg'}${capped?' · Obergrenze':''}</span></div>
        <button data-step="w" data-dir="1" aria-label="Gewicht plus">+</button></div>
      <div class="bigrow"><button data-step="r" data-dir="-1" aria-label="Wiederholungen minus">−</button>
        <div class="bigval"><input id="v-r" class="num" inputmode="numeric" value="${d.r}" aria-label="Wiederholungen"><span class="u">Wdh.${it.reps?' · Ziel '+it.reps:''}</span></div>
        <button data-step="r" data-dir="1" aria-label="Wiederholungen plus">+</button></div></div>`;
    mainBtn=`<button class="done-btn" data-a="log">✓ Satz erledigt</button>`;
  }
  const dots=[];
  for(let i=0;i<n;i++){
    const s=it.done[i];
    const sl=it.sides?(sideOf(i)==='links'?'L':'R'):'';
    dots.push(s?`<span class="sd done"><i>✓${sl}</i>${esc(setStr(it.ex,s))}</span>`:`<span class="sd${i===idx?' next':''}"><i>${sl||i+1}</i>${i===idx?'jetzt':''}</span>`);
  }
  return head+`
  <main class="scroll pad">
    <section class="ex-h"><h2>${esc(e.name)}</h2>
      <span class="sub">${it.sides&&idx<n?`<b class="side">${sideOf(idx)}</b> · `:''}Satz <b class="num">${Math.min(idx+1,n)}</b> von <b class="num">${n}</b> · Vorgabe <b class="num">${esc(targetStr(it,a.start))}</b>${itemDone(it)&&!it.skipped?' · <span style="color:var(--good)">fertig</span>':''}${it.skipped?' · übersprungen':''}</span>
      ${partnerOf(a.cur)>=0?`<span class="ssline">⇄ Supersatz ${it.ss} · ${isSsA(a.cur)?'A':'B'} · im Wechsel mit ${esc(EX(a.ex[partnerOf(a.cur)].ex).name)}</span>`:''}
      ${e.note?`<p class="ex-note">${esc(e.note)}</p>`:''}
      ${!itemDone(it)?`<button class="busy-btn" data-a="sheet" data-v="busy">Besetzt? Später oder ersetzen</button>`:''}
      ${(it.isNew||e.stretch||e.home)&&GEN.CAT[it.ex]&&GEN.CAT[it.ex].how?`<details class="howbox"><summary>${e.stretch?'Dehnen':e.home&&!it.isNew?'Zuhause':'Neu für dich'} · So geht's</summary><p>${esc(GEN.CAT[it.ex].how)}</p></details>`:''}</section>
    ${big}
    <div class="setdots">${dots.join('')}</div>
    <p class="last">${l?'Letztes Mal ('+esc(dfmt(l.date))+'): <b class="num">'+esc(setsLine(it.ex,l.sets))+'</b>':'Noch keine Vorwerte'}</p>
  </main>
  <footer class="dock pad">
    ${upNext(it,idx,n)}
    <button class="btn icon" data-a="prev" aria-label="Vorherige Übung" ${a.cur===0?'disabled':''}>‹</button>
    ${mainBtn}
    <button class="btn icon" data-a="next" aria-label="Nächste Übung" ${a.cur>=a.ex.length-1?'disabled':''}>›</button>
  </footer>`;
}

// Abschlussblock Dehnen: Gesamtuhr läuft oben weiter, sonst keine Uhr, keine Sätze
function vStretch(it){
  const a=A(), fin=it.done.length>0;
  const how=id=>GEN.CAT[id]&&GEN.CAT[id].how;
  return `<main class="scroll pad">
    <section class="ex-h"><h2>Dehnen zum Abschluss</h2>
      <span class="sub">Locker und ohne Uhr, so wie es dir guttut${fin?' · <span style="color:var(--good)">fertig</span>':''}</span></section>
    <p class="note">Vorschlag für heute (Tipp für „So geht's“):</p>
    <ul class="stl">${it.list.map(id=>`<li>${how(id)?`<details><summary><b>${esc(EX(id).name)}</b></summary><p>${esc(how(id))}</p></details>`:`<b>${esc(EX(id).name)}</b>`}</li>`).join('')}</ul>
    <p class="note">Die Trainingszeit oben läuft weiter. Wenn du durch bist: Fertig tippen.</p>
  </main>
  <footer class="dock pad">
    <button class="btn icon" data-a="prev" aria-label="Vorherige Übung" ${a.cur===0?'disabled':''}>‹</button>
    ${fin?`<button class="done-btn" data-a="sheet" data-v="finish">Training beenden</button>`:`<button class="done-btn" data-a="stretch-done">✓ Fertig</button>`}
    <button class="btn icon" data-a="next" aria-label="Nächste Übung" ${a.cur>=a.ex.length-1?'disabled':''}>›</button>
  </footer>`;
}
// Beim letzten Satz schon die nächste Übung zeigen, damit man rechtzeitig zum Gerät kann
function upNext(it,idx,n){
  const a=A(), ss=partnerOf(a.cur)>=0&&!itemDone(a.ex[partnerOf(a.cur)]);
  if(it.skipped||(idx!==n-1&&!ss)) return '';
  if(it.sides&&idx%2===0&&idx<n-1) return '';
  const ni=nextAfter(a.cur,idx+1).i;
  if(ni<0) return `<div class="upnext"><span class="lbl">Danach</span><b>Fertig, nur noch speichern 💪</b></div>`;
  const nt=nextText(ni);
  return `<div class="upnext"><span class="lbl">Danach</span><b>${esc(nt.name)}</b><span class="num">${esc(nt.val)}</span></div>`;
}
function vPlans(){
  const act=gymPlans(), home=homePlans(), arc=S.plans.filter(p=>p.archived);
  const card=p=>`<button class="card" data-a="edit-plan" data-id="${esc(p.id)}"><div class="row"><b>${esc(p.name)}</b><span class="muted">›</span></div><span class="note">${p.items.length} Übungen · ${esc(p.items.map(i=>EX(i.ex).name).join(', '))}</span></button>`;
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="home" aria-label="Zurück">‹</button><div class="grow"><b>Pläne</b></div><button class="btn sm primary" data-a="new-plan">+ Neu</button></header>
  <main class="scroll pad">
    <section class="sect"><h3>Aktiv · im Wechsel</h3><div class="list">${act.map(card).join('')||'<p class="note">Keiner.</p>'}</div>
    ${act.length>2?'<p class="note">Mehr als zwei aktive Pläne gehen auch, die App schlägt immer den vor, der am längsten her ist.</p>':''}</section>
    ${home.length?`<section class="sect"><h3>Zuhause · ohne Studio</h3><div class="list">${home.map(card).join('')}</div><p class="note">Läuft nicht in der Rotation mit, startest du auf dem Startscreen unter „Kein Studio heute?“.</p></section>`:''}
    <section class="sect"><h3>Archiv</h3><div class="list">${arc.map(card).join('')||'<p class="note">Leer. Pläne, die du gerade nicht machst, kannst du hier parken.</p>'}</div></section>
  </main>`;
}
function vPlanEdit(){
  const p=S.plans.find(x=>x.id===editPlan); if(!p){ view='plans'; return vPlans(); }
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="plans" aria-label="Zurück">‹</button><div class="grow"><b>Plan bearbeiten</b></div></header>
  <main class="scroll pad">
    <label class="field"><span>Name</span><input class="inp" data-f="plan.name" value="${esc(p.name)}"></label>
    <section class="sect"><h3>Übungen</h3><div class="list">
    ${p.items.map((i,k)=>{const e=EX(i.ex);return `<div class="item"><button style="text-align:left" data-a="edit-item" data-i="${k}"><b>${esc(e.name)}</b><div class="meta">${esc(targetStr(i))}${i.weight!=null&&e.type!=='time'?' (fest)':''} · Pause ${mmss(e.rest)}${e.cap?' · max '+fw(e.cap)+' kg':''} ›</div></button>
      <div class="ord"><button class="btn" data-a="mv" data-i="${k}" data-d="-1" aria-label="nach oben" ${k===0?'disabled':''}>↑</button><button class="btn" data-a="mv" data-i="${k}" data-d="1" aria-label="nach unten" ${k===p.items.length-1?'disabled':''}>↓</button></div></div>`}).join('')}
    </div><button class="btn block" data-a="sheet" data-v="swap" data-arg="plan">+ Übung hinzufügen</button></section>
    <div class="grid2">
      <button class="btn" data-a="archive">${p.archived?'Aus Archiv holen':'Archivieren'}</button>
      <button class="btn ${confirmKey==='delplan'?'danger':'ghost'}" data-a="del-plan">${confirmKey==='delplan'?'Wirklich löschen?':'Plan löschen'}</button>
    </div>
  </main>`;
}
function vItemEdit(){
  const p=S.plans.find(x=>x.id===editPlan), i=p&&p.items[editItem]; if(!i){ view='plan'; return vPlanEdit(); }
  const e=EX(i.ex);
  const seg=(f,cur,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${String(cur)===String(v)?'on':''}" data-a="seg" data-f="${f}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="plan" aria-label="Zurück">‹</button><div class="grow"><b>${esc(e.name)}</b><span class="note">${esc(p.name)}</span></div></header>
  <main class="scroll pad">
    <label class="field"><span>Name der Übung</span><input class="inp" data-f="ex.name" value="${esc(e.name)}"></label>
    <div class="field"><span>Typ</span>${seg('ex.type',e.type,[['weight','Gewicht'],['bodyweight','Eigengew.'],['band','Band'],['time','Zeit']])}</div>
    <div class="grid2">
      <label class="field"><span>Sätze</span><input class="inp num" inputmode="numeric" data-f="item.sets" value="${i.sets}"></label>
      ${e.type==='time'?`<label class="field"><span>Sekunden</span><input class="inp num" inputmode="numeric" data-f="item.secs" value="${i.secs}"></label>`
        :`<label class="field"><span>Ziel-Wdh.</span><input class="inp num" inputmode="numeric" data-f="item.reps" value="${i.reps}"></label>`}
    </div>
    ${e.type!=='time'&&e.type!=='band'&&!e.home?`<label class="field"><span>Zielgewicht kg${e.type==='bodyweight'?' (Zusatz)':''}</span><input class="inp num" inputmode="decimal" data-f="item.weight" value="${i.weight!=null?fw(i.weight):''}" placeholder="vom letzten Training: ${fw(targetW({...i,weight:null}))}"></label>
    <p class="note">Leer lassen = Gewicht aus deinem letzten Training. Ein fester Wert gilt bis zum nächsten Training dieser Übung.</p>`:''}
    <div class="field"><span>Einarmig / einbeinig</span>${seg('ex.side',isSide(i.ex)?1:0,[[0,'Nein'],[1,'Ja, Sätze je Seite']])}</div>
    <div class="field"><span>Pause nach jedem Satz</span>${seg('ex.rest',e.rest,[[30,'0:30'],[45,'0:45'],[60,'1:00'],[90,'1:30'],[120,'2:00']])}</div>
    ${e.type==='band'?`<p class="note">Band: Stärke stellst du im Training mit − / + ein (${GEN.BANDS.join(', ')}), vorgeschlagen wird die vom letzten Mal.</p>`:''}
    ${e.type!=='time'&&e.type!=='band'&&!e.home?`<div class="field"><span>Gewichtsschritt</span>${seg('ex.step',e.step,[[1,'1 kg'],[2.5,'2,5 kg'],[5,'5 kg']])}</div>
    <label class="field"><span>Obergrenze kg (leer = keine)</span><input class="inp num" inputmode="decimal" data-f="ex.cap" value="${e.cap?fw(e.cap):''}" placeholder="z. B. 50"></label>`:''}
    <label class="field"><span>Hinweis im Training</span><input class="inp" data-f="ex.note" value="${esc(e.note||'')}" placeholder="optional"></label>
    <label class="field"><span>Strava-Übung (exercise_type)</span><input class="inp" data-f="ex.strava" list="stypes" autocapitalize="characters" autocomplete="off" value="${esc(e.strava||'')}" placeholder="z. B. LAT_PULLDOWN"></label>
    <datalist id="stypes">${SV.TYPES.map(t=>`<option value="${t}">`).join('')}</datalist>
    <p class="note">Leer = Übung landet in Strava nur als Text in der Beschreibung.</p>
    <p class="note">Name, Typ, Pause, Schritt und Obergrenze gelten für die Übung in allen Plänen. Sätze und Ziel nur für diesen Plan.</p>
    <button class="btn ${confirmKey==='delitem'?'danger':'ghost'} block" data-a="del-item">${confirmKey==='delitem'?'Wirklich aus dem Plan nehmen?':'Aus diesem Plan entfernen'}</button>
  </main>`;
}
function vUpload(w){
  if(w.stravaId) return `<a class="btn good block" href="https://www.strava.com/activities/${esc(w.stravaId)}" target="_blank" rel="noopener" style="text-decoration:none">✓ In Strava ansehen</a>${w.stravaMissing&&w.stravaMissing.length?`<p class="note">Nur in der Beschreibung (ohne Strava-Übung): ${esc(w.stravaMissing.join(', '))}</p>`:''}`;
  if(up&&up.id===w.id&&!up.err) return `<button class="btn block" disabled>${esc(up.msg)}</button>`;
  const err=up&&up.id===w.id&&up.err?`<p class="note" style="color:var(--bad)">${esc(up.err)}</p>`:'';
  if(!SV.connected()) return err+`<button class="btn ghost block" data-a="go-strava">Strava verbinden, dann hochladen</button>`;
  const b=SV.build(w,EX);
  return err+`<button class="btn primary block" data-a="upload" data-id="${esc(w.id)}">⇪ Nach Strava hochladen</button>${b.missing.length?`<p class="note">Ohne Strava-Übung, landen nur in der Beschreibung: ${esc(b.missing.join(', '))}</p>`:''}`;
}
async function doUpload(id){
  const w=S.history.find(h=>h.id===id); if(!w||(up&&up.id===id&&!up.err)) return;
  up={id,msg:'Verbinde mit Strava …'}; render();
  try{
    const r=await SV.upload(w,EX,m=>{ up.msg=m; render(); });
    if(r.pending){ up={id,err:'Strava braucht länger als sonst. Schau gleich in Strava nach, bevor du nochmal hochlädst.'}; }
    else{ w.stravaId=r.activityId; w.stravaMissing=r.missing; w.sync='ok'; up=null; save(); toast(r.duplicate?'War schon in Strava':'In Strava ✓'); }
  }catch(e){ up={id,err:e.message||'Upload fehlgeschlagen'}; }
  render();
}
async function doExchange(code,scope){
  try{ await SV.exchange(code,scope); toast('Strava verbunden ✓'); }
  catch(e){ toast(e.message||'Verbinden fehlgeschlagen'); }
  view='settings'; sheet=null; render();
}
function vSettings(){
  const dl=S.exercises.dl;
  return `<header class="bar pad"><button class="btn icon" data-a="go" data-v="home" aria-label="Zurück">‹</button><div class="grow"><b>Einstellungen</b></div></header>
  <main class="scroll pad">
    <section class="sect"><h3>Pausenton</h3>
      <div class="toggle"><span>Ton am Pausenende</span><div class="seg" style="width:160px"><button class="${S.settings.sound?'on':''}" data-a="set" data-f="sound" data-v="1">An</button><button class="${!S.settings.sound?'on':''}" data-a="set" data-f="sound" data-v="0">Aus</button></div></div>
      <div class="toggle"><span>Auch im Stumm-Modus<br><span class="note">kann Musik kurz unterbrechen</span></span><div class="seg" style="width:160px"><button class="${S.settings.ignoreMute?'on':''}" data-a="set" data-f="ignoreMute" data-v="1">An</button><button class="${!S.settings.ignoreMute?'on':''}" data-a="set" data-f="ignoreMute" data-v="0">Aus</button></div></div>
      <div class="field"><span>Lautstärke</span><div class="seg">${[[0.3,'leise'],[0.6,'mittel'],[0.8,'laut'],[1,'max']].map(([v,l])=>`<button class="${S.settings.volume==v?'on':''}" data-a="set" data-f="volume" data-v="${v}">${l}</button>`).join('')}</div></div>
      <button class="btn block" data-a="test-sound">🔊 Pausenende testen (4 Beeps + Start)</button>
    </section>
    ${dl?`<section class="sect"><h3>Kreuzheben · LWS</h3>
      <label class="field"><span>Obergrenze kg</span><input class="inp num" inputmode="decimal" data-f="dlcap" value="${dl.cap?fw(dl.cap):''}"></label>
      <p class="note">Die App schlägt nie mehr vor und lässt beim Kreuzheben nicht höher stellen.</p></section>`:''}
    <section class="sect"><h3>Workout-Generator</h3>
      <div class="toggle"><span>Startscreen schlägt vor</span><div class="seg" style="width:200px"><button class="${!S.settings.genOff?'on':''}" data-a="set" data-f="genOff" data-v="0">Generator</button><button class="${S.settings.genOff?'on':''}" data-a="set" data-f="genOff" data-v="1">Pläne</button></div></div>
      <div class="toggle"><span>Supersätze<br><span class="note">2 Übungen abwechselnd, spart ~5–10 min</span></span><div class="seg" style="width:160px"><button class="${!S.settings.ssOff?'on':''}" data-a="set" data-f="ssOff" data-v="0">An</button><button class="${S.settings.ssOff?'on':''}" data-a="set" data-f="ssOff" data-v="1">Aus</button></div></div>
      <div class="field"><span>Geräte ausschließen</span><div class="chips">${Object.entries(GEN.EQUIP).map(([k,l])=>{const off=(S.settings.noEquip||[]).includes(k);return `<button class="chip${off?' off':''}" data-a="equip" data-v="${k}" aria-pressed="${off}">${off?'✕ ':''}${esc(l)}</button>`}).join('')}</div></div>
      <p class="note">Durchgestrichen = schlägt der Generator nicht vor. Übungen mit hoher Last auf dem unteren Rücken kommen nie, Kreuzheben nur mit deiner Obergrenze.</p></section>
    ${vSpinSettings()}
    ${vStravaSettings()}
    <section class="sect"><h3>Sicherung</h3>
      <p class="note">Safari kann Daten löschen, wenn die App lange nicht benutzt wird. Ab und zu sichern schadet nicht.</p>
      <div class="grid2"><button class="btn" data-a="export">Sichern (Datei)</button><label class="btn" style="cursor:pointer">Wiederherstellen<input type="file" accept="application/json,.json" id="importFile" hidden></label></div>
    </section>
    <section class="sect"><h3>Zurücksetzen</h3>
      <button class="btn ${confirmKey==='reset'?'danger':'ghost'} block" data-a="reset">${confirmKey==='reset'?'Wirklich? Alles weg, Startdaten zurück':'Alles auf Startdaten zurücksetzen'}</button></section>
    <p class="note">GymTracker ${VERSION}. Puls kommt in einer späteren Ausbaustufe.</p>
  </main>`;
}

function vStravaSettings(){
  const c=SV.cfg();
  const status=SV.connected()?`<div class="card"><b>✓ Verbunden${c.athlete&&c.athlete.name?' als '+esc(c.athlete.name):''}</b><span class="note">Nach jedem Training kannst du es mit einem Tipp hochladen.</span></div>`
    :`<p class="note">Einmalig: Client-ID und Client-Secret aus <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener" style="color:var(--accent)">strava.com/settings/api</a> hier eintragen. Sie bleiben nur auf diesem iPhone.</p>`;
  return `<section class="sect" id="strava"><h3>Strava</h3>${status}
    <form id="stravaForm" class="list">
      <label class="field"><span>Client-ID</span><input class="inp num" id="sid" inputmode="numeric" autocomplete="off" value="${esc(c.clientId||'')}"></label>
      <label class="field"><span>Client-Secret</span><input class="inp" id="ssec" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${c.clientSecret?'gespeichert ✓ (leer lassen = behalten)':'aus Strava kopieren'}"></label>
      <button class="btn block" type="submit">Speichern</button>
    </form>
    <button class="btn primary block" data-a="strava-connect" ${SV.hasCreds()?'':'disabled'}>${SV.connected()?'Neu verbinden':'Mit Strava verbinden'}</button>
    <details><summary class="note" style="min-height:44px;display:flex;align-items:center">Code von Hand einfügen</summary>
      <form id="codeForm" class="grid2" style="grid-template-columns:1fr auto"><input class="inp" id="scode" autocomplete="off" autocapitalize="off" placeholder="Code aus dem Strava-Fenster"><button class="btn" type="submit">OK</button></form></details>
    ${SV.connected()||SV.hasCreds()?`<button class="btn ghost block" data-a="strava-forget">${confirmKey==='sforget'?'Wirklich? Zugangsdaten löschen':'Strava trennen und Zugangsdaten löschen'}</button>`:''}
    <p class="note">In der Strava-API-App muss als „Authorization Callback Domain“ <b>${esc(location.hostname)}</b> stehen.</p>
  </section>`;
}
function vSheet(){
  const a=A();
  const wrap=(title,body,label)=>`<div class="backdrop" data-a="close-bg"><div class="sheet pad" role="dialog" aria-label="${esc(label||title)}"><div class="sheet-h"><h2>${esc(title)}</h2><button class="btn icon" data-a="close" aria-label="Schließen">✕</button></div>${body}</div></div>`;
  if(sheet==='code'){
    return wrap('Fast geschafft',`<p>Strava hat dich zurückgeschickt, aber in diesem Fenster kennt die App deine Zugangsdaten nicht (der Home-Bildschirm hat seinen eigenen Speicher).</p>
      <ol class="note" style="padding-left:20px;margin:0;display:flex;flex-direction:column;gap:6px"><li>Code kopieren</li><li>GymTracker vom Home-Bildschirm öffnen</li><li>⚙︎ → Strava → „Code von Hand einfügen“</li></ol>
      <input class="inp num" id="codeOut" readonly value="${esc(sheetArg)}" style="font-size:15px">
      <button class="btn primary block" data-a="copy-code">Code kopieren</button>`);
  }
  if(sheet==='exlist'&&a){
    const it=curItem();
    return wrap('Übungen',`<div class="list">${a.ex.map((x,i)=>{const e=EX(x.ex);return `<button class="pick${i===a.cur?' on':''}${itemDone(x)&&!x.skipped?' okd':''}" data-a="goto" data-i="${i}"><span><b>${x.ss&&a.ex.some((y,k)=>k!==i&&y.ss===x.ss)?'<span class="ssb">⇄'+x.ss+'</span> ':''}${esc(e.name)}</b><br><span class="note num">${esc(targetStr(x,a.start))}</span></span><span class="r num">${x.skipped?'übersprungen':x.block?(x.done.length?'✓':'offen'):x.done.length+'/'+x.sets+(itemDone(x)?' ✓':'')}</span></button>`}).join('')}</div>
      ${it&&!it.block?`<h3 class="lbl">Aktuelle Übung: ${esc(EX(it.ex).name)}</h3>
      <div class="grid2"><button class="btn sm" data-a="add-set">+ Satz</button><button class="btn sm" data-a="later" ${otherOpen()?'':'disabled'}>Später</button><button class="btn sm" data-a="sheet" data-v="replace">Ersetzen</button><button class="btn sm" data-a="skip">Überspringen</button></div>
      ${partnerOf(a.cur)>=0?`<button class="btn block" data-a="ss-split">⇄ Supersatz trennen</button>`:''}`:''}
      <button class="btn block" data-a="sheet" data-v="swap" data-arg="add">+ Übung hinzufügen</button>`);
  }
  if(sheet==='busy'&&a&&curItem()){
    const it=curItem(), pa=partnerOf(a.cur), lat=otherOpen();
    return wrap('Besetzt?',`<p class="note"><b style="color:var(--fg)">${esc(EX(it.ex).name)}</b>${pa>=0?` ist im Supersatz mit ${esc(EX(a.ex[pa].ex).name)}.`:''}</p>
      <button class="busy-opt" data-a="later" ${lat?'':'disabled'}><b>⏭ Später machen</b><span>${lat?'Rutscht ans Ende'+(it.ex!=='cardio'&&!GEN.isFloor(it.ex)?' der Geräteübungen':'')+(pa>=0?', Supersatz wird getrennt':''):'Ist schon die letzte offene Übung'}</span></button>
      <button class="busy-opt" data-a="sheet" data-v="replace"><b>↺ Ersetzen</b><span>Passende Alternative wählen</span></button>
      <button class="busy-opt" data-a="skip"><b>✕ Überspringen</b><span>Heute ganz weglassen</span></button>`);
  }
  if(sheet==='replace'&&a&&curItem()){
    const it=curItem(), alts=altsFor(it.ex).slice(0,4);
    return wrap('Ersetzen',`<p class="note">Statt <b style="color:var(--fg)">${esc(EX(it.ex).name)}</b>, gleiches Bewegungsmuster:</p>
      <div class="list">${alts.map(x=>{ const l=lastSets(x.e.id,a.start); return `<button class="pick" data-a="rep-pick" data-id="${esc(x.e.id)}"><span><b>${esc(x.e.name)}</b><br><span class="note num">${l?'Zuletzt '+esc(setsLine(x.e.id,l.sets)):x.isNew&&x.e.how?esc(x.e.how):'Noch keine Vorwerte'}</span></span><span class="r">${x.isNew?'<span class="badge new">neu</span>':''}</span></button>`; }).join('')||'<p class="note">Keine passende Alternative im Katalog.</p>'}</div>
      <button class="btn block" data-a="sheet" data-v="swap" data-arg="swap">Alle Übungen</button>`);
  }
  if(sheet==='genswap'&&S.gen&&S.gen.items[genSwap]){
    const g=S.gen, cur=g.items[genSwap], ce=EX(cur.ex);
    const used=g.items.map(i=>i.ex);
    const list=GEN.candidates(S,GEN.slotPats(g.focus,cur.slot),used).sort((x,y)=>(x.isNew-y.isNew)||x.e.name.localeCompare(y.e.name,'de'));
    return wrap('Tauschen',`<p class="note">Statt <b style="color:var(--fg)">${esc(ce.name)}</b>, passend zum gleichen Slot:</p>
      <div class="list">${list.map(x=>`<button class="pick" data-a="gen-pick" data-id="${esc(x.e.id)}"><span><b>${esc(x.e.name)}</b>${x.isNew&&x.e.how?`<br><span class="note">${esc(x.e.how)}</span>`:''}</span><span class="r">${x.isNew?'<span class="badge new">neu</span>':''}</span></button>`).join('')||'<p class="note">Keine Alternative mit deinen Geräten.</p>'}</div>
      <button class="btn ghost block" data-a="gen-del">Übung weglassen</button>`);
  }
  if(sheet==='swap'){
    const mode=sheetArg; // swap | add | plan
    const used=new Set(mode==='plan'?(S.plans.find(p=>p.id===editPlan)?.items||[]).map(i=>i.ex):(a?a.ex.map(x=>x.ex):[]));
    const cat=Object.values(GEN.CAT).filter(c=>!S.exercises[c.id]&&c.lws!=='high');
    const lib=Object.values(S.exercises).concat(cat).filter(e=>!used.has(e.id)).sort((x,y)=>x.name.localeCompare(y.name,'de'));
    const title=mode==='swap'?'Übung tauschen':'Übung hinzufügen';
    return wrap(title,`<form id="newExForm" class="grid2" style="grid-template-columns:1fr auto"><input class="inp" id="newExName" placeholder="Neue Übung, z. B. Latzug" autocomplete="off" aria-label="Neue Übung"><button class="btn primary" type="submit">OK</button></form>
      <div class="list">${lib.map(e=>`<button class="pick" data-a="pick-ex" data-id="${esc(e.id)}"><b>${esc(e.name)}</b><span class="r">${e.type==='time'?'Zeit':e.type==='bodyweight'?'Eigengew.':e.type==='band'?'Band':''}</span></button>`).join('')}</div>`);
  }
  if(sheet==='finish'&&a){
    const st=stats({start:a.start,ex:a.ex.filter(x=>!x.block).map(x=>({sets:x.done}))});
    const open=a.ex.reduce((n,x)=>n+(x.skipped||x.block?0:Math.max(0,x.sets-x.done.length)),0);
    return wrap(open?'Training beenden?':'Alles erledigt 💪',`<div class="stats"><div class="stat"><span class="lbl">Dauer</span><span class="num">${st.dur}′</span></div><div class="stat"><span class="lbl">Sätze</span><span class="num">${st.sets}</span></div><div class="stat"><span class="lbl">kg bewegt</span><span class="num">${fw(Math.round(st.vol))}</span></div></div>
      ${open?`<p class="note">${open} geplante Sätze sind noch offen, die werden nicht gespeichert.</p>`:''}
      <button class="btn good block" data-a="finish">Speichern &amp; beenden</button>
      <button class="btn block" data-a="close">Weiter trainieren</button>
      <button class="btn ${confirmKey==='discard'?'danger':'ghost'} block" data-a="discard">${confirmKey==='discard'?'Wirklich verwerfen?':'Training verwerfen'}</button>`);
  }
  if(sheet==='summary'||sheet==='hist'){
    const w=S.history.find(h=>h.id===sheetArg); if(!w) return '';
    const st=stats(w);
    return wrap(sheet==='summary'?'Stark. Gespeichert.':dfmt(w.start)+' · '+(w.name||planName(w.plan)),`<div class="stats"><div class="stat"><span class="lbl">Dauer</span><span class="num">${st.dur}′</span></div><div class="stat"><span class="lbl">Sätze</span><span class="num">${st.sets}</span></div><div class="stat"><span class="lbl">kg bewegt</span><span class="num">${fw(Math.round(st.vol))}</span></div></div>
      <ul class="exl">${w.ex.map(e=>`<li><span>${esc(EX(e.ex).name)}</span><span>${esc(setsLine(e.ex,e.sets))}</span></li>`).join('')}${w.stretch?'<li><span>Dehnen zum Abschluss</span><span>locker ✓</span></li>':''}</ul>
      ${w.source==='strava'?'<p class="note">Aus deiner Strava-Historie übernommen.</p>':vUpload(w)}
      ${sheet==='hist'?`<button class="btn ${confirmKey==='delhist'?'danger':'ghost'} block" data-a="del-hist">${confirmKey==='delhist'?'Wirklich löschen?':'Training löschen'}</button>`:''}
      <button class="btn primary block" data-a="close">Fertig</button>`);
  }
  return '';
}

/* ---------------- ticking: clock, rest overlay ---------------- */
function tick(){
  if(S.spin){ restEl.hidden=true; spinTick(); return; }
  const a=A();
  if(!a){ restEl.hidden=true; return; }
  const now=Date.now();
  const el=document.getElementById('elapsed'); if(el) el.textContent=mmss((now-a.start)/1000);
  if(a.clock){
    const c=document.getElementById('clock'); const it=curItem(); const sec=(now-a.clock.start)/1000; const tgt=it?draft(it).s:0;
    if(c){ c.textContent=mmss(Math.floor(sec)); c.classList.toggle('hit',sec>=tgt); }
    if(sec>=tgt&&!a.clock.beeped){ a.clock.beeped=true; beep('short'); }
  }
  if(a.rest){
    const left=(a.rest.end-now)/1000;
    // Countdown: 4 kurze Beeps im Sekundentakt, dann der Startton
    if(left>0&&left<=4){ const sec=Math.ceil(left); if(a.rest.cd!==sec){ a.rest.cd=sec; beep('tick'); } }
    if(left<=0&&!a.rest.beeped){ a.rest.beeped=true; save(); if(left>-10) beep('go'); }
    if(left<-20){ a.rest=null; save(); restEl.hidden=true; return; }
    const nt=nextText(a.cur);
    if(restEl.hidden||restEl.dataset.k!==String(a.rest.end)+(left<=0)){
      restEl.dataset.k=String(a.rest.end)+(left<=0);
      restEl.innerHTML=`<div class="in pad"><span class="lbl" id="restLbl">${left>0?esc(a.rest.lbl||'Pause'):'Pause vorbei'}</span><div class="t" id="restT">0:00</div><div class="bar2"><div id="restBar"></div></div>
        ${nt?`<div class="nx">${left>0?'Als Nächstes':'Los geht’s'} · ${esc(nt.set)}<b>${esc(nt.name)}</b><b class="num">${esc(nt.val)}</b></div>`:''}</div>
        <div class="acts pad"><button class="btn" data-a="rest-add" data-v="-15">−15 s</button><button class="btn" data-a="rest-add" data-v="30">+30 s</button><button class="btn primary" data-a="rest-skip">Weiter</button></div>`;
    }
    restEl.hidden=false; restEl.classList.toggle('over',left<=0);
    const t=document.getElementById('restT'); if(t) t.textContent=left>0?mmss(Math.ceil(left)):'Los!';
    const b=document.getElementById('restBar'); if(b) b.style.width=Math.min(100,100*(1-left*1000/a.rest.total))+'%';
  } else restEl.hidden=true;
}
setInterval(tick,250);

/* ---------------- events ---------------- */
function readInputs(){
  const it=curItem(); if(!it||!it.draft) return;
  const wi=document.getElementById('v-w'), ri=document.getElementById('v-r');
  if(wi){ const w=parseFloat(String(wi.value).replace(',','.')); if(isFinite(w)&&w>=0) it.draft.w=clampCap(it.ex,Math.round(w*100)/100); }
  if(ri){ const r=parseInt(ri.value,10); if(isFinite(r)&&r>=0) it.draft.r=r; }
}
function step(k,dir){
  const it=curItem(); if(!it) return; const e=EX(it.ex); const d=draft(it); readInputs();
  if(k==='w'){ const nw=Math.max(0,Math.round((d.w+dir*(e.step||2.5))*100)/100); const c=clampCap(it.ex,nw); if(c<nw&&dir>0) toast('Obergrenze '+fw(e.cap)+' kg erreicht'); d.w=c; }
  if(k==='b') d.b=Math.min(GEN.BANDS.length,Math.max(1,(d.b||2)+dir));
  if(k==='r') d.r=Math.max(0,d.r+dir);
  if(k==='s') d.s=Math.max(5,d.s+dir*(e.step||5));
  const wi=document.getElementById('v-w'), ri=document.getElementById('v-r'), si=document.getElementById('v-s');
  const bi=document.getElementById('v-b'); if(bi){ bi.value=GEN.bandName(d.b); const u=bi.nextElementSibling; if(u) u.textContent='Band · Stufe '+d.b+' von '+GEN.BANDS.length; }
  if(wi) wi.value=fw(d.w); if(ri) ri.value=d.r; if(si) si.value=mmss(d.s);
}

document.addEventListener('click',ev=>{
  unlockAudio();
  const b=ev.target.closest('[data-a]'); if(!b) return;
  const act=b.dataset.a, a=A();
  if(act==='close-bg'&&ev.target!==b) return;
  if(!['del-plan','del-item','reset','discard','del-hist','strava-forget','spin-end'].includes(act)) confirmKey=null;
  switch(act){
    case 'undo': if(undoFn){ undoFn(); undoFn=null; } toastEl.hidden=true; break;
    case 'go': view=b.dataset.v; render(); break;
    case 'start': startWorkout(S.plans.find(p=>p.id===b.dataset.id)); break;
    case 'start-free': startWorkout(null); break;
    case 'hist': sheet='hist'; sheetArg=b.dataset.id; render(); break;
    case 'sheet': readInputs(); sheet=b.dataset.v; sheetArg=b.dataset.arg||null; render(); break;
    case 'close': case 'close-bg': sheet=null; render(); break;
    case 'prev': readInputs(); a.cur=Math.max(0,a.cur-1); a.clock=null; save(); render(); break;
    case 'next': readInputs(); a.cur=Math.min(a.ex.length-1,a.cur+1); a.clock=null; save(); render(); break;
    case 'goto': readInputs(); a.cur=+b.dataset.i; a.clock=null; sheet=null; save(); render(); break;
    case 'log': readInputs(); logSet(); break;
    case 'log-target': logSet(); break;
    case 'stretch-done': doneStretch(); break;
    case 'clock-start': a.clock={start:Date.now(),beeped:false}; save(); render(); break;
    case 'clock-stop': { const sec=Math.round((Date.now()-a.clock.start)/1000); logSet(Math.max(1,sec)); break; }
    case 'add-set': { const it=curItem(); it.sets+=it.sides?2:1; it.skipped=false; sheet=null; save(); render(); toast(it.sides?'Satz je Seite angehängt':'Satz angehängt'); break; }
    case 'skip': { const it=curItem(), from=a.cur; it.skipped=true; const n=findNext(a.cur); if(n>=0) a.cur=n; sheet=null; save(); render();
      toast('Übersprungen',()=>{ it.skipped=false; a.cur=from; save(); render(); }); if(n<0){ sheet='finish'; render(); } break; }
    case 'pick-ex': pickExercise(b.dataset.id); break;
    case 'later': readInputs(); doLater(); break;
    case 'rep-pick': readInputs(); replaceCurrent(b.dataset.id); break;
    case 'ss-split': { const p=partnerOf(a.cur), it=curItem(), q=a.ex[p], n=it.ss; it.ss=0; q.ss=0; sheet=null; save(); render();
      toast('Supersatz getrennt',()=>{ it.ss=n; q.ss=n; save(); render(); }); break; }
    case 'rest-add': a.rest.end=Math.max(Date.now()+1000,a.rest.end+ +b.dataset.v*1000); a.rest.total=Math.max(a.rest.total,a.rest.end-Date.now()); a.rest.beeped=false; a.rest.cd=null; restEl.dataset.k=''; save(); tick(); break;
    case 'rest-skip': a.rest=null; save(); render(); break;
    case 'finish': finishWorkout(); break;
    case 'discard': if(confirmKey!=='discard'){ confirmKey='discard'; render(); } else { confirmKey=null; S.active=null; sheet=null; unlockScreen(); save(); render(); toast('Training verworfen'); } break;
    case 'del-hist': if(confirmKey!=='delhist'){ confirmKey='delhist'; render(); } else { confirmKey=null; S.history=S.history.filter(h=>h.id!==sheetArg); sheet=null; save(); render(); toast('Training gelöscht'); } break;
    // plans
    case 'new-plan': { const p={id:uid('p'),name:'Neuer Plan',archived:false,items:[]}; S.plans.push(p); editPlan=p.id; view='plan'; save(); render(); break; }
    case 'edit-plan': editPlan=b.dataset.id; view='plan'; render(); break;
    case 'edit-item': editItem=+b.dataset.i; view='item'; render(); break;
    case 'mv': { const p=S.plans.find(x=>x.id===editPlan), i=+b.dataset.i, j=i+ +b.dataset.d; [p.items[i],p.items[j]]=[p.items[j],p.items[i]]; keepScroll=true; save(); render(); break; }
    case 'archive': { const p=S.plans.find(x=>x.id===editPlan); p.archived=!p.archived; save(); render(); toast(p.archived?'Archiviert':'Wieder aktiv'); break; }
    case 'del-plan': if(confirmKey!=='delplan'){ confirmKey='delplan'; render(); } else { confirmKey=null; S.plans=S.plans.filter(x=>x.id!==editPlan); view='plans'; save(); render(); toast('Plan gelöscht'); } break;
    case 'del-item': if(confirmKey!=='delitem'){ confirmKey='delitem'; render(); } else { confirmKey=null; const p=S.plans.find(x=>x.id===editPlan); p.items.splice(editItem,1); view='plan'; save(); render(); } break;
    case 'seg': setField(b.dataset.f,b.dataset.v); keepScroll=true; render(); break;
    // settings
    case 'set': { const f=b.dataset.f, v=b.dataset.v; S.settings[f]=f==='volume'?+v:v==='1'; if(f==='ssOff'&&S.gen) S.gen.items=GEN.finalize(S,S.gen.items); save(); keepScroll=true; render(); break; }
    case 'equip': { const l=S.settings.noEquip=(S.settings.noEquip||[]), k=b.dataset.v, i=l.indexOf(k); if(i>=0) l.splice(i,1); else l.push(k); if(S.gen) regen(); save(); keepScroll=true; render(); break; }
    // generator
    case 'gen-start': startGen(); break;
    case 'gen-focus': regen(b.dataset.v); keepScroll=view==='gen'; render(); break;
    case 'gen-reroll': regen(); keepScroll=true; render(); toast('Neu gewürfelt'); break;
    case 'gen-swap': genSwap=+b.dataset.i; sheet='genswap'; render(); break;
    case 'gen-pick': { const g=S.gen, old=g.items[genSwap]; const e=GEN.info(S,b.dataset.id); const k=GEN.known(S);
      g.items[genSwap]=GEN.makeItem(S,e,!k.has(e.id),old.slot,GEN.minReps(g.focus,old.slot)); g.items=GEN.finalize(S,g.items); sheet=null; save(); keepScroll=true; render();
      if(genNewCount(g)>GEN.MAX_NEW+1) toast('Jetzt '+genNewCount(g)+' neue Übungen drin, ambitioniert!'); break; }
    case 'gen-del': { S.gen.items.splice(genSwap,1); S.gen.items=GEN.finalize(S,S.gen.items); sheet=null; save(); keepScroll=true; render(); toast('Übung raus'); break; }
    case 'spin-pre': view='spinpre'; sheetArg=b.dataset.id; render(); break;
    case 'spin-start': S.spin={prog:b.dataset.id,start:Date.now(),paused:0,seg:-1,cd:null}; view='home'; save(); unlockAudio(); lockScreen(); render(); beep('go'); break;
    case 'spin-pause': { const r=S.spin; if(r.paused){ r.start+=Date.now()-r.paused; r.paused=0; } else r.paused=Date.now(); save(); render(); break; }
    case 'spin-jump': { const r=S.spin, pr=SP.prog(r.prog), i=Math.max(0,Math.min(pr.segs.length-1,spinIdx()+ +b.dataset.v)); r.start=(r.paused||Date.now())-pr.segs[i].t0*1000; r.cd=null; save(); render(); break; }
    case 'spin-end': if(confirmKey!=='spinend'&&spinIdx()<SP.prog(S.spin.prog).segs.length){ confirmKey='spinend'; render(); } else { confirmKey=null; endSpin(); } break;
    case 'test-sound': unlockAudio(); setTimeout(()=>beep('demo'),50); break;
    case 'export': exportData(); break;
    case 'upload': doUpload(b.dataset.id); break;
    case 'go-strava': sheet=null; view='settings'; render(); document.getElementById('strava')?.scrollIntoView(); break;
    case 'strava-connect': location.href=SV.authUrl(); break;
    case 'strava-forget': if(confirmKey!=='sforget'){ confirmKey='sforget'; keepScroll=true; render(); } else { confirmKey=null; SV.forget(); keepScroll=true; render(); toast('Strava getrennt'); } break;
    case 'copy-code': { const i=document.getElementById('codeOut'); try{ navigator.clipboard.writeText(i.value).then(()=>toast('Kopiert'),()=>{ i.select(); toast('Markiert, bitte kopieren'); }); }catch(e){ i.select(); } break; }
    case 'reset': if(confirmKey!=='reset'){ confirmKey='reset'; render(); } else { confirmKey=null; S=window.GT_SEED(); view='home'; save(); render(); toast('Zurückgesetzt'); } break;
  }
});

function pickExercise(id){
  const a=A(); adoptEx(id);
  if(sheetArg==='plan'){
    const p=S.plans.find(x=>x.id===editPlan); const e=EX(id);
    p.items.push({ex:id,sets:e.type==='time'?3:3,reps:e.type==='time'?0:10,secs:e.type==='time'?45:0});
    sheet=null; save(); render(); return;
  }
  if(!a) return;
  if(sheetArg==='swap'){ replaceCurrent(id); return; }
  else {
    const e=EX(id); a.ex.push({ex:id,sets:3,reps:e.type==='time'?0:10,secs:e.type==='time'?45:0,done:[],skipped:false,draft:null}); a.cur=a.ex.length-1;
  }
  a.clock=null; sheet=null; save(); render();
}
document.addEventListener('submit',ev=>{
  if(ev.target.id==='stravaForm'){ ev.preventDefault(); const id=document.getElementById('sid').value.trim(), sec=document.getElementById('ssec').value.trim();
    if(!/^\d+$/.test(id)){ toast('Client-ID ist eine Zahl'); return; } SV.setCreds(id,sec); keepScroll=true; render(); toast(SV.hasCreds()?'Gespeichert. Jetzt verbinden.':'Secret fehlt noch'); return; }
  if(ev.target.id==='codeForm'){ ev.preventDefault(); let c=document.getElementById('scode').value.trim(); const m=c.match(/code=([^&\s]+)/); if(m) c=m[1]; if(c) doExchange(c,null); return; }
  if(ev.target.id!=='newExForm') return; ev.preventDefault();
  const name=document.getElementById('newExName').value.trim(); if(!name) return;
  let e=Object.values(S.exercises).find(x=>x.name.toLowerCase()===name.toLowerCase());
  if(!e){ e={id:uid('x'),name,type:'weight',strava:'',step:2.5,rest:60}; S.exercises[e.id]=e; }
  pickExercise(e.id);
});

function setField(f,v){
  const p=S.plans.find(x=>x.id===editPlan); const it=p&&p.items[editItem];
  const [o,k]=f.split('.');
  if(o==='plan'&&p){ p.name=v.trim()||p.name; }
  else if(f==='item.weight'&&it){ const w=parseFloat(String(v).replace(',','.')); if(String(v).trim()===''||!isFinite(w)) delete it.weight; else it.weight=clampCap(it.ex,Math.max(0,Math.round(w*100)/100)); }
  else if(o==='item'&&it){ const n=parseInt(v,10); if(isFinite(n)&&n>=0) it[k]=k==='sets'?Math.max(1,n):n; }
  else if(o==='ex'&&it){
    const e=EX(it.ex);
    if(k==='name') e.name=v.trim()||e.name;
    else if(k==='type'){ e.type=v; if(v==='time'&&!it.secs) it.secs=45; if(v!=='time'&&!it.reps) it.reps=10; }
    else if(k==='rest'||k==='step') e[k]=+v;
    else if(k==='side') e.side=v==='1';
    else if(k==='cap'){ const c=parseFloat(String(v).replace(',','.')); e.cap=isFinite(c)&&c>0?c:0; }
    else if(k==='strava') e.strava=v.trim().toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'');
    else e[k]=v.trim();
  }
  else if(/^hrz\.[0-3]$/.test(f)){ const n=parseInt(v,10), z=spinZones().slice(); if(isFinite(n)&&n>40&&n<230){ z[+f[4]]=n; S.settings.hrz=z; } }
  else if(/^spl\.s(45|60)$/.test(f)){ const u=String(v).trim(); S.settings.spinPl=S.settings.spinPl||{}; if(!u) delete S.settings.spinPl[f.slice(4)]; else if(/^https:\/\/open\.spotify\.com\//.test(u)) S.settings.spinPl[f.slice(4)]=u; else toast('Bitte einen open.spotify.com-Link'); }
  else if(f==='dlcap'&&S.exercises.dl){ const c=parseFloat(String(v).replace(',','.')); S.exercises.dl.cap=isFinite(c)&&c>0?c:0; toast(S.exercises.dl.cap?'Obergrenze '+fw(S.exercises.dl.cap)+' kg':'Keine Obergrenze'); }
  save();
}
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.dataset&&t.dataset.f){ setField(t.dataset.f,t.value); keepScroll=true; render(); return; }
  if(t.id==='v-w'||t.id==='v-r'){ readInputs(); save(); const it=curItem(); if(it&&t.id==='v-w') t.value=fw(it.draft.w); }
  if(t.id==='importFile'&&t.files[0]) importData(t.files[0]);
});
document.addEventListener('focusin',ev=>{ if(ev.target.id==='v-w'||ev.target.id==='v-r') setTimeout(()=>ev.target.select(),0); });

// steppers: press & hold repeats
let holdT=0, holdI=0;
function stopHold(){ if(holdT||holdI){ clearTimeout(holdT); clearInterval(holdI); holdT=holdI=0; save(); } }
document.addEventListener('pointerdown',ev=>{
  const b=ev.target.closest('[data-step]'); if(!b) return;
  ev.preventDefault(); unlockAudio(); stopHold();
  const k=b.dataset.step, d=+b.dataset.dir; step(k,d);
  holdT=setTimeout(()=>{ holdI=setInterval(()=>step(k,d),120); },450);
});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,stopHold));

/* ---------------- backup ---------------- */
function exportData(){
  const blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});
  const url=URL.createObjectURL(blob), l=document.createElement('a');
  l.href=url; l.download='gymtracker-'+new Date().toISOString().slice(0,10)+'.json'; document.body.appendChild(l); l.click(); l.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function importData(file){
  const r=new FileReader();
  r.onload=()=>{ try{ const d=JSON.parse(r.result); if(!d.exercises||!Array.isArray(d.plans)||!Array.isArray(d.history)) throw 0; S=d; save(); view='home'; render(); toast('Wiederhergestellt'); }catch(e){ toast('Datei passt nicht'); } };
  r.readAsText(file);
}

/* ---------------- boot ---------------- */
if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{})); }
render(); lockScreen();
(function(){ const cb=SV.readCallback(); if(!cb) return;
  if(cb.error){ view='settings'; render(); toast('Strava: Zugriff nicht erlaubt'); return; }
  if(SV.hasCreds()){ const st=SV.cfg().state; if(st&&cb.state&&st!==cb.state){ toast('Strava-Antwort passt nicht, bitte nochmal verbinden'); return; } doExchange(cb.code,cb.scope); }
  else { sheet='code'; sheetArg=cb.code; render(); }
})();
})();
