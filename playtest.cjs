// Run the released file with real browser input and offline graphics.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
const [file,revision]=process.argv.slice(2);
assert.match(revision,/^[a-f0-9]{40}$/);
const bytes=fs.readFileSync(file);
assert(bytes.length<128*1024, 'Review the offline size budget');
const url=pathToFileURL(file).href;
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1100,height:700}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url()!==url)errors.push('external request')});
    await page.addInitScript(()=>{
      const gl=WebGLRenderingContext.prototype;
      const upload=gl.bufferData;
      window.meshUploads=0;
      gl.bufferData=function(...args){
        if(args[0]===this.ARRAY_BUFFER)window.meshUploads++;
        return upload.apply(this,args);
      };
    });
    await page.goto(url);
    const click=id=>page.locator('#'+id).click({timeout:4000});
    const title=()=>page.locator('#title').innerText();
    const picture=async()=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert(!await page.locator('#error').isVisible());
      const shot=await page.locator('canvas').screenshot();
      assert(shot.length>10000,'No detailed scene');
      return hash(shot);
    };
    const initial=await picture();
    await page.keyboard.press('e');
    const facade=await title();
    assert.notEqual(await picture(),initial);
    await click('browse');await page.getByRole('button',{name:'Steam Tower'}).click();
    const before=await picture();
    await click('turn');assert.notEqual(await picture(),before);
    const day=await picture();
    const phases=new Set([day]);
    for(const phase of ['Dusk','Night','Dawn','Noon']){
      assert.equal(await page.locator('#light').innerText(),phase);
      await page.keyboard.press('t');
      const image=await picture();
      assert.equal((await page.locator('#region').innerText()).split('·')[1].trim(),phase.toUpperCase());
      if(phase==='Noon')assert.equal(image,day);
      phases.add(image);
    }
    assert.equal(phases.size,4);
    await click('light');assert.notEqual(await picture(),day);
    await click('visit');
    const selected=await picture();
    const uploads=()=>page.evaluate(()=>window.meshUploads);
    const baseline=await uploads();
    assert(baseline>0);
    const stops=new Set([selected]);
    for(const name of ['Spice Bins','Fruit Cart']){
      await click('next');assert.equal(await title(),name);
      stops.add(await picture());
      assert.equal(await uploads(),baseline,'Changing focus rebuilt the market');
    }
    assert.equal(stops.size,3);
    await click('next');assert.equal(await picture(),selected);
    assert.equal(await uploads(),baseline);
    await click('lake');assert.notEqual(await picture(),selected);
    await page.keyboard.press('k');assert.equal(await title(),facade);
    await click('open');await click('visit');assert.equal(await picture(),selected);
    const [,time,angle]= (await page.locator('#region').textContent()).split('·').map(x=>x.trim());
    const detail=await page.locator('#detail').textContent();
    const observed=[facade,await title(),parseInt(angle),time.toLowerCase(),detail.includes('Exhibit 2 of 3')?'exhibit':'unknown'].join(' / ');
    const expected='Gallery / Steam Tower / 45 / dusk / exhibit';
    assert.equal(observed,expected);
    await click('gate');await click('play');
    const station=async name=>{
      await page.locator('#stations').getByText(name,{exact:true}).click({timeout:4000});
      await page.waitForFunction(n=>document.querySelector('#duty').textContent===n+' · Click or hold Q',name,{timeout:12000});
    };
    const use=async text=>{
      await page.keyboard.down('q');
      try{
        await page.waitForFunction(t=>document.querySelector('#task').textContent.startsWith(t),text,{timeout:6500});
      }finally{await page.keyboard.up('q')}
    };
    const balance=()=>page.locator('#stats').textContent();
    const snapshot=async()=>(await balance()).split(' · ').slice(0,3).join(' / ');
    const checkpoints=[];
    const courtStart=await picture();
    await station('Report');await use('No proof');checkpoints.push(await snapshot());
    await station('Hunt +9');await click('duty');
    await page.waitForFunction(()=>document.querySelector('#task').textContent.startsWith('Hunt accepted'));
    assert.notEqual(await picture(),courtStart);
    await station('Trial');
    await page.keyboard.down('q');await page.keyboard.up('q');
    await page.waitForTimeout(4100);
    assert.match(await page.locator('#task').textContent(),/Resolve the trial/);
    await click('duty');
    await page.waitForFunction(()=>document.querySelector('#task').textContent.startsWith('Proof secured'));
    await station('Report');await use('Earned 9');
    assert.match(await balance(),/^9 pts/);
    checkpoints.push(await snapshot());
    await station('Herb · 7');await use('Herb acquired');
    checkpoints.push(await snapshot());
    await station('Practice');await use('Practice complete');
    assert.match(await balance(),/^2 pts · 0 herb · Practice 1/);
    checkpoints.push(await snapshot());
    await page.reload();await click('court');
    await page.waitForFunction(()=>document.querySelector('#stats').textContent.startsWith('2 pts · 0 herb · Practice 1'));
    checkpoints.push(await snapshot());
    await station('Report');
    await page.keyboard.down('s');
    try{await page.waitForFunction(()=>document.querySelector('#duty').disabled)}
    finally{await page.keyboard.up('s')}
    const key='jinglianshan.highCourt.v1';
    const saved=await page.evaluate(k=>localStorage.getItem(k),key);
    await page.evaluate(k=>localStorage.setItem(k,'bad-record'),key);
    await page.reload();await click('play');
    await page.waitForFunction(()=>document.querySelector('#stats').textContent.includes('Session only'));
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'bad-record');
    await page.evaluate(([k,record])=>localStorage.setItem(k,record),[key,saved]);
    await page.reload();
    await click('gate');
    await page.setViewportSize({width:360,height:680});
    await click('browse');
    for(const name of ['Fruit Cart','Spice Bins']){
      await page.getByRole('button',{name}).click();
      assert.equal(await title(),name);await picture();
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('court');
    await page.waitForFunction(()=>document.querySelector('#stations button').style.left);
    assert(await page.evaluate(()=>[...document.querySelectorAll('#stations button')].every(b=>{
      const r=b.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b && r.left>=0 && r.right<=innerWidth;
    })),'Court targets overlap or extend outside the viewport');
    await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost')));
    await page.getByRole('button',{name:'Reload'}).click();
    await page.waitForSelector('#title:not(:empty)');
    assert.equal(await title(),'Portal');await picture();
    assert.deepEqual(errors,[]);
    const receipt={revision,engine:'WebGL',engineVersion:browser.version(),platform:process.platform,
      highCourt:{scenario:'hunt-practice-reload-v1',checkpoints},
      scenario:'gallery-v2',expected,observed,result:'pass',sha256:hash(bytes),
      evidence:'https://github.com/fengie/jinglianshan_3d/blob/'+revision+'/playtest.cjs'};
    fs.writeFileSync('playtest-receipt.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    console.log(receipt);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
