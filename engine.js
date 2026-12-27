/* Replays one insurance rule over one place's harvest history. No dependencies, runs in the browser and in Node. */
(function (root) {
  // Share of seasons that were strictly drier, plus this one. 0.2 means "among the driest fifth".
  function dryRank(rain) {
    const sorted = [...rain].sort((a, b) => a - b), n = rain.length, at = new Map();
    sorted.forEach((x, i) => { if (!at.has(x)) at.set(x, (i + 1) / n); });
    return rain.map(x => at.get(x));
  }
  // place: {y: years, v: harvest / normal harvest, w: average rain}
  // rule:  {pay: driest share that pays, drop: loss that counts as bad, check: next driest share where someone weighs the harvest}
  function replay(place, rule) {
    const e = 1e-9, rank = place._rank || (place._rank = dryRank(place.w));
    const years = place.y.map((year, i) => {
      const bad = place.v[i] < 1 - rule.drop;
      const rainPaid = rank[i] <= rule.pay + e;
      const checked = !rainPaid && rule.check > 0 && rank[i] <= rule.pay + rule.check + e;
      const paid = rainPaid || (checked && bad);
      return { year, harvest: place.v[i], rank: rank[i], rain: place.w[i], bad, rainPaid, checked, paid,
        kind: bad ? (paid ? 'caught' : 'missed') : (paid ? 'spare' : 'fine') };
    });
    return { years, ...count(years) };
  }
  function count(years) {
    const t = { n: years.length, bad: 0, missed: 0, paid: 0, spare: 0, checks: 0 };
    for (const y of years) { t.bad += y.bad; t.missed += y.kind === 'missed'; t.paid += y.paid; t.spare += y.kind === 'spare'; t.checks += y.checked; }
    return t;
  }
  function total(list) {
    const t = { n: 0, bad: 0, missed: 0, paid: 0, spare: 0, checks: 0 };
    for (const r of list) for (const k in t) t[k] += r[k];
    return t;
  }
  const api = { dryRank, replay, total };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window === 'undefined' ? globalThis : window);
