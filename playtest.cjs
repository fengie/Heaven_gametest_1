// Optional browser acceptance for a standalone build. Runtime needs no dependencies.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const fs = require('node:fs');
const digest = path=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path)).digest('hex');

function watch(page,file) {
  const errors=[];
  page.on('pageerror',()=>errors.push('uncaught script error'));
  page.on('request',request=>{if(request.url()!==file) errors.push('external request')});
  page.on('console',msg=>{if(msg.type()==='error') {
    const allowed=['Ember Run: graphics initialization unavailable','Ember Run: simulation or rendering unavailable'];
    errors.push(allowed.includes(msg.text())?msg.text():'unexpected console error');
  }});
  return errors;
}

(async () => {
  const browser = await chromium.launch();
  try {
    const path = resolve(process.argv[2] || 'EmberRun.html');
    const sha256 = digest(path);
    const file = pathToFileURL(path).href;
    for (const fault of ['throw','null']) {
      const page = await browser.newPage({offline:true});
      const errors = watch(page,file);
      await page.addInitScript(fault=>{
        if(window.name==='retry')return;
        window.name='retry';
        HTMLCanvasElement.prototype.getContext=()=>{
          if(fault==='throw')throw Error('private fixture');
          return null;
        };
      },fault);
      await page.goto(file);
      const alert = page.getByRole('alert');
      assert.ok(await alert.isVisible(),fault+' must offer startup recovery');
      assert.match(await alert.innerText(),/ERROR.*graphics.*Reload/);
      await page.keyboard.press('Space');
      for(const id of ['action','pause','reset']) assert.ok(await page.locator('#'+id).isDisabled());
      assert.deepEqual(errors,['Ember Run: graphics initialization unavailable']);
      await page.getByRole('button',{name:'Reload'}).click();
      await page.locator('#action').click({timeout:3000});
      await page.getByText(/Missed the roof/).waitFor({timeout:6000});
      await page.close();
      assert.equal(errors.length,1);
    }
    console.log('PASS graphics startup refusal and offline recovery');
    console.log('Chromium',browser.version(),process.platform);
    for (const mobile of [false,true]) {
      const page = await browser.newPage({viewport:mobile?{width:390,height:760}:{width:1220,height:790},
        hasTouch:mobile, colorScheme:mobile?'light':'dark',offline:true});
      const errors=watch(page,file);
      await page.addInitScript(()=>{
        let pending, time=0;
        window.requestAnimationFrame=fn=>{pending=fn};
        window.framesFor=n=>{for(let i=0;i<n;i++)pending(time+=1000/60)};
      });
      await page.goto(file);
      const wait = n=>page.evaluate(n=>window.framesFor(n),n);
      const hit = ()=>mobile?page.locator('canvas').tap():page.keyboard.press('Space');
      const status = ()=>page.locator('#status').innerText();
      await wait(1);
      if(process.env.PREVIEW) await page.screenshot({path:mobile?'phone.png':'desktop.png'});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await hit();await wait(1);await wait(105);
      assert.match(await status(),/Missed/);
      assert.match(await status(),/roof 1.*gold edge/);
      for(const [tick,hint] of [[40,/jump later/i],[71,/jump earlier/i]]){
        await hit();await wait(1+tick);await hit();await wait(110);
        assert.match(await status(),hint);
      }
      await hit();await wait(1);
      await page.keyboard.press('p');await wait(60);
      assert.equal(await status(),'Paused');
      await page.keyboard.press('p');await wait(1);
      let tick=0;
      for(const next of [59,135,204,282,347,417,504]){
        await wait(next-tick);tick=next;
        await hit();
      }
      await wait(563-tick);
      assert.match(await status(),/Bell reached/);
      assert.equal(await page.locator('#count').innerText(),'8 / 8');
      await page.keyboard.press('r');await wait(1);
      assert.equal(await page.locator('#count').innerText(),'1 / 8');
      await page.locator('#reset').click();
      await page.keyboard.press('Space');
      assert.match(await status(),/gold edge/);
      await page.locator('#pause').click();
      await page.keyboard.press('Space');
      assert.match(await status(),/gold edge/);
      assert.deepEqual(errors,[]);
      await page.evaluate(()=>{
        CanvasRenderingContext2D.prototype.fillRect=()=>{throw Error('private fixture')};
      });
      await wait(1);
      const alert=page.getByRole('alert');
      assert.match(await alert.innerText({timeout:2000}),/ERROR.*Reload/);
      await page.keyboard.press('r');await hit();
      assert.ok(await alert.isVisible());
      for (const id of ['action','pause','reset']) assert.ok(await page.locator('#'+id).isDisabled());
      assert.deepEqual(errors.splice(0),['Ember Run: simulation or rendering unavailable']);
      if(mobile) await page.getByRole('button',{name:'Reload'}).tap();
      else {
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'reload');
        await page.keyboard.press('Enter');
      }
      await page.waitForSelector('#action:visible',{timeout:3000});
      await wait(1);await hit();await wait(106);
      assert.match(await status(),/Missed/);
      assert.deepEqual(errors,[]);
      console.log(mobile?'Touch':'Keyboard','PASS jump hints, retry, pause, finish, reset, rendering fault and reload');
      await page.close();
    }
    const realtime = await browser.newPage({offline:true});
    const realtimeErrors=watch(realtime,file);
    await realtime.goto(file);
    await realtime.locator('#action').click();
    await realtime.getByText(/Missed the roof/).waitFor({timeout:6000});
    await realtime.keyboard.press('Space');
    await realtime.keyboard.press('Space');
    await realtime.waitForFunction(()=>player.y < 320, null, {timeout:2000});
    await realtime.close();
    assert.deepEqual(realtimeErrors,[]);
    assert.equal(digest(path),sha256,'Standalone file changed during playtest');
    console.log('PASS real-time fall, retry and jump');
    const revision = process.argv[3];
    if (revision) {
      assert.match(revision, /^[0-9a-f]{40}$/);
      const receipt = {
        revision, engine:'Chromium Canvas 2D', engineVersion:browser.version(),
        platform:process.platform+' '+process.arch,
        scenario:'Offline keyboard and simulated touch with controlled animation frames',
        expected:'Fall, retry, pause, finish all eight roofs and reset in each mode',
        observed:'Graphics startup recovery passed. Both modes passed including missed jump guidance, rendering fault and offline reload. Real-time fall, retry and jump also passed.',
        result:'pass',
        evidence:'https://github.com/fengie/Heaven_gametest_1/blob/'+revision+'/playtest.cjs',
        sha256
      };
      for (const key of require('./contracts/playtest-v1.json').required) assert.ok(receipt[key],key);
      fs.writeFileSync('playtest-receipt.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
