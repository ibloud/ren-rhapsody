(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const start=$('rhythm-start'), untimed=$('rhythm-untimed'), tap=$('rhythm-tap'), pause=$('rhythm-pause'), reset=$('rhythm-reset');
  const sound=$('rhythm-sound'), cue=$('rhythm-cue'), status=$('rhythm-status'), result=$('rhythm-result'), audio=$('rhythm-audio'), full=$('full-audio');
  // Authored 64 BPM grid: 1-beat pre-roll, then one cue every two beats.
  const bpm=64, beat=60/bpm, offset=0, duration=30, targets=Array.from({length:16},(_,i)=>beat+2*beat*i);
  let mode='idle', running=false, preparing=false, begin=0, elapsed=0, raf=0, generation=0, hits=new Set(), taps=0;
  const tell = text => { if(status.textContent!==text)status.textContent=text; };
  function controls() {
    start.disabled=running||preparing; untimed.disabled=running||preparing;
    tap.disabled=!running; pause.disabled=(!running&&!preparing);
    sound.disabled=mode==='timed' && (running||preparing);
  }
  function stopClock(){cancelAnimationFrame(raf);audio.pause();running=false;preparing=false;controls();}
  function time(){return sound.checked ? Math.max(0,audio.currentTime-offset) : elapsed+(performance.now()-begin)/1000;}
  function finish(){
    stopClock();
    const msg=mode==='untimed' ? 'Untimed practice complete: 16 taps.' : 'Timed practice complete: '+hits.size+' of 16 cues met; '+taps+' taps. No failure.';
    cue.textContent='Complete';tell(msg);result.textContent=msg;mode='idle';controls();start.focus();
  }
  function frame(){
    if(!running||mode!=='timed')return;
    const now=time(); if(now>=duration){finish();return;}
    const next=targets.findIndex(t=>t>=now-.3);
    const hitWindow=next>=0&&Math.abs(now-targets[next])<=.3;
    cue.textContent=next<0?'Finish':hitWindow?'Tap now · '+(next+1)+' of 16':'Cue '+(next+1)+' of 16 · ready';
    // No per-frame live-region messages; cue number changes only at beat boundaries.
    if(next>=0 && hitWindow && !hits.has(next)) tell('Cue '+(next+1)+' of 16.');
    raf=requestAnimationFrame(frame);
  }
  async function commence(timed) {
    generation++; const token=generation;
    full.pause();pause.textContent='Pause';mode=timed?'timed':'untimed'; running=false; preparing=timed&&sound.checked; elapsed=0;taps=0;hits.clear();result.textContent='Run in progress.';
    controls();
    if(preparing) {
      tell('Loading audio. You may pause or reset.');
      try {
        audio.volume=.65; audio.currentTime=offset;
        await audio.play();
        if(generation!==token){audio.pause();return;}
      } catch (_) {
        if(generation!==token)return;
        audio.pause();sound.checked=false;tell('Audio unavailable; continuing in silent mode.');
      }
    }
    preparing=false;begin=performance.now();running=true;controls();tap.focus();
    if(timed){tell('Timed practice started. First cue follows the count-in.');frame();}
    else {cue.textContent='Tap 1 of 16';tell('Untimed practice started. Tap at your pace.');}
  }
  start.addEventListener('click',()=>void commence(true));
  untimed.addEventListener('click',()=>void commence(false));
  tap.addEventListener('click',()=>{
    if(!running)return;taps++;
    if(mode==='untimed'){
      if(taps>=16){finish();return;}
      cue.textContent='Tap '+(taps+1)+' of 16';tell('Tap '+taps+' of 16 received.');return;
    }
    const now=time();const i=targets.findIndex(t=>Math.abs(t-now)<=.3);
    if(i>=0&&!hits.has(i)){hits.add(i);tell('Cue '+(i+1)+' received.');}
    else tell('Tap received. Continue at your own pace.');
  });
  function hold(){
    if(!running&&!preparing)return;
    generation++;
    if(mode==='timed'&&running)elapsed=time();
    stopClock();cue.textContent='Paused';tell('Practice paused. Resume or reset.');
    pause.textContent='Resume';pause.disabled=false;start.disabled=true;untimed.disabled=true;sound.disabled=true;
  }
  pause.addEventListener('click',async()=>{
    if(running||preparing){hold();return;}
    if(mode==='idle')return;
    const token=++generation;pause.disabled=true;
    if(mode==='timed'&&sound.checked) {
      try {audio.currentTime=offset+elapsed;await audio.play();}
      catch(_){sound.checked=false;}
      if(generation!==token){audio.pause();return;}
    }
    begin=performance.now();running=true;pause.textContent='Pause';controls();tap.focus();tell('Practice resumed.');
    if(mode==='timed')frame();
  });
  reset.addEventListener('click',()=>{
    generation++;stopClock();mode='idle';elapsed=0;taps=0;hits.clear();pause.textContent='Pause';controls();
    cue.textContent='Ready';tell('Practice reset. Choose a mode.');result.textContent='No completed run.';start.focus();
  });
  full.addEventListener('play',()=>{if(running||preparing)hold();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hold();full.pause();}});
  window.addEventListener('pagehide',()=>{generation++;stopClock();full.pause();});
})();
