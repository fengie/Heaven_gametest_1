'use strict';
const exhibits = ['Fruit Cart', 'Steam Tower', 'Spice Bins'];
const hours=[12,17.55,0,6.42];
const names=['Noon','Dusk','Night','Dawn'];
const nextHour=hour=>hours[(hours.indexOf(hour)+1)%hours.length];
function start() {
  return {view:'gate', facade:0, item:0, angle:0, hour:12, zoom:1, browsing:false, orbit:0};
}
function step(s, action, value) {
  switch(action) {
    case 'court': s.view='court'; s.browsing=false; break;
    case 'gate': case 'back': s.view='gate'; s.browsing=false; break;
    case 'lake': s.view='lake'; s.browsing=false; break;
    case 'open': case 'browse': s.view='exhibit'; s.browsing=true; break;
    case 'visit': if(s.browsing) s.browsing=false; break;
    case 'next': if(s.view==='exhibit'&&!s.browsing) s.item=(s.item+1)%exhibits.length; break;
    case 'change': if(s.view==='gate') s.facade=1-s.facade; break;
    case 'select': if(s.browsing && Number.isInteger(value) && exhibits[value]) s.item=value; break;
    case 'light': s.hour=nextHour(s.hour); break;
    case 'closer': case 'farther':
      s.zoom=Math.max(.7, Math.min(1.5,s.zoom+(action==='closer'?.1:-.1))); return;
    case 'turn': case 'drag': {
      const key=s.view==='exhibit'?'angle':'orbit';
      s[key]=((s[key]+(action==='turn'?45:value))%360+360)%360;
      return;
    }
    default: return;
  }
  if(['gate','back','lake','open','browse','visit'].includes(action)) {
    s.orbit=0;
    s.zoom=1;
  }
}
// Times are elapsed seconds in this session. Only settled balances survive a new trip.
function court(saved={points:0,herbs:0,practice:0,completed:0}) {
  const limit=1e9;
  let {points,herbs,practice,completed}=saved;
  if(Object.keys(saved).length!==4 || herbs>1 ||
      ![points,herbs,practice,completed].every(n=>Number.isInteger(n)&&n>=0&&n<=limit))
    throw new RangeError('Invalid court record');
  let job=null, proof=false, departed=0, ready=0;
  const settled=()=>({points,herbs,practice,completed});
  function act(action,now) {
    if(!Number.isFinite(now)||now<ready) return false;
    ready=now+.5;
    if((action==='Hunt'||action==='Gather')&&!job) {
      job=action;
      departed=now;
    } else if(action==='Field'&&job&&!proof&&now>=departed+6) {
      proof=true;
    } else if(action==='Report'&&proof) {
      const reward=job==='Hunt'?9:5;
      if(points+reward>limit||completed===limit) return false;
      points+=reward;
      completed++;
      job=null;
      proof=false;
    } else if(action==='Buy'&&points>=7&&!herbs) {
      points-=7;
      herbs=1;
    } else if(action==='Practice'&&herbs&&practice<limit) {
      herbs=0;
      practice++;
    } else return false;
    return true;
  }
  return {act,settled,state:()=>({...settled(),job,proof})};
}
const stations=[
  ['Hunt',-9,-5,'Hunt +9'],['Report',-4,-5,'Report'],['Gather',1,-5,'Gather +5'],
  ['Field',-16,0,'Trial',2],['Buy',10,-5,'Herb · 7'],['Practice',-5,5,'Practice',3]
];
function walk(p,dx,dz,dt){
  const length=Math.hypot(dx,dz);
  if(!length)return;
  p.dx=dx/length;p.dz=dz/length;
  const distance=Math.min(length,dt*6);
  const x=p.x+p.dx*distance,z=p.z+p.dz*distance;
  if(x>=-16.9&&x<=12&&(x>=-10.5||Math.abs(p.z)<=1.3))p.x=x;
  if(z>=-5.5&&z<=6.8&&(p.x>=-10.5||Math.abs(z)<=1.3))p.z=z;
}
if(typeof module!=='undefined') module.exports={start,step,exhibits,court,walk};
else {
  const s=start(), $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
  let render, frame=0, pointer=null;
  const player={x:0,z:3,dx:0,dz:1,stride:0};
  const keys=new Set(), saveKey='jinglianshan.highCourt.v1';
  let account=court(),previous=null,storage='Local save',goal=null,hold=null,last=0,message='',departed=0;
  try{
    previous=localStorage.getItem(saveKey);
    if(previous!==null)account=court(JSON.parse(previous));
  }catch{storage='Session only · save unavailable'}
  function save(){
    if(storage!=='Local save')return;
    try{
      if(localStorage.getItem(saveKey)!==previous){storage='Session only · save changed elsewhere';return}
      const next=JSON.stringify(account.settled());
      localStorage.setItem(saveKey,next);
      previous=next;
    }catch{storage='Session only · save unavailable'}
  }
  const near=()=>stations.find(([,x,z])=>Math.hypot(x-player.x,z-player.z)<1.4);
  const labels=stations.map(station=>{
    const b=document.createElement('button');
    b.textContent=station[3];
    b.onclick=()=>{stop();goal=station;message='';schedule()};
    $('stations').append(b);
    return b;
  });
  function stop(){
    keys.clear();goal=hold=null;player.stride=0;last=0;
    $('duty').style.removeProperty('--charge');
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  function begin(keyboard){
    const station=near();
    if(!station||hold||keys.size||!$('error').hidden)return;
    goal=null;hold={station,start:performance.now(),keyboard};schedule();
  }
  function cancel(){if(hold){hold=null;$('duty').style.removeProperty('--charge');schedule()}}
  function finish(station,now){
    const action=station[0],before=account.state();
    if(account.act(action,now)){
      if(action==='Hunt'||action==='Gather')departed=now;
      if(['Report','Buy','Practice'].includes(action))save();
      message={Hunt:'Hunt accepted.',Gather:'Gather cloudwort.',Field:'Proof secured.',
        Report:'Earned '+(before.job==='Hunt'?9:5)+' points.',Buy:'Herb acquired.',Practice:'Practice complete!'}[action];
    }else{
      message=action==='Field'&&before.job&&!before.proof&&now<departed+6?
        'Scout for '+Math.ceil(departed+6-now)+'s, then retry.':
        action==='Buy'&&before.points<7?'Need 7 points.':action==='Report'&&!before.proof?'No proof to report.':'Try the highlighted step.';
    }
  }
  function advance(now){
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(goal||keys.size){
      let dx=Number(keys.has('d'))-Number(keys.has('a')),dz=Number(keys.has('s'))-Number(keys.has('w'));
      if(goal){
        let [,x,z]=goal;
        if((x<-10.5&&Math.abs(player.z)>.05)||(player.x<-10.5&&x>=-10.5)){x=-10;z=0}
        dx=x-player.x;dz=z-player.z;
        if(Math.hypot(dx,dz)<.05)goal=null;
      }
      walk(player,dx,dz,dt);
    }
    player.stride=goal||keys.size?Math.sin(now*.015):0;
    if(hold){
      const fraction=(now-hold.start)/((hold.station[4]||.35)*1000);
      if(near()!==hold.station)cancel();
      else if(fraction>=1){finish(hold.station,now/1000);cancel()}
      else $('duty').style.setProperty('--charge',fraction*100+'%');
    }
    if(goal||keys.size||hold)schedule();
  }
  function journal(project){
    const a=account.state(),station=near();
    const targets=a.proof?['Report']:a.job?['Field']:a.herbs?['Practice']:a.points>=7?['Buy']:['Hunt','Gather'];
    const tip={Report:'Return proof to Report.',Field:'Resolve the trial on the west bridge.',
      Practice:'Practice at the south lodge.',Buy:'Buy an herb in the east.',Hunt:'Take a hunt or gather cloudwort.'}[targets[0]];
    $('task').textContent=(message?message+' ':'')+tip;
    $('stats').textContent=a.points+' pts · '+a.herbs+' herb · Practice '+a.practice+' · '+storage;
    $('duty').disabled=!station||!!goal;
    $('duty').textContent=goal?'Walking…':hold?'Cancel · '+station[3]:station?station[3]+' · Click or hold Q':'Click a station or walk with WASD';
    labels.forEach((b,i)=>{
      const [action,x,z]=stations[i],[left,top]=project(x,z,2.85);
      b.style.left=left+'%';b.style.top=top+'%';
      b.classList.toggle('target',targets.includes(action));
    });
  }
  const fail=()=>{stop();$('error').hidden=false};
  function draw(){
    frame=0;
    try {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h) return;
      const d=Math.min(devicePixelRatio,Math.sqrt(1600000/(w*h)));
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      const angle=s.view==='court'?0:s.view==='exhibit'?s.angle:s.orbit;
      const framing=s.browsing ? .72 : s.view==='exhibit' ? 1.17 : 1;
      if(s.view==='court')advance(performance.now());
      const project=render({...s,angle,zoom:s.zoom*framing,player,stations});
      if(s.view==='court')journal(project);
      $('region').textContent=['Kunlun',names[hours.indexOf(s.hour)],Math.round(angle)+'°'].join('  ·  ');
    }catch{fail()}
  }
  function update(action,value){
    const old=s.view;
    step(s,action,value);
    if(old!==s.view){stop();pointer=null}
    if(!frame) frame=requestAnimationFrame(draw);
    if(action==='drag')return;
    const gate=s.view==='gate',lake=s.view==='lake';
    const playing=s.view==='court';
    $('camera').hidden=document.querySelector('aside').hidden=playing;
    $('stations').hidden=$('journal').hidden=$('duty').hidden=!playing;
    $('court').setAttribute('aria-pressed',String(playing));
    $('entrance').hidden=!gate;$('back').hidden=gate;
    $('items').hidden=$('visit').hidden=!s.browsing;
    $('next').hidden=s.view!=='exhibit'||s.browsing;
    $('title').textContent=playing?'High Court':gate?(s.facade?'Gallery':'Portal'):lake?'Moon Gate Lake':exhibits[s.item];
    $('detail').textContent=gate?'Take a High Court job, cross the west bridge and earn your first practice.':lake?'Return to the gate to revisit your selection.':
      (s.browsing?'River market · Preview ':'River market · Exhibit ')+(s.item+1)+' of 3';
    $('light').textContent=names[hours.indexOf(nextHour(s.hour))];
    Array.from($('items').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.item)));
    for(const id of ['gate','lake','browse']) $(id).setAttribute('aria-pressed',String(id==='browse'?s.browsing:id===s.view));
    if(action==='open'||action==='browse') $('items').children[s.item].focus();
    if(action==='visit') $('next').focus();
    if(action==='back') $('play').focus();
  }
  for(const b of document.querySelectorAll('nav button,footer section button')) {
    b.onclick=()=>b.id?update(b.id):update('select',Array.from($('items').children).indexOf(b));
  }
  $('play').onclick=()=>update('court');
  addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(s.view==='court'){
      if(['w','a','s','d'].includes(key)){cancel();goal=null;message='';keys.add(key);schedule();return}
      if(key==='q'){begin(true);return}
    }
    const action={g:'court',e:'change',k:'back',t:'light',escape:'back'}[key];
    if(action) update(action);
  });
  addEventListener('keyup',e=>{
    keys.delete(e.key.toLowerCase());
    if(e.key.toLowerCase()==='q'&&hold?.keyboard)cancel();
  });
  addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  $('duty').onclick=()=>hold?cancel():begin(false);
  canvas.onpointerdown=e=>{if(s.view!=='court'){canvas.setPointerCapture(e.pointerId);pointer=e.clientX}};
  canvas.onlostpointercapture=()=>{pointer=null};
  canvas.onpointermove=e=>{
    if(pointer!==null&&canvas.hasPointerCapture(e.pointerId)){
      update('drag',(e.clientX-pointer)*180/canvas.clientWidth);pointer=e.clientX;
    }
  };
  canvas.addEventListener('webglcontextlost',fail);
  try{
    render=window.makeScene(canvas);
    new ResizeObserver(()=>update('resize')).observe(canvas);
    update('start');
  }catch{fail()}
}
