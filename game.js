'use strict';
// One edge can cause at most one launch. Ground contact precedes input.
function jumpGate(grace = 4, buffer = 6) {
  let grounded = false, expires = -Infinity, queued = -Infinity;
  return (tick, contact, press) => {
    if (grounded && !contact) expires = tick + grace;
    grounded = contact;
    if (press) queued = tick + buffer;
    if (tick > queued || (!contact && tick > expires)) return false;
    grounded = false;
    queued = expires = -Infinity;
    return true;
  };
}

const roofs = [[-140,340,344],[431,645,320],[745,920,348],[996,1230,300],
  [1330,1490,334],[1576,1770,296],[1882,2120,324],[2214,2480,286]];
function run() {
  const launch = jumpGate();
  let flight = 'walked';
  const s = {x:80, y:344, vy:0, tick:0, roof:0, contact:true, state:'running'};
  s.step = press => {
    if (s.state !== 'running') return;
    const jumped = launch(s.tick++, s.contact, press);
    if (jumped) {
      s.vy = -12;
      flight = 'short';
    } else if (press && !s.contact && flight === 'walked') {
      flight = 'late';
    }
    const prev = s.y;
    s.x += 4;
    s.vy = Math.round(s.vy * 5 + 3) / 5;
    s.y = Math.round((s.y + s.vy) * 5) / 5;
    s.contact = false;
    for (const [i,[left,right,top]] of roofs.entries()) {
      if (s.x >= left && s.x <= right && prev <= top && s.y >= top) {
        s.contact = true;
        flight = 'walked';
        s.vy = 0;
        s.y = top;
        s.roof = i;
        break;
      }
    }
    if (s.y > 520) {
      s.state = 'fell';
      s.miss = flight;
    }
    if (s.contact && s.roof === roofs.length - 1 && s.x >= 2330) s.state = 'won';
    return jumped;
  };
  return s;
}

function clock(step) {
  let elapsed = 0;
  return ms => {
    elapsed += ms * 60;
    while (elapsed >= 1000 - 1e-7) {
      step();
      elapsed -= 1000;
    }
  };
}

if (typeof module !== 'undefined') module.exports = {run, jumpGate, clock, roofs};
