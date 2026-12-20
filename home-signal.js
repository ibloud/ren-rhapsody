/* Original synthesized exercise; same pitch map as the optional Play It Forward signal. */
(() => {
  'use strict';
  const signs = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const pitches = sign => [0, 3, 7].map(interval => 196 * 2 ** ((sign + interval) / 12));
  const spacing = house => .73 + (house - 1) * .055;
  function fill(select, options) {
    options.forEach(([label, value]) => select.add(new Option(label, value)));
  }
  function marker(root) {
    const lights = [...root.querySelectorAll('.home-lantern')];
    return index => lights.forEach((light, i) => {
      if (i === index) light.dataset.lit = '';
      else delete light.dataset.lit;
    });
  }
  window.HomeSignal = { pitches, marker, fillSigns: select => fill(select, signs.map((s, i) => [s, String(i)])) };

  const practice = document.getElementById('signal-practice');
  if (!practice) return;
  const sign = document.getElementById('practice-sign');
  const house = document.getElementById('practice-house');
  const sound = document.getElementById('practice-sound');
  const status = document.getElementById('practice-status');
  const mark = marker(practice);
  window.HomeSignal.fillSigns(sign);
  fill(house, Array.from({ length: 12 }, (_, i) => [String(i + 1), String(i + 1)]));
  sign.value = '9'; house.value = '4';
  let step = 0, timers = [], audio = null, token = 0;
  function reset(message) {
    token++;
    timers.forEach(clearTimeout); timers = [];
    if (audio) { audio.close().catch(() => {}); audio = null; }
    step = 0;
    mark(-1);
    status.textContent = message;
  }
  function light(index, frequency, canSound) {
    mark(index);
    status.textContent = 'Lantern ' + (index + 1) + ' of 3. ' + frequency.toFixed(1) + ' Hz' + (canSound ? '.' : ' reference; sound off or unavailable.');
  }
  function note(context, time, frequency) {
    const o = context.createOscillator(), g = context.createGain();
    o.frequency.value = frequency;
    g.gain.setValueAtTime(.0001, time);
    g.gain.exponentialRampToValueAtTime(.055, time + .065);
    g.gain.exponentialRampToValueAtTime(.0001, time + .53);
    o.connect(g); g.connect(context.destination);
    o.start(time); o.stop(time + .54);
  }
  async function play(fullPhrase) {
    const index = step;
    reset('Preparing signal.');
    const request = token;
    const notes = pitches(Number(sign.value));
    // A signal run and the ordinary metronome never compete.
    practice.dispatchEvent(new Event('home-signal-practice'));
    let context;
    if (sound.checked) {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (Audio) {
          audio = context = new Audio();
          await context.resume();
        }
      } catch (_) { /* The lanterns and text remain usable without audio. */ }
    }
    if (request !== token) return;
    const canSound = context?.state === 'running';
    const gap = spacing(Number(house.value));
    const first = fullPhrase ? 0 : index;
    const indexes = fullPhrase ? [0, 1, 2] : [index];
    for (const i of indexes) {
      const delay = (i - first) * gap;
      if (canSound) note(context, context.currentTime + delay, notes[i]);
      if (i === first) light(i, notes[i], canSound);
      else timers.push(setTimeout(() => light(i, notes[i], canSound), delay * 1000));
    }
    if (!fullPhrase) step = (index + 1) % 3;
    timers.push(setTimeout(() => {
      if (audio) { audio.close().catch(() => {}); audio = null; }
      if (fullPhrase) status.textContent = 'Three lanterns complete. Repeat, or tap at your own pace.';
    }, ((indexes.length - 1) * gap + .63) * 1000));
  }
  document.getElementById('practice-play').addEventListener('click', () => void play(true));
  document.getElementById('practice-tap').addEventListener('click', () => void play(false));
  document.getElementById('practice-stop').addEventListener('click', () => reset('Signal stopped.'));
  [sign, house, sound].forEach(field => field.addEventListener('change', () => reset('Signal ready.')));
  practice.addEventListener('toggle', () => {
    if (!practice.open) { reset('Signal off.'); sign.value = '9'; house.value = '4'; sound.checked = false; }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset('Signal stopped while you were away.'); });
  window.addEventListener('pagehide', () => reset('Signal off.'));
  window.addEventListener('quiet-beat-started', () => reset('Signal off. The regular beat is separate.'));
  function openLinkedPractice() { if (location.hash === '#signal-practice') practice.open = true; }
  openLinkedPractice();
  window.addEventListener('hashchange', openLinkedPractice);
})();
