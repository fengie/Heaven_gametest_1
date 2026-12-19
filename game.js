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
if(typeof module!=='undefined') module.exports={start,step,exhibits,court};
else {
  const s=start(), $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
  let render, frame=0, pointer=null;
  const fail=()=>{ $('error').hidden=false; };
  function draw(){
    frame=0;
    try {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h) return;
      const d=Math.min(devicePixelRatio,Math.sqrt(1600000/(w*h)));
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      const angle=s.view==='exhibit'?s.angle:s.orbit;
      const framing=s.browsing ? .72 : s.view==='exhibit' ? 1.17 : 1;
      render({...s,angle,zoom:s.zoom*framing});
      $('region').textContent=['Kunlun',names[hours.indexOf(s.hour)],Math.round(angle)+'°'].join('  ·  ');
    }catch{fail()}
  }
  function update(action,value){
    step(s,action,value);
    if(!frame) frame=requestAnimationFrame(draw);
    if(action==='drag')return;
    const gate=s.view==='gate',lake=s.view==='lake';
    $('entrance').hidden=!gate;$('back').hidden=gate;
    $('items').hidden=$('visit').hidden=!s.browsing;
    $('next').hidden=s.view!=='exhibit'||s.browsing;
    $('title').textContent=gate?(s.facade?'Gallery':'Portal'):lake?'Moon Gate Lake':exhibits[s.item];
    $('detail').textContent=gate?'Change the entrance or explore the river market.':lake?'Return to the gate to revisit your selection.':
      (s.browsing?'River market · Preview ':'River market · Exhibit ')+(s.item+1)+' of 3';
    $('light').textContent=names[hours.indexOf(nextHour(s.hour))];
    Array.from($('items').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.item)));
    for(const id of ['gate','lake','browse']) $(id).setAttribute('aria-pressed',String(id==='browse'?s.browsing:id===s.view));
    if(action==='open'||action==='browse') $('items').children[s.item].focus();
    if(action==='visit') $('next').focus();
    if(action==='back') $('open').focus();
  }
  for(const b of document.querySelectorAll('nav button,footer button')) {
    b.onclick=()=>b.id?update(b.id):update('select',Array.from($('items').children).indexOf(b));
  }
  addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    const action={e:'change',k:'back',t:'light',Escape:'back'}[e.key.length===1?e.key.toLowerCase():e.key];
    if(action) update(action);
  });
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer=e.clientX};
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
