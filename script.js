/* Fit Tracker with Strength + Cardio viewer + Rest/Stopwatch/HIIT */
(function() {
  const key = 'fittracker.logs.v3';
  const examples = [
    { keys: ['dumbbell bench press','db bench','dumbbell press'], title: 'Dumbbell Bench Press', text: 'Lie on bench, feet flat. Lower to ~90°; press up. Keep shoulder blades pinched.' },
    { keys: ['resistance band row','band row'], title: 'Resistance Band Row', text: 'Anchor chest height. Pull to ribs; squeeze shoulder blades; keep shoulders down.' },
    { keys: ['kettlebell goblet squat','goblet squat'], title: 'Kettlebell Goblet Squat', text: 'Hold bell at chest. Sit hips back/down; chest tall; knees track over toes.' },
    { keys: ['band external rotation','external rotation'], title: 'Band External Rotation', text: 'Elbow at side 90°. Rotate forearm outward against band; slow control.' },
    { keys: ['dumbbell rdl','romanian deadlift'], title: 'Dumbbell RDL', text: 'Soft knees; hinge hips back with neutral spine; drive hips forward to stand.' },
    { keys: ['bike intervals','bike'], title: 'Bike Intervals', text: 'Warm up 5 min. Then work/rest sets; cool down 5 min.' }
  ];

  const state = { logs: JSON.parse(localStorage.getItem(key) || '[]') };
  const exName = document.getElementById('exName');
  const exWeight = document.getElementById('exWeight');
  const exSets = document.getElementById('exSets');
  const exReps = document.getElementById('exReps');
  const saveBtn = document.getElementById('saveBtn');
  const exportBtn = document.getElementById('exportBtn');
  const todayList = document.getElementById('todayList');
  const exampleBox = document.getElementById('exampleBox');
  const exampleTitle = document.getElementById('exampleTitle');
  const exampleText = document.getElementById('exampleText');

  function findExample(name) {
    if (!name) return null;
    const key = name.toLowerCase().trim();
    for (const ex of examples) { if (ex.keys.some(k => key.includes(k))) return ex; }
    return null;
  }
  function updateExampleUI() {
    const ex = findExample(exName.value);
    if (ex) { exampleTitle.textContent = ex.title + ' — How to'; exampleText.textContent = ex.text; exampleBox.style.display = 'block'; }
    else { exampleBox.style.display = 'none'; }
  }

  function render() {
    const today = new Date().toISOString().slice(0,10);
    const items = state.logs.filter(x => x.date === today).reverse();
    todayList.innerHTML = items.map(item => {
      const title = `${item.name} — ${item.sets}×${item.reps}${item.weight?` @ ${item.weight}lb`:''}`;
      const time = new Date(item.ts).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
      return `<div class="item"><div>${title}<small>${time}</small></div><button class="ghost" data-ts="${item.ts}">Delete</button></div>`;
    }).join('') || '<div class="muted">No strength logs yet today.</div>';
  }

  function save() {
    const name = (exName.value || '').trim();
    const weight = Number(exWeight.value || 0);
    const sets = Number(exSets.value || 0);
    const reps = Number(exReps.value || 0);
    if (!name || !sets || !reps) { alert('Please enter exercise, sets, and reps.'); return; }
    const entry = { ts: Date.now(), date: new Date().toISOString().slice(0,10), name, weight, sets, reps };
    state.logs.push(entry);
    localStorage.setItem(key, JSON.stringify(state.logs));
    try { rest_reset(); rest_start(); } catch(e){}
    exName.value=''; exWeight.value=''; exSets.value=''; exReps.value='';
    updateExampleUI(); render();
  }

  function exportCSV() {
    const header = ['date','time','exercise','weight_lb','sets','reps'];
    const rows = state.logs.map(i => [i.date, new Date(i.ts).toLocaleTimeString(), i.name.replaceAll(',', ';'), i.weight, i.sets, i.reps]);
    const csv = [header, ...rows].map(r => r.join(',')).join('\\n');
    const blob = new Blob([csv], {type: 'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'fit-tracker-strength.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  todayList?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-ts]'); if (!btn) return;
    const ts = Number(btn.dataset.ts);
    const idx = state.logs.findIndex(x => x.ts === ts);
    if (idx >= 0) { state.logs.splice(idx,1); localStorage.setItem(key, JSON.stringify(state.logs)); render(); }
  });
  saveBtn?.addEventListener('click', save);
  exportBtn?.addEventListener('click', exportCSV);
  exName?.addEventListener('input', updateExampleUI);

  // ---- CARDIO viewer ----
  const cardioKey = 'fittracker.cardio.v1';
  const cardioList = document.getElementById('cardioList');
  const exportCardioBtn = document.getElementById('exportCardio');
  function renderCardio() {
    const today = new Date().toISOString().slice(0,10);
    let sessions = []; try { sessions = JSON.parse(localStorage.getItem(cardioKey) || '[]'); } catch(e){ sessions = []; }
    const todays = sessions.filter(s => s.date === today);
    const items = [];
    todays.forEach(s => (s.splits||[]).forEach(sp => {
      items.push(`<div class="item"><div>${s.ride_name || 'Ride'} — ${sp.label} <small>${(sp.duration||0)}s @ ${(sp.power_w||'—')}W / ${(sp.cadence_rpm||'—')}rpm • R ${(sp.resistance||'—')}</small></div></div>`);
    }));
    cardioList.innerHTML = items.join('') || '<div class="muted">No cardio logged yet today.</div>';
  }
  function exportCardioCSV() {
    let sessions = []; try { sessions = JSON.parse(localStorage.getItem(cardioKey) || '[]'); } catch(e){ sessions = []; }
    const header = ['date','time','ride','label','duration_s','power_w','cadence_rpm','resistance'];
    const rows = []; sessions.forEach(s => (s.splits||[]).forEach(sp => rows.push([s.date, new Date(sp.ts||Date.now()).toLocaleTimeString(), s.ride_name||'Ride', sp.label||'', sp.duration||0, sp.power_w||'', sp.cadence_rpm||'', sp.resistance||''])));
    const csv = [header, ...rows].map(r => r.join(',')).join('\\n');
    const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'fit-tracker-cardio.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }
  exportCardioBtn?.addEventListener('click', exportCardioCSV);

  // ---- STOPWATCH ----
  let swRunning = false, swStartTime = 0, swOffset = 0, swRaf;
  function fmtMS(ms) { const t = Math.max(0, ms|0); const m = Math.floor(t/60000); const s = Math.floor((t%60000)/1000); const d = Math.floor((t%1000)/100); return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${d}`; }
  function swTick() { if (!swRunning) return; const elapsed = Date.now() - swStartTime + swOffset; document.getElementById('stopwatchDisplay').textContent = fmtMS(elapsed); swRaf = requestAnimationFrame(swTick); }
  function sw_start() { if (swRunning) return; swRunning = true; swStartTime = Date.now(); swRaf = requestAnimationFrame(swTick); try { navigator.vibrate && navigator.vibrate(20); } catch(e){} }
  function sw_stop() { if (!swRunning) return; swRunning = false; cancelAnimationFrame(swRaf); swOffset += Date.now() - swStartTime; try { navigator.vibrate && navigator.vibrate([10,40,10]); } catch(e){} }
  function sw_reset() { swRunning = false; cancelAnimationFrame(swRaf); swOffset = 0; document.getElementById('stopwatchDisplay').textContent = '00:00.0'; }
  document.getElementById('swStart')?.addEventListener('click', sw_start);
  document.getElementById('swStop')?.addEventListener('click', sw_stop);
  document.getElementById('swReset')?.addEventListener('click', sw_reset);

  // ---- REST TIMER ----
  let restTimer = null, restRemain = 0, restTotal = 0; let audioCtx = null;
  function ensureAudio() { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
  function beep(freq=880, dur=0.16) { try { ensureAudio(); const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(freq, audioCtx.currentTime); g.gain.setValueAtTime(0.0001, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur); o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur + 0.02);} catch(e){} }
  function fmtSec(sec) { sec = Math.max(0, Math.floor(sec)); const m = Math.floor(sec/60); const s = sec%60; return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }
  function updateRestUI() { document.getElementById('restDisplay').textContent = fmtSec(restRemain); const rp = document.getElementById('restProgress'); rp.max = Math.max(1, restTotal); rp.value = (restTotal - restRemain); }
  function restTick() { restRemain -= 1; updateRestUI(); if (restRemain <= 0) { clearInterval(restTimer); restTimer = null; beep(660, 0.2); setTimeout(()=>beep(990,0.25), 180); try { navigator.vibrate && navigator.vibrate([60,60,60]); } catch(e){} } }
  function rest_start() { if (restTimer) return; ensureAudio(); const secs = Number(document.getElementById('restSeconds').value || 0); if (restRemain <= 0) { restRemain = secs; restTotal = secs; } updateRestUI(); restTimer = setInterval(restTick, 1000); beep(520, 0.12); }
  function rest_pause() { if (!restTimer) return; clearInterval(restTimer); restTimer = null; }
  function rest_reset() { if (restTimer) { clearInterval(restTimer); restTimer = null; } restRemain = Number(document.getElementById('restSeconds').value || 0); restTotal = restRemain; updateRestUI(); }
  document.getElementById('restStart')?.addEventListener('click', rest_start);
  document.getElementById('restPause')?.addEventListener('click', rest_pause);
  document.getElementById('restReset')?.addEventListener('click', rest_reset);
  document.getElementById('restSeconds')?.addEventListener('input', rest_reset);

  // ---- HIIT ----
  let hiitTimer = null, hiitRemain = 0, hiitTotal = 1, hiitCurrentRound = 0, hiitIsWork = true;
  function setPhase(isWork, seconds, totalSeconds) { hiitIsWork = isWork; hiitRemain = seconds; hiitTotal = Math.max(1, totalSeconds || seconds); document.getElementById('hiitPhase').textContent = isWork ? 'WORK' : 'REST'; updateHIITUI(); }
  function updateHIITUI() { document.getElementById('hiitDisplay').textContent = fmtSec(hiitRemain); const p = document.getElementById('hiitProgress'); p.max = hiitTotal; p.value = hiitTotal - hiitRemain; }
  function hiitTick() { hiitRemain -= 1; updateHIITUI(); if (hiitRemain <= 0) { if (hiitIsWork) { setPhase(false, Number(document.getElementById('hiitRest').value||0), Number(document.getElementById('hiitRest').value||0)); } else { hiitCurrentRound += 1; if (hiitCurrentRound >= Number(document.getElementById('hiitRounds').value||1)) { clearInterval(hiitTimer); hiitTimer = null; document.getElementById('hiitPhase').textContent = 'Done 🎉'; return; } setPhase(true, Number(document.getElementById('hiitWork').value||0), Number(document.getElementById('hiitWork').value||0)); } } }
  function hiit_start() { if (hiitTimer) return; if (hiitRemain <= 0 || hiitCurrentRound === 0 && document.getElementById('hiitPhase').textContent === 'Ready') { hiitCurrentRound = 0; setPhase(true, Number(document.getElementById('hiitWork').value||0), Number(document.getElementById('hiitWork').value||0)); } hiitTimer = setInterval(hiitTick, 1000); }
  function hiit_pause() { if (!hiitTimer) return; clearInterval(hiitTimer); hiitTimer = null; }
  function hiit_reset() { if (hiitTimer) { clearInterval(hiitTimer); hiitTimer = null; } hiitCurrentRound = 0; document.getElementById('hiitPhase').textContent = 'Ready'; hiitRemain = 0; hiitTotal = 1; updateHIITUI(); }
  document.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => { const [w,r,n] = btn.dataset.preset.split(',').map(Number); document.getElementById('hiitWork').value=w; document.getElementById('hiitRest').value=r; document.getElementById('hiitRounds').value=n; hiit_reset(); }));
  document.getElementById('hiitStart')?.addEventListener('click', hiit_start);
  document.getElementById('hiitPause')?.addEventListener('click', hiit_pause);
  document.getElementById('hiitReset')?.addEventListener('click', hiit_reset);

  // ---- PWA SW ----
  if ('serviceWorker' in navigator) { window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js')); }

  // Init
  updateExampleUI(); render(); renderCardio(); rest_reset();
})();