'use strict';
/* OCHAGWU Focus Timer — UI. Author: Isaac Ochagwu Ijachi. Offline, on-device only. */
(function () {
  var C = window.FocusCore;
  var KEY = 'ochagwuFocusTimerV1';
  var PHASES = {
    focus: { label: 'Focus', colour: '#2fbf71', ready: 'Ready to focus', running: 'Focusing…' },
    short: { label: 'Short break', colour: '#38b6d3', ready: 'Time for a short break', running: 'Resting…' },
    long:  { label: 'Long break', colour: '#9b7ede', ready: 'Time for a long break', running: 'Recharging…' }
  };

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        settings: C.clampSettings(raw.settings),
        history: raw.history || {},
        totalFocusMin: Number(raw.totalFocusMin) || 0,
        task: raw.task || ''
      };
    } catch (e) {
      return { settings: C.clampSettings(), history: {}, totalFocusMin: 0, task: '' };
    }
  }
  var state = load();
  var phase = 'focus', completedInCycle = 0;
  var totalSec = C.phaseMinutes(phase, state.settings) * 60;
  var remainingSec = totalSec, timerId = null, endAt = 0, running = false;

  var $ = function (id) { return document.getElementById(id); };
  var clockEl = $('clock'), labelEl = $('phase-label'), ringEl = $('ring-fg');
  var startBtn = $('btn-start'), statusEl = $('status'), taskEl = $('task');
  var CIRC = 653.45;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function beep(times) {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      for (var i = 0; i < times; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.type = 'sine';
        g.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.35 + 0.3);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.35); o.stop(ctx.currentTime + i * 0.35 + 0.32);
      }
    } catch (e) { /* sound is best-effort */ }
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
  }

  function render() {
    clockEl.textContent = C.formatClock(remainingSec);
    document.title = C.formatClock(remainingSec) + ' · ' + PHASES[phase].label +
      ' — OCHAGWU Focus Timer';
    ringEl.style.stroke = PHASES[phase].colour;
    ringEl.style.strokeDashoffset =
      String(CIRC * (1 - C.progressFraction(remainingSec, totalSec)));
    labelEl.textContent = running ? PHASES[phase].running : PHASES[phase].ready;
    ['focus', 'short', 'long'].forEach(function (p) {
      $('mode-' + p).setAttribute('aria-selected', p === phase ? 'true' : 'false');
    });
    var dots = '';
    for (var i = 0; i < state.settings.cyclesBeforeLong; i++) {
      dots += i < completedInCycle ? '●' : '○';
    }
    $('cycle-dots').textContent = dots;
    startBtn.textContent = running ? '⏸ Pause'
      : (remainingSec < totalSec ? '▶ Resume' : '▶ Start ' + PHASES[phase].label.toLowerCase());

    var today = C.dateKey(new Date());
    var sum = C.summarize(state.history, today, state.settings);
    $('stat-today').textContent = sum.today;
    $('stat-streak').textContent = sum.streak;
    $('stat-minutes').textContent = state.totalFocusMin;
    $('stat-goal').textContent = sum.today + '/' + sum.goal;
    $('goal-fill').style.width = (sum.goalFraction * 100) + '%';
    var grid = $('grid'); grid.innerHTML = '';
    C.lastNDays(state.history, today, 28).forEach(function (d) {
      var cell = document.createElement('div');
      var lvl = d.sessions === 0 ? 0 : d.sessions === 1 ? 1
        : d.sessions <= 3 ? 2 : d.sessions <= 6 ? 3 : 4;
      cell.className = 'cell' + (lvl ? ' l' + lvl : '');
      cell.title = d.key + ': ' + d.sessions + ' session(s)';
      cell.setAttribute('aria-label', cell.title);
      grid.appendChild(cell);
    });
  }

  function setPhase(next, completed) {
    phase = next; completedInCycle = completed;
    totalSec = C.phaseMinutes(phase, state.settings) * 60;
    remainingSec = totalSec; stopTimer(); render();
  }
  function stopTimer() {
    running = false;
    if (timerId) { clearInterval(timerId); timerId = null; }
  }
  function finishPhase(counted) {
    stopTimer();
    if (phase === 'focus' && counted) {
      completedInCycle += 1;
      state.history = C.recordSession(state.history, C.dateKey(new Date()));
      state.totalFocusMin += state.settings.focusMin;
      save();
      statusEl.textContent = '🎉 Focus session complete — well done' +
        (taskEl.value.trim() ? ' on “' + taskEl.value.trim() + '”' : '') + '!';
    } else if (phase !== 'focus') {
      statusEl.textContent = 'Break over — ready for the next round? 💪';
    }
    beep(phase === 'focus' ? 3 : 2);
    var nxt = C.nextPhase(phase, completedInCycle, state.settings);
    setPhase(nxt.phase, nxt.completedInCycle);
  }
  function tick() {
    remainingSec = Math.max(0, (endAt - Date.now()) / 1000);
    if (remainingSec <= 0) { finishPhase(true); return; }
    render();
  }
  startBtn.addEventListener('click', function () {
    if (running) {
      remainingSec = Math.max(0, (endAt - Date.now()) / 1000);
      stopTimer(); statusEl.textContent = 'Paused. Your streak is safe — resume when ready.';
    } else {
      endAt = Date.now() + remainingSec * 1000;
      running = true; timerId = setInterval(tick, 250);
      statusEl.textContent = '';
    }
    render();
  });
  $('btn-skip').addEventListener('click', function () {
    statusEl.textContent = 'Skipped — no session counted.';
    var nxt = C.nextPhase(phase,
      phase === 'focus' ? completedInCycle + 1 : completedInCycle, state.settings);
    /* Skipping a focus round still advances the cycle, but is never
       recorded in history or streaks. */
    setPhase(nxt.phase, nxt.completedInCycle);
  });
  $('btn-reset').addEventListener('click', function () {
    setPhase(phase, completedInCycle);
    statusEl.textContent = 'Timer reset.';
  });
  ['focus', 'short', 'long'].forEach(function (p) {
    $('mode-' + p).addEventListener('click', function () {
      setPhase(p, p === 'focus' ? completedInCycle : completedInCycle);
    });
  });
  taskEl.value = state.task;
  taskEl.addEventListener('input', function () { state.task = taskEl.value; save(); });

  function fillSettings() {
    $('set-focus').value = state.settings.focusMin;
    $('set-short').value = state.settings.shortMin;
    $('set-long').value = state.settings.longMin;
    $('set-cycles').value = state.settings.cyclesBeforeLong;
    $('set-goal').value = state.settings.dailyGoal;
  }
  $('btn-save-settings').addEventListener('click', function () {
    state.settings = C.clampSettings({
      focusMin: $('set-focus').value, shortMin: $('set-short').value,
      longMin: $('set-long').value, cyclesBeforeLong: $('set-cycles').value,
      dailyGoal: $('set-goal').value
    });
    save(); fillSettings();
    setPhase(phase, Math.min(completedInCycle, state.settings.cyclesBeforeLong));
    statusEl.textContent = '⚙️ Settings saved on this device.';
  });

  fillSettings();
  render();
})();
