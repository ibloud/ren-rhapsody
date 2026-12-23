(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const lights = $('lights');
  let count = null;
  try {
    const record = JSON.parse(sessionStorage.getItem('ren-journey-v1') || 'null');
    if (record?.version === 1 && record.total === 5 && Number.isInteger(record.fragments) && record.fragments >= 0 && record.fragments <= 5) count = record.fragments;
  } catch (_) { /* Standalone use does not require browser storage. */ }
  if (count !== null) {
    $('fragmentCount').textContent = count + ' of 5 fragments carried forward';
    $('fragmentDetail').textContent = 'Collecting every fragment isn’t required.';
  }
  for (let i = 0; i < 5; i++) {
    const light = document.createElement('span');
    light.className = i < count ? 'light collected' : 'light';
    lights.append(light);
  }

  const start = $('startButton'), stop = $('stopButton'), tempo = $('tempo');
  const sound = $('soundToggle'), visual = $('pulseToggle'), status = $('status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer = null, audio = null, running = false, generation = 0;
  const setStatus = (text) => { if (status.textContent !== text) status.textContent = text; };
  function clearPulse() { document.body.classList.remove('beating'); }
  function pulse() {
    clearPulse();
    if (!visual.checked || reducedMotion.matches) return;
    void document.body.offsetWidth;
    document.body.classList.add('beating');
  }
  function tone() {
    if (!sound.checked || !audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.frequency.value = 220;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.035, now + .01);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .18);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now); oscillator.stop(now + .2);
  }
  function schedule() {
    clearInterval(timer);
    const beat = () => { pulse(); tone(); };
    beat();
    timer = setInterval(beat, 60000 / Number(tempo.value));
  }
  const runningLabel = () => 'Beat running at ' + tempo.value + ' BPM.';
  async function enableSound() {
    const token = ++generation;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('Audio is unavailable');
      audio ||= new AC();
      await audio.resume();
      if (!running || !sound.checked || token !== generation) return;
      if (audio.state !== 'running') throw new Error('Audio is unavailable');
      tone();
      setStatus(runningLabel() + ' Soft tone on.');
    } catch (_) {
      if (running && token === generation) {
        sound.checked = false;
        setStatus(runningLabel() + ' Sound unavailable. You can keep tapping or finish without sound.');
      }
    }
  }
  function stopBeat(text) {
    ++generation;
    running = false;
    clearInterval(timer); timer = null;
    audio?.suspend().catch(() => {});
    clearPulse();
    start.disabled = false; stop.disabled = true;
    setStatus(text);
  }
  document.getElementById('signal-practice').addEventListener('home-signal-practice', () => { if (running) stopBeat('Regular beat stopped for the Home signal.'); });
  start.addEventListener('click', () => {
    window.dispatchEvent(new Event('quiet-beat-started'));
    running = true;
    stop.disabled = false;
    stop.focus();
    start.disabled = true;
    setStatus(runningLabel());
    schedule();
    if (sound.checked) void enableSound();
  });
  stop.addEventListener('click', () => { stopBeat('Beat stopped. Start again or finish whenever you’re ready.'); start.focus(); });
  tempo.addEventListener('change', () => {
    if (running) { schedule(); setStatus(runningLabel()); }
    else setStatus('Tempo set to ' + tempo.value + ' BPM. Beat off.');
  });
  sound.addEventListener('change', () => {
    if (!running) return;
    if (sound.checked) void enableSound();
    else { ++generation; audio?.suspend().catch(() => {}); setStatus(runningLabel() + ' Soft tone off.'); }
  });
  visual.addEventListener('change', () => {
    clearPulse();
    if (visual.checked && reducedMotion.matches) setStatus('Visual motion stays off because your device requests reduced motion.');
  });
  reducedMotion.addEventListener('change', clearPulse);
  $('tapButton').addEventListener('click', () => {
    pulse();
    setStatus((running ? runningLabel() + ' ' : '') + 'Tap received. There is no score or timing requirement.');
  });
  $('continueButton').addEventListener('click', () => {
    document.getElementById('signal-practice').open = false;
    stopBeat('Quiet Beat complete. Mind’s Theater is a design outline, not a playable level.');
    document.querySelector('.concept-link').focus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stopBeat('Beat stopped while you were away. Start again when ready.');
  });
  window.addEventListener('pagehide', () => { if (running) stopBeat('Beat off.'); });
})();
