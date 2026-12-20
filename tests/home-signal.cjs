const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.RHAPSODY_TEST_URL || 'http://127.0.0.1:8041';

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox']});
  try {
    const page = await browser.newPage({ viewport: {width: 390, height: 844}, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.route('https://polyfork.dev/**', route => route.abort());
    const privacy = () => page.evaluate(() => ({
      url: location.href, local: JSON.stringify(localStorage), session: JSON.stringify(sessionStorage), cookies: document.cookie
    }));
    await page.goto(root + '/quiet-beat/#signal-practice');
    const initial = await privacy();
    const practice = page.getByText('Practice the Home signal (optional)', { exact: true });
    const tap = page.getByRole('button', {name:'Tap next lantern'});
    const practiceState = page.locator('#practice-status');
    assert.equal(await page.locator('#practice-sound').isChecked(), false);
    await page.getByLabel('Hekate sign').selectOption('9');
    await page.getByLabel('Hekate house').selectOption('4');
    for (const [index, expected] of [[1,'329.6'],[2,'392.0'],[3,'493.9'],[1,'329.6']]) {
      await tap.focus(); await tap.press('Enter');
      assert.match(await practiceState.textContent(), new RegExp('Lantern ' + index + ' of 3. ' + expected));
      assert.equal(await page.locator('#signal-practice .home-lantern[data-lit]').textContent(), String(index));
    }
    assert.deepEqual(await privacy(), initial);
    await page.getByRole('button', {name:'Play three lanterns'}).click();
    await practiceState.filter({hasText:'Lantern 2 of 3'}).waitFor();
    await page.getByRole('button', {name:'Stop signal'}).click();
    assert.equal(await page.locator('#signal-practice .home-lantern[data-lit]').count(), 0);
    await page.getByLabel('Hekate sign').selectOption('0');
    await practice.click();
    await tap.waitFor({state:'hidden'});
    await page.waitForFunction(() => document.querySelector('#practice-sign').value === '9');
    await practice.click();
    assert.equal(await page.getByLabel('Hekate sign').inputValue(), '9');
    await page.addStyleTag({content:'html:root{font-size:250%}'});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.goto(root + '/play/#home-signal');
    const beforeGame = await privacy();
    const toggle = page.getByRole('button',{name:'Home signal on jumps'});
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    await toggle.focus(); await toggle.press('Space');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await page.locator('#soundToggle').click();
    await page.locator('#startButton').click();
    await page.waitForFunction(() => document.querySelector('#game').getBoundingClientRect().height > 0);
    assert.match(await page.locator('#home-jump-status').textContent(), /ready/);
    for (let index = 1; index <= 3; index++) {
      await page.locator('#game').focus();
      await page.keyboard.down('Space');
      await page.waitForTimeout(60);
      await page.keyboard.up('Space');
      await page.locator('#home-jump-status').filter({hasText:'Lantern ' + index + ' of 3.'}).waitFor();
      assert.equal(await page.locator('#home-jump-display .home-lantern[data-lit]').textContent(), String(index));
      if (index < 3) await page.waitForTimeout(900);
    }
    assert.deepEqual(await privacy(), beforeGame);
    assert.equal(await page.locator('#collected').textContent(), '0');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('#restartRun').click();
    assert.match(await page.locator('#home-jump-status').textContent(), /ready/);
    assert.deepEqual(errors, []);
    console.log('PASS: Quiet Beat phrase, keyboard taps, reset, enlarged text; First Movement three real silent jumps; same local privacy state.');
    if (process.env.RHAPSODY_TEST_IMAGE) {
      await page.locator('#game').focus();
      await page.keyboard.down('Space');
      await page.waitForTimeout(60);
      await page.keyboard.up('Space');
      await page.locator('#home-jump-status').filter({hasText:'Lantern 1 of 3.'}).waitFor();
      await page.locator('.game-frame').screenshot({path: process.env.RHAPSODY_TEST_IMAGE, animations:'disabled'});
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
