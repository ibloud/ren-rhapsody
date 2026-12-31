// State-machine regression without a browser. Does not establish real rendering or audio playback.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ids=['rhythm-start','rhythm-untimed','rhythm-tap','rhythm-pause','rhythm-reset','rhythm-sound','rhythm-cue','rhythm-status','rhythm-result','rhythm-audio','full-audio'];
let now=0, callbacks=new Map(), active=null, next=0;
class Control extends EventTarget {
 constructor(){super();this.disabled=false;this.checked=false;this.textContent='';this.paused=true;this.currentTime=0;}
 click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
 focus(){active=this;}
 play(){this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
}
const dom=Object.fromEntries(ids.map(id=>[id,new Control()]));
const get=id=>dom['rhythm-'+id],doc=new EventTarget(),win=new EventTarget();doc.getElementById=id=>dom[id];doc.hidden=false;
const ctx={document:doc,window:win,performance:{now:()=>now},requestAnimationFrame:fn=>{callbacks.set(++next,fn);return next;},cancelAnimationFrame:i=>callbacks.delete(i)};
const step=ms=>{now+=ms;const tasks=[...callbacks.values()];callbacks.clear();for(const fn of tasks)fn();};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../quiet-beat/space-between.js'),'utf8'),ctx);
(async()=>{
 get('untimed').click();assert.strictEqual(active,get('tap'));
 for(let i=0;i<16;i++)get('tap').click();
 assert.match(get('result').textContent,/16 taps/);
 get('start').click();step(937.5);get('tap').click();get('tap').click();
 get('pause').click();assert.match(get('status').textContent,/paused/);step(5000);
 get('pause').click();step(1875);get('tap').click();step(30000);
 assert.match(get('result').textContent,/2 of 16 cues met; 3 taps/);
 get('reset').click();assert.match(get('result').textContent,/No completed run/);
 get('sound').checked=true;get('start').click();await Promise.resolve();assert.equal(get('audio').paused,false);
 get('audio').currentTime=.9375;step(100);get('tap').click();
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(get('audio').paused,true);
 get('reset').click();assert.equal(get('tap').disabled,true);
 console.log('PASS: timed/untimed, duplicate taps, pause/resume, reset, simulated media and visibility handling.');
})().catch(e=>{console.error(e);process.exitCode=1});
