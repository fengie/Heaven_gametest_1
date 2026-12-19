const assert=require('node:assert/strict');
const {start,step,exhibits,court}=require('./game.js');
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

const trip=court();
assert.equal(trip.act('Gather',0),true);
assert.equal(trip.act('Hunt',1),false);
assert.equal(trip.act('Field',5.5),false);
assert.equal(trip.act('Field',6),true);
assert.equal(trip.act('Report',6.4),false);
assert.equal(trip.act('Report',6.5),true);
assert.equal(trip.act('Report',7),false);
assert.equal(trip.act('Buy',8),false);
assert.equal(trip.act('Hunt',9),true);
assert.equal(trip.act('Field',15),true);
const interrupted=court(trip.settled());
assert.equal(interrupted.act('Report',16),false);
assert.equal(interrupted.state().points,5);
assert.equal(trip.act('Report',16),true);
assert.equal(trip.act('Buy',17),true);
assert.equal(trip.act('Buy',18),false);
const resumed=court(trip.settled());
assert.equal(resumed.act('Practice',0),true);
assert.equal(resumed.act('Practice',1),false);
assert.deepEqual(resumed.settled(),{points:7,herbs:0,practice:1,completed:2});
assert.equal(trip.state().herbs,1);
assert.equal(resumed.act('Buy',NaN),false);
assert.equal(resumed.act('Buy',2),true);
assert.equal(resumed.state().points,0);
assert.throws(()=>court({...trip.settled(),points:-1}));
assert.throws(()=>court({...trip.settled(),proof:true}));
const full=court({...trip.settled(),practice:1e9});
assert.equal(full.act('Practice',0),false);
assert.equal(full.state().herbs,1);
console.log('High court settlement, proof loss and practice recovery passed.');
