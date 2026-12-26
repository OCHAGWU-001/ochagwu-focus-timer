'use strict';
/* OCHAGWU Focus Timer — core logic (pure, testable in Node and browser).
   Author: Isaac Ochagwu Ijachi. Original code, MIT licence (see README). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FocusCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var DEFAULT_SETTINGS = {
    focusMin: 25, shortMin: 5, longMin: 15,
    cyclesBeforeLong: 4, dailyGoal: 8
  };
  var LIMITS = {
    focusMin: [1, 180], shortMin: [1, 60], longMin: [1, 90],
    cyclesBeforeLong: [2, 12], dailyGoal: [1, 24]
  };

  function clampSettings(input) {
    var out = {}, src = input || {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      var v = Number(src[k]);
      if (!isFinite(v)) v = DEFAULT_SETTINGS[k];
      v = Math.round(v);
      out[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v));
    });
    return out;
  }

  function phaseMinutes(phase, settings) {
    var s = clampSettings(settings);
    if (phase === 'focus') return s.focusMin;
    if (phase === 'short') return s.shortMin;
    if (phase === 'long') return s.longMin;
    throw new Error('Unknown phase: ' + phase);
  }

  /* After a phase finishes, what comes next?
     completedInCycle = focus sessions finished in the current cycle
     INCLUDING the one that just ended (when phase === 'focus'). */
  function nextPhase(phase, completedInCycle, settings) {
    var s = clampSettings(settings);
    // Sanitise like stored history: a NaN/negative/fractional count from
    // corrupted state used to pass through, so NaN >= cyclesBeforeLong was
    // always false and the long break never came.
    var done = sessionCount(completedInCycle);
    if (phase === 'short' || phase === 'long') {
      return { phase: 'focus', completedInCycle: phase === 'long' ? 0 : done };
    }
    if (phase === 'focus') {
      if (done >= s.cyclesBeforeLong) {
        return { phase: 'long', completedInCycle: done };
      }
      return { phase: 'short', completedInCycle: done };
    }
    throw new Error('Unknown phase: ' + phase);
  }

  function formatClock(totalSeconds) {
    var raw = Number(totalSeconds);
    var sec = Math.max(0, Math.ceil(isFinite(raw) ? raw : 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = h > 0 ? String(m).padStart(2, '0') : String(m);
    var ss = String(s).padStart(2, '0');
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function progressFraction(remainingSeconds, totalSeconds) {
    if (!(totalSeconds > 0) || !isFinite(totalSeconds)) return 0;
    if (!isFinite(remainingSeconds)) return remainingSeconds > 0 ? 0 : 1;
    var f = 1 - remainingSeconds / totalSeconds;
    return Math.min(1, Math.max(0, f));
  }

  function dateKey(date) {
    var d = date instanceof Date ? date : new Date(date);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function shiftKey(key, deltaDays) {
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] + deltaDays);
    return dateKey(d);
  }

  /* Stored history can be corrupted or hand-edited (strings, NaN, negative
     or fractional counts). Sanitise every count before use so summaries
     stay numeric instead of concatenating strings or turning into NaN. */
  function sessionCount(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  /* history: { 'YYYY-MM-DD': completedFocusSessions }.
     Streak counts consecutive days with >=1 session ending today, or
     ending yesterday if today has none yet (streak not yet broken). */
  function computeStreak(history, todayKey) {
    var h = history || {};
    var cursor = sessionCount(h[todayKey]) > 0 ? todayKey : shiftKey(todayKey, -1);
    var streak = 0;
    while (sessionCount(h[cursor]) > 0) { streak++; cursor = shiftKey(cursor, -1); }
    return streak;
  }

  function lastNDays(history, todayKey, n) {
    var h = history || {}, out = [];
    for (var i = n - 1; i >= 0; i--) {
      var k = shiftKey(todayKey, -i);
      out.push({ key: k, sessions: sessionCount(h[k]) });
    }
    return out;
  }

  function summarize(history, todayKey, settings) {
    var h = history || {}, s = clampSettings(settings);
    var total = Object.keys(h).reduce(function (a, k) { return a + sessionCount(h[k]); }, 0);
    var today = sessionCount(h[todayKey]);
    var week = lastNDays(h, todayKey, 7)
      .reduce(function (a, d) { return a + d.sessions; }, 0);
    return {
      today: today, week: week, total: total,
      streak: computeStreak(h, todayKey),
      goal: s.dailyGoal,
      goalMet: today >= s.dailyGoal,
      goalFraction: Math.min(1, today / s.dailyGoal)
    };
  }

  function recordSession(history, key) {
    var out = Object.assign({}, history || {});
    out[key] = sessionCount(out[key]) + 1;
    return out;
  }

  return {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS, LIMITS: LIMITS,
    clampSettings: clampSettings, phaseMinutes: phaseMinutes,
    nextPhase: nextPhase, formatClock: formatClock,
    progressFraction: progressFraction, dateKey: dateKey,
    shiftKey: shiftKey, computeStreak: computeStreak,
    lastNDays: lastNDays, summarize: summarize, recordSession: recordSession
  };
});
