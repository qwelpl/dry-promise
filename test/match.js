// Checks that the app's engine gives the same totals as the separate Python count, for 16 rules.
const E = require('../engine.js'), S = require('../harvests.json'), R = require('./reference.json');
let ok = 0;
for (const r of R) { const t = E.total(S.map(s => E.replay(s, { pay: r.p, drop: r.drop, check: 0 }))); if (t.bad === r.bad && t.missed === r.miss && t.paid === r.paid && t.n === r.n) ok++; else console.log('DIFFERENT', r, t); }
console.log(`${ok} of ${R.length} rules match`); process.exit(ok === R.length ? 0 : 1);
