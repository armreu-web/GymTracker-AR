// Spinning-Einheiten (13.12.): feste Abläufe aus Phasen mit Trittfrequenz, Position, Widerstand und Ziel-HF-Zone.
// Die App misst nichts, Armin liest die HF auf der Forerunner ab. Zonengrenzen stehen in S.settings.hrz (Strava-Zonen).
window.GTSpin=(function(){
'use strict';
const HRZ=[115,143,158,172]; // Obergrenzen Z1..Z4 aus Strava (Basis Max-HF), Z5 = darüber

// p(Dauer s, Name, Position, RPM [von,bis], Zone [von,bis], Widerstand 1–10, Hinweis)
const p=(d,name,pos,rpm,z,res,cue)=>({d,name,pos,rpm,z,res,cue:cue||''});
const rep=(n,list)=>{ const o=[]; for(let i=0;i<n;i++) list.forEach((x,k)=>o.push(Object.assign({},x,{rep:list.length>1?(i+1)+'/'+n:''}))); return o; };
const blk=(name,list)=>list.map(x=>Object.assign({blk:name},x));
const STAND='Rumpf fest, kein Hohlkreuz, Hüfte über den Pedalen';

const P45=[].concat(
  blk('Warm-up',[
    p(240,'Einrollen','sit',[85,95],[1,2],3,'Locker treten, Schultern runter'),
    p(120,'Steigern','sit',[90,100],[2,2],4,'Widerstand leicht hoch'),
    p(60,'Kurz aus dem Sattel','stand',[70,80],[2,2],5,STAND),
    p(60,'Hinsetzen, locker','sit',[90,95],[2,2],3),
    p(180,'Grundlage','sit',[90,95],[2,2],4,'Gleichmäßig, Nasenatmung geht noch')]),
  blk('Tempo',rep(3,[
    p(120,'Tempo','sit',[95,105],[3,3],5,'Zügig, rund treten'),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Berg',rep(2,[
    p(120,'Anstieg sitzend','sit',[70,75],[3,3],7,'Druck aufs Pedal, Oberkörper ruhig'),
    p(60,'Anstieg stehend','stand',[60,70],[3,4],8,STAND),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Intervalle',rep(4,[
    p(60,'Schnell','sit',[100,110],[4,4],6,'Hart, aber kontrolliert'),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Finale',[].concat(rep(3,[
    p(30,'Stehen','stand',[70,80],[3,4],7,STAND),
    p(30,'Sitzen','sit',[80,90],[3,4],6)]),[
    p(30,'Sprint','sit',[110,120],[5,5],6,'Alles raus, 30 Sekunden!'),
    p(30,'Ausrollen','sit',[80,90],[3,3],3)])),
  blk('Cool-down',[
    p(300,'Ausfahren','sit',[80,90],[1,1],2,'Ganz locker, Puls runter, trinken')])
);

const P60=[].concat(
  blk('Warm-up',[
    p(300,'Einrollen','sit',[85,95],[1,2],3,'Locker treten, Schultern runter'),
    p(120,'Steigern','sit',[90,100],[2,2],4,'Widerstand leicht hoch'),
    p(60,'Kurz aus dem Sattel','stand',[70,80],[2,2],5,STAND),
    p(120,'Hinsetzen, locker','sit',[90,95],[2,2],3)]),
  blk('Grundlage',[
    p(300,'Grundlage','sit',[90,95],[2,2],4,'Gleichmäßig, Nasenatmung geht noch')]),
  blk('Tempo',rep(3,[
    p(180,'Tempo','sit',[95,105],[3,3],5,'Zügig, rund treten'),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Berg',rep(3,[
    p(120,'Anstieg sitzend','sit',[70,75],[3,3],7,'Druck aufs Pedal, Oberkörper ruhig'),
    p(60,'Anstieg stehend','stand',[60,70],[3,4],8,STAND),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Intervalle',rep(5,[
    p(60,'Schnell','sit',[100,110],[4,4],6,'Hart, aber kontrolliert'),
    p(60,'Erholen','sit',[85,90],[2,2],3)])),
  blk('Finale',[].concat(rep(3,[
    p(30,'Stehen','stand',[70,80],[3,4],7,STAND),
    p(30,'Sitzen','sit',[80,90],[3,4],6)]),rep(2,[
    p(30,'Sprint','sit',[110,120],[5,5],6,'Alles raus, 30 Sekunden!'),
    p(30,'Ausrollen','sit',[80,90],[3,3],3)]))),
  blk('Cool-down',[
    p(360,'Ausfahren','sit',[80,90],[1,1],2,'Ganz locker, Puls runter, trinken')])
);

const PROGS=[
  {id:'s45',name:'Spinning 45',sub:'Tempo, Berg, Sprint',segs:P45},
  {id:'s60',name:'Spinning 60',sub:'Mehr Grundlage, mehr Intervalle',segs:P60}
];
PROGS.forEach(pr=>{ let t=0; pr.segs.forEach(s=>{ s.t0=t; t+=s.d; }); pr.total=t; });

const prog=id=>PROGS.find(x=>x.id===id)||null;
// Index der Phase zur Sekunde sec (über dem Ende: segs.length)
function segAt(pr,sec){ for(let i=0;i<pr.segs.length;i++){ if(sec<pr.segs[i].t0+pr.segs[i].d) return i; } return pr.segs.length; }
const zoneLbl=z=>z[0]===z[1]?'Z'+z[0]:'Z'+z[0]+'–'+z[1];
function bpm(hrz,z){ const h=hrz&&hrz.length===4?hrz:HRZ; const lo=z[0]<=1?0:h[z[0]-2]+1, hi=z[1]>=5?null:h[z[1]-1];
  return lo===0?'bis '+hi:hi==null?'ab '+lo:lo+'–'+hi; }
function standSecs(pr){ return pr.segs.filter(s=>s.pos==='stand').reduce((a,s)=>a+s.d,0); }
return {HRZ,PROGS,prog,segAt,zoneLbl,bpm,standSecs};
})();
