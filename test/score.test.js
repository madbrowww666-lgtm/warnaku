/*
 * WarnaKu score-engine unit tests (plain Node, no dependencies).
 * Run: node app/test/score.test.js
 */
'use strict';
const path = require('path');
const C = require(path.join(__dirname, '..', 'color.js'));

let failures = 0;
function check(name, cond, detail) {
  if (cond) {
    console.log('PASS  ' + name);
  } else {
    failures++;
    console.log('FAIL  ' + name + (detail ? ' — ' + detail : ''));
  }
}

/* 1. Determinism: 50 identical runs must produce identical results. */
const first = C.scorePair('#C0392B', '#1E8449');
let deterministic = true;
for (let i = 0; i < 50; i++) {
  const r = C.scorePair('#C0392B', '#1E8449');
  if (JSON.stringify(r) !== JSON.stringify(first)) deterministic = false;
}
check('determinism: 50 runs of scorePair identical', deterministic);

/* 2. Identical colors -> CVD-safety collapses to 0 (simulated pair merges). */
const same = C.scorePair('#C0392B', '#C0392B');
check('identical colors: cvdSafety component is 0', same.components.cvdSafety === 0,
  'got ' + same.components.cvdSafety);
check('identical colors: contrast ratio is 1', Math.abs(same.contrastRatio - 1) < 1e-9,
  'got ' + same.contrastRatio);
check('identical colors: verdict is Clashes', same.verdict === 'Clashes', 'got ' + same.verdict);

/* 3. Black vs white -> maximum contrast component (100) and ratio 21. */
const bw = C.scorePair('#000000', '#FFFFFF');
check('black/white: contrast ratio is 21', Math.abs(bw.contrastRatio - 21) < 0.01,
  'got ' + bw.contrastRatio);
check('black/white: contrast component is 100', bw.components.contrast === 100,
  'got ' + bw.components.contrast);
check('black/white: cvdSafety is 100 (maximally distinct under every sim)',
  bw.components.cvdSafety === 100, 'got ' + bw.components.cvdSafety);

/* 4. Score always an integer in 0..100 with a known verdict. */
const pairs = [
  ['#C0392B', '#1E8449'], ['#1F3A5F', '#F4D03F'], ['#FFFFFF', '#FFFFFF'],
  ['#7FB3D5', '#F5B7D0'], ['#111111', '#3A3A3C'], ['#E67E22', '#AF7AC5']
];
let rangeOk = true;
for (const [a, b] of pairs) {
  const r = C.scorePair(a, b);
  if (!Number.isInteger(r.total) || r.total < 0 || r.total > 100) rangeOk = false;
  if (!['Great match', 'Risky', 'Clashes'].includes(r.verdict)) rangeOk = false;
}
check('score range: totals are integers 0..100 with valid verdicts', rangeOk);

/* 5. Classic CVD trap: a confusion-line pair (brown vs olive green — the
 *      muted red/green family that collapses under protanopia) must score
 *      far lower on CVD-safety than a safe pair (navy vs yellow).
 *      Note: vivid red vs vivid green keeps a large lightness gap, which
 *      survives simulation; the real-world trap is the muted pair below. */
const trap = C.scorePair('#8B5A2B', '#5A8B2B');
const ny = C.scorePair('#1F3A5F', '#F4D03F');
check('brown/olive trap cvdSafety < navy/yellow cvdSafety',
  trap.components.cvdSafety < ny.components.cvdSafety,
  'trap=' + trap.components.cvdSafety + ' ny=' + ny.components.cvdSafety);
check('brown/olive trap cvdSafety is low (< 60)', trap.components.cvdSafety < 60,
  'got ' + trap.components.cvdSafety);

/* 6. Simulation sanity: protanopia simulation of pure red darkens it. */
const simRed = C.simulate({ r: 255, g: 0, b: 0 }, 'protanopia');
check('protanopia sim of pure red: r=144 (0.567*255), g=142 (0.558*255)',
  Math.abs(simRed.r - 144.585) < 0.01 && Math.abs(simRed.g - 142.29) < 0.01,
  JSON.stringify(simRed));

/* 7. Recommendations: deterministic, 3 items, none equal to the top color. */
const palette = [
  { name: 'Midnight Black', hex: '#111111' }, { name: 'Crisp White', hex: '#FFFFFF' },
  { name: 'Deep Navy', hex: '#1F3A5F' }, { name: 'Cherry Red', hex: '#C0392B' },
  { name: 'Forest Green', hex: '#1E8449' }, { name: 'Mustard', hex: '#D4AC0D' }
];
const rec1 = C.recommendPartners('#C0392B', palette, 3);
const rec2 = C.recommendPartners('#C0392B', palette, 3);
check('recommendations: 3 items, deterministic, exclude top color',
  rec1.length === 3 &&
  JSON.stringify(rec1) === JSON.stringify(rec2) &&
  rec1.every(r => r.color.hex !== '#C0392B'));

/* 8. Explanations: one sentence per component, plain strings. */
const lines = C.explainScore(first, 'Cherry Red', 'Forest Green');
check('explanations: 3 non-empty sentences', lines.length === 3 && lines.every(s => s.length > 20));

console.log(failures === 0 ? '\nALL CHECKS PASSED' : '\n' + failures + ' CHECK(S) FAILED');
process.exit(failures === 0 ? 0 : 1);
