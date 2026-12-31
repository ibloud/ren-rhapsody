const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.env.RHAPSODY_TEST_URL||'http://127.0.0.1:8041';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'/quiet-beat/space-between.html');
  const get=id=>page.locator('#'+id); const initial=await page.evaluate(()=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage)]);
  for(const width of [320,390,820,1440]) {
   await page.setViewportSize({width,height:900});await page.addStyleTag({content:'html:root{font-size:125%}'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.addStyleTag({content:'html:root{font-size:250%}'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await page.addStyleTag({content:'html:root{font-size:125%}'});
  assert.equal(await get('rhythm-sound').isChecked(),false);
  await get('rhythm-untimed').press('Enter'); assert.equal(await get('rhythm-tap').evaluate(el=>el===document.activeElement),true);
  for(let i=0;i<16;i++)await get('rhythm-tap').press('Space');
  assert.match(await get('rhythm-result').textContent(),/16 taps/);
  await get('rhythm-start').click(); await page.waitForTimeout(940); await get('rhythm-tap').press('Enter');
  await get('rhythm-pause').click(); await page.waitForTimeout(500);assert.match(await get('rhythm-status').textContent(),/paused/);
  await get('rhythm-pause').click(); await page.waitForTimeout(150);assert.match(await get('rhythm-status').textContent(),/resumed|Cue/);
  await get('rhythm-reset').click();assert.match(await get('rhythm-result').textContent(),/No completed run/);
  await get('rhythm-sound').check(); await get('rhythm-start').click();
  await page.waitForFunction(()=>{const a=document.getElementById('rhythm-audio');return !a.paused&&a.currentTime>.15;},{timeout:12000});
  assert.equal(await get('rhythm-audio').evaluate(a=>a.duration>29&&a.duration<31),true);
  await get('rhythm-pause').click();assert.equal(await get('rhythm-audio').evaluate(a=>a.paused),true);
  await get('rhythm-reset').click();
  // Real silent 30s completion with one tap close to the first grid cue.
  await get('rhythm-sound').uncheck();await get('rhythm-start').click();await page.waitForTimeout(940);await get('rhythm-tap').click();
  await page.waitForFunction(()=>document.getElementById('rhythm-result').textContent.includes('Timed practice complete'),{},{timeout:35000});
  assert.match(await get('rhythm-result').textContent(),/1 of 16 cues met/);
  assert.deepEqual(await page.evaluate(()=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage)]),initial);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'/tmp/space-between-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/space-between-phone.png',fullPage:true});
  console.log('PASS: eight responsive checks, untimed 16 taps, real audio playback and pause, reset, timed completion, local privacy.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
