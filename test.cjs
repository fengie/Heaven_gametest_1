const assert = require('node:assert/strict');
const {run, jumpGate, clock, roofs} = require('./game.js');
const vectors = require('./jump-cases.json');
assert.equal(vectors.format, 'jump-v1');
assert.equal(vectors.cases.length, 6);
assert.deepEqual([vectors.grace,vectors.buffer],[4,6]);
for (const fps of [30, 60, 144]) {
  for (const row of vectors.cases) {
    const gate = jumpGate(), actual = [];
    let t = row.first;
    const advance = clock(() => {
      if (t <= row.last && gate(t,row.grounded.includes(t),row.presses.includes(t))) actual.push(t);
      t++;
    });
    for (let frame=0;frame<fps;frame++) advance(1000/fps);
    assert.equal(t, row.first+60);
    assert.deepEqual(actual,row.launches,row.id);
  }
  const s = run(), launches = [];
  const advance = clock(() => {
    if (s.step(roofs[s.roof][1]-s.x <= 24 && s.contact)) launches.push(s.tick-1);
  });
  for (let frame=0;frame<fps*10;frame++) advance(1000/fps);
  assert.equal(s.state,'won');
  assert.equal(launches.length,7);
  assert.equal(s.tick,563);
}
const miss=run();
for (let i=0;i<120;i++) miss.step(false);
assert.equal(miss.state,'fell');
assert.equal(miss.miss,'walked');
for (const [tick,reason] of [[12,'walked'],[40,'short'],[71,'late']]) {
  const attempt=run();
  for(let t=0;t<140;t++) attempt.step(t===tick);
  assert.equal(attempt.state,'fell');
  assert.equal(attempt.miss,reason);
}
const fresh=run();
const secondRoof=run();
for(let t=0;t<200;t++) secondRoof.step(t===59);
assert.equal(secondRoof.roof,1);
assert.equal(secondRoof.miss,'walked');
assert.equal(fresh.step(true),true);
assert.equal(fresh.step(true),false);
while (!fresh.contact && fresh.tick<60) fresh.step(false);
assert.equal(fresh.tick,39);
assert.equal(fresh.y,344);
console.log('PASS 6 jump cases and full course at 30/60/144 Hz, fall, restart and landing');
