// Serve the repository over HTTP; Playwright and Chromium are supplied by the maintainer.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.QUIET_BEAT_URL || 'http://127.0.0.1:8041/quiet-beat/';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // An unavailable decorative image must not block the activity.
    await page.route('https://polyfork.dev/**', route => route.abort());
    for (const [width, height] of [[320, 568], [390, 844], [820, 900], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const enhanced of [false, true]) {
        await page.goto(url);
        if (enhanced) await page.addStyleTag({ content: 'html:root { font-size:250% } * { line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important } p {margin-block-end:2em !important}' });
        const measurements = await page.evaluate(() => {
          const root = document.documentElement;
          const background = el => {
            for (let n = el; n; n = n.parentElement) {
              const css = getComputedStyle(n).backgroundColor;
              if (css !== 'rgba(0, 0, 0, 0)' && css !== 'transparent') return css;
            }
            return getComputedStyle(root).backgroundColor;
          };
          const luminance = css => css.match(/[\d.]+/g).slice(0, 3).map(Number).map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s,c,i) => s + c * [.2126,.7152,.0722][i], 0);
          const labels = [...document.querySelectorAll('.quiet-panel h1,.quiet-panel h1 em,.quiet-panel p,.quiet-panel a,.quiet-panel button,.quiet-panel legend,.quiet-panel label,.quiet-panel select,.fragment-count strong,.fragment-count span')];
          const contrast = Math.min(...labels.map(el => {
            const a = luminance(getComputedStyle(el).color), b = luminance(background(el));
            return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
          }));
          return {
            fits: root.scrollWidth <= innerWidth,
            font: Math.min(...labels.map(el => parseFloat(getComputedStyle(el).fontSize))),
            contrast,
            target: Math.min(...[...document.querySelectorAll('a,button,select,.toggle')].filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect().height)),
            startVisible: document.querySelector('#startButton').getBoundingClientRect().bottom <= innerHeight
          };
        });
        assert.ok(measurements.fits, 'horizontal overflow at ' + width + ' with enlarged text ' + enhanced);
        assert.ok(measurements.font >= 20 && measurements.contrast >= 7 && measurements.target >= 56, JSON.stringify(measurements));
        if (!enhanced) assert.ok(measurements.startVisible, 'Start below initial view at ' + width);
        console.log('PASS', width, enhanced ? '200% + spacing' : 'default', measurements);
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await page.locator('#pulseToggle').check();
    await page.locator('#startButton').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'stopButton');
    assert.match(await page.locator('#status').innerText(), /running at 60 BPM/);
    await page.locator('#tapButton').focus();
    await page.keyboard.press('Enter');
    assert.match(await page.locator('#status').innerText(), /Tap received/);
    assert.equal(await page.locator('.beat-ring').evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.locator('#stopButton').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'startButton');
    await page.locator('#continueButton').click();
    assert.match(await page.locator('#status').innerText(), /not a playable level/);
    assert.equal(await page.evaluate(() => document.activeElement.className), 'concept-link');
    const noSound = await browser.newPage();
    await noSound.addInitScript(() => { window.AudioContext = undefined; window.webkitAudioContext = undefined; });
    await noSound.goto(url, { waitUntil: 'domcontentloaded' });
    await noSound.locator('#soundToggle').check();
    await noSound.locator('#startButton').click();
    await noSound.getByRole('status').filter({ hasText: 'Sound unavailable' }).waitFor();
    await noSound.locator('#tapButton').click();
    assert.match(await noSound.locator('#status').innerText(), /Tap received/);
    assert.deepEqual(errors, []);
    console.log('PASS keyboard, textual feedback, reduced motion, focus recovery and completion');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
