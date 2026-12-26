'use strict';
const assert = require('node:assert');
const C = require('../focus-core.js');
let n = 0; const t = fn => { fn(); n++; };

t(() => assert.deepStrictEqual(C.clampSettings(), C.DEFAULT_SETTINGS));
t(() => assert.strictEqual(C.clampSettings({ focusMin: 999 }).focusMin, 180));
t(() => assert.strictEqual(C.clampSettings({ focusMin: 0 }).focusMin, 1));
t(() => assert.strictEqual(C.clampSettings({ focusMin: 'x' }).focusMin, 25));
t(() => assert.strictEqual(C.phaseMinutes('focus'), 25));
t(() => assert.strictEqual(C.phaseMinutes('short', { shortMin: 10 }), 10));
t(() => assert.throws(() => C.phaseMinutes('nope')));
t(() => assert.deepStrictEqual(C.nextPhase('focus', 1), { phase: 'short', completedInCycle: 1 }));
t(() => assert.deepStrictEqual(C.nextPhase('focus', 4), { phase: 'long', completedInCycle: 4 }));
t(() => assert.deepStrictEqual(C.nextPhase('short', 2), { phase: 'focus', completedInCycle: 2 }));
t(() => assert.deepStrictEqual(C.nextPhase('long', 4), { phase: 'focus', completedInCycle: 0 }));
t(() => assert.strictEqual(C.formatClock(1500), '25:00'));
t(() => assert.strictEqual(C.formatClock(61), '1:01'));
t(() => assert.strictEqual(C.formatClock(0), '0:00'));
t(() => assert.strictEqual(C.formatClock(3661), '1:01:01'));
t(() => assert.strictEqual(C.formatClock(-5), '0:00'));
t(() => assert.strictEqual(C.progressFraction(750, 1500), 0.5));
t(() => assert.strictEqual(C.progressFraction(0, 0), 0));
t(() => assert.strictEqual(C.dateKey(new Date(2026, 11, 22)), '2026-12-22'));
t(() => assert.strictEqual(C.shiftKey('2026-12-22', -1), '2026-12-21'));
t(() => assert.strictEqual(C.shiftKey('2027-01-01', -1), '2026-12-31'));
t(() => { // streak ending today
  const h = { '2026-12-20': 2, '2026-12-21': 1, '2026-12-22': 3 };
  assert.strictEqual(C.computeStreak(h, '2026-12-22'), 3);
});
t(() => { // streak alive via yesterday, today not started
  const h = { '2026-12-20': 2, '2026-12-21': 1 };
  assert.strictEqual(C.computeStreak(h, '2026-12-22'), 2);
});
t(() => { // broken streak
  const h = { '2026-12-19': 5 };
  assert.strictEqual(C.computeStreak(h, '2026-12-22'), 0);
});
t(() => {
  const days = C.lastNDays({ '2026-12-22': 4 }, '2026-12-22', 7);
  assert.strictEqual(days.length, 7);
  assert.strictEqual(days[6].sessions, 4);
  assert.strictEqual(days[0].key, '2026-12-16');
});
t(() => {
  const s = C.summarize({ '2026-12-22': 8, '2026-12-21': 2 }, '2026-12-22');
  assert.strictEqual(s.today, 8); assert.strictEqual(s.week, 10);
  assert.strictEqual(s.total, 10); assert.strictEqual(s.goalMet, true);
  assert.strictEqual(s.streak, 2);
});
t(() => {
  const h = C.recordSession({ '2026-12-22': 1 }, '2026-12-22');
  assert.strictEqual(h['2026-12-22'], 2);
});
t(() => assert.strictEqual(C.formatClock(Infinity), '0:00'));
t(() => assert.strictEqual(C.formatClock(NaN), '0:00'));
t(() => assert.strictEqual(C.formatClock('90'), '1:30'));
t(() => assert.strictEqual(C.progressFraction(NaN, 100), 1));
t(() => assert.strictEqual(C.progressFraction(Infinity, 100), 0));
t(() => assert.strictEqual(C.progressFraction(50, Infinity), 0));
t(() => assert.strictEqual(C.progressFraction(150, 100), 0)); // over-remaining clamps
t(() => assert.strictEqual(C.progressFraction(-10, 100), 1)); // overtime clamps
t(() => { // corrupted stored history must not break summaries
  const s = C.summarize(
    { '2026-12-22': '2', '2026-12-21': NaN, '2026-12-20': -3, '2026-12-19': 1.9 },
    '2026-12-22');
  assert.strictEqual(s.today, 2);
  assert.strictEqual(s.total, 3); // 2 + 0 + 0 + floor(1.9)
  assert.strictEqual(s.week, 3);
  assert.strictEqual(s.streak, 1); // NaN yesterday breaks it, no NaN leak
  assert.strictEqual(typeof s.goalFraction, 'number');
});
t(() => assert.strictEqual(C.recordSession({ '2026-12-22': '2' }, '2026-12-22')['2026-12-22'], 3));
t(() => assert.strictEqual(C.recordSession({ '2026-12-22': NaN }, '2026-12-22')['2026-12-22'], 1));
t(() => assert.strictEqual(
  C.lastNDays({ '2026-12-22': '4' }, '2026-12-22', 1)[0].sessions, 4));
// corrupted cycle count must not block the long break forever (26 Dec 2026)
t(() => assert.deepStrictEqual(C.nextPhase('focus', NaN), { phase: 'short', completedInCycle: 0 }));
t(() => assert.deepStrictEqual(C.nextPhase('short', NaN), { phase: 'focus', completedInCycle: 0 }));
t(() => assert.deepStrictEqual(C.nextPhase('focus', -2), { phase: 'short', completedInCycle: 0 }));
t(() => assert.deepStrictEqual(C.nextPhase('focus', 2.9), { phase: 'short', completedInCycle: 2 }));
t(() => assert.deepStrictEqual(C.nextPhase('focus', '4'), { phase: 'long', completedInCycle: 4 }));
console.log(`All ${n} tests passed.`);
