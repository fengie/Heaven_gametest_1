const assert=require('node:assert/strict');
const {start,step,exhibits}=require('./game.js');
assert.deepEqual(exhibits,['Fruit Cart','Steam Tower','Spice Bins']);
for(const item of [0,1,2]){
  for(const turns of [0,1,7,8]){
    const s=start();
    step(s,'change'); step(s,'browse'); step(s,'select',item);
    for(let n=0;n<turns;n++)step(s,'turn');
    step(s,'light');step(s,'visit');
    const expected={view:'exhibit',item,facade:1,hour:17.55,angle:turns*45%360,orbit:0,zoom:1,browsing:false};
    assert.deepEqual(s,expected);
    for(let i=1;i<=3;i++){
      step(s,'next');assert.equal(s.item,(item+i)%3);
    }
    for(let n=0;n<50;n++){
      if(n) step(s,'light');
      expected.hour=[17.55,0,6.42,12][n%4];
      for(const key of ['lake','turn','change','closer','back','open','visit'])step(s,key);
      assert.deepEqual(s,expected);
    }
  }
}
console.log('Three exhibits, rotation wrap and 600 detour recoveries passed.');
