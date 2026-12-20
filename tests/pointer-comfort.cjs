const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.RHAPSODY_TEST_URL || 'http://127.0.0.1:8041';

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:320,height:850},reducedMotion:'reduce'});
    await page.goto(root + '/play/');
    await page.addStyleTag({content:'html:root{font-size:200%}'});
    const start = page.getByRole('button',{name:'Start with one pointer'});
    await start.focus();
    assert.ok(await start.evaluate(e=>parseFloat(getComputedStyle(e).outlineWidth) >= 3));
    await page.keyboard.press('Enter');
    const left = page.getByRole('button',{name:'Move left',exact:true});
    const right = page.getByRole('button',{name:'Move right',exact:true});
    const stop = page.getByRole('button',{name:'Stop movement',exact:true});
    const jump = page.getByRole('button',{name:'Jump',exact:true});
    const boxes = await page.locator('#touchControls button:not([hidden])').evaluateAll(buttons =>
      buttons.map(button => button.getBoundingClientRect().toJSON()));
    assert.equal(boxes.length, 4);
    assert.ok(boxes.every(box => box.width >= 56 && box.height >= 56), JSON.stringify(boxes));
    for (let i=1;i<boxes.length;i++){
      const a=boxes[i-1],b=boxes[i];
      assert.ok(b.y>=a.y+a.height-1||b.x>=a.x+a.width-1,'visual control order/overlap ' + JSON.stringify(boxes));
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await left.focus();
    for (const control of [right, stop, jump]) {
      await page.keyboard.press('Tab');
      assert.equal(await control.evaluate(e=>e===document.activeElement),true);
    }
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#optionsButton').evaluate(e=>e===document.activeElement),true);
    await right.focus();
    await page.keyboard.press('Space');
    assert.equal(await right.getAttribute('aria-pressed'),'true');
    assert.equal(await right.evaluate(e=>e===document.activeElement),true);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await right.getAttribute('aria-pressed'),'false');
    assert.equal(await stop.evaluate(e=>e===document.activeElement),true);
    await right.click();
    await page.locator('#optionsButton').focus();
    assert.equal(await right.getAttribute('aria-pressed'),'false');
    console.log('PASS: 320px / 200% text, target sizes, visible focus, Tab order, native keyboard clicks and safe stop.');

    const pointer = await browser.newPage({viewport:{width:1024,height:900},reducedMotion:'reduce'});
    await pointer.goto(root + '/play/');
    await pointer.getByRole('button',{name:'Start with one pointer'}).click();
    const go = pointer.getByRole('button',{name:'Move right',exact:true});
    await go.click();
    await pointer.getByRole('button',{name:'Jump',exact:true}).click();
    assert.equal(await go.getAttribute('aria-pressed'),'true','separate Jump should not turn off direction');
    await pointer.getByRole('button',{name:'Stop movement',exact:true}).click();
    assert.equal(await go.getAttribute('aria-pressed'),'false');
    await go.click();
    // Native single primary clicks only. The existing ledge recovery path can carry the rest.
    await pointer.locator('#endOverlay').waitFor({state:'visible',timeout:28000});
    assert.equal(await pointer.locator('#endFragments').innerText(),'5 / 5');
    assert.equal(await pointer.locator('#endBeats').innerText(),'assist');
    console.log('PASS: primary-click-only assisted start, move, jump, stop, resume movement and 5/5 ending.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
