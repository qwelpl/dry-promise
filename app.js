(function () {
  const $ = id => document.getElementById(id), D = window.HARVESTS, SH = window.SHAPES, E = window.Engine;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const COL = { missed: css('--miss'), caught: css('--caught'), spare: css('--spare'), fine: css('--fine') };
  const pct = x => Math.round(x * 100) + '%', num = x => x.toLocaleString('en-US');
  const label = s => s.n + (D.some(o => o !== s && o.n === s.n && o.c === s.c) ? ` (${[s.r, s.s].filter(Boolean).join(', ')})` : '');
  const rule = { pay: .2, drop: .25, check: 0 };
  let res = [], cur = D.findIndex(s => s.c === 'Kenya' && s.n === 'Garissa');

  // ---------- map
  const cv = $('map'), cx = cv.getContext('2d'), box = { x0: -19, x1: 53, y0: -36, y1: 39 };
  let W = 0, H = 0, k = 1, dx = 0, dy = 0;
  const X = x => (x - box.x0) * k + dx, Y = y => (box.y1 - y) * k + dy;
  const SCALE = ['#f3d9c4', '#eab493', '#de8a64', '#cd5f3f', '#a92f1a'], STOPS = [.5, .65, .75, .85];
  const shade = r => r.bad < 3 ? '#cfd9d3' : SCALE[STOPS.filter(s => r.missed / r.bad >= s).length];
  function path(rings) { cx.beginPath(); for (const g of rings) { g.forEach((p, i) => i ? cx.lineTo(X(p[0]), Y(p[1])) : cx.moveTo(X(p[0]), Y(p[1]))); cx.closePath(); } }
  function drawMap() {
    const d = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * d || cv.height !== h * d) { cv.width = w * d; cv.height = h * d; }
    W = w; H = h; k = Math.min(W / (box.x1 - box.x0), H / (box.y1 - box.y0)); dx = (W - k * (box.x1 - box.x0)) / 2; dy = (H - k * (box.y1 - box.y0)) / 2;
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H); cx.lineJoin = 'round';
    path(window.AFRICA); cx.fillStyle = '#dfe7e2'; cx.fill('nonzero'); cx.strokeStyle = '#eef3ef'; cx.lineWidth = 1; cx.stroke();
    D.forEach((s, i) => { path(SH[s.id]); cx.fillStyle = shade(res[i]); cx.fill(); cx.strokeStyle = 'rgba(238,243,239,.75)'; cx.lineWidth = .5; cx.stroke(); });
    path(SH[D[cur].id]); cx.strokeStyle = '#16302b'; cx.lineWidth = 2.5; cx.stroke();
    const p = SH[D[cur].id][0], mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length;
    cx.beginPath(); cx.arc(X(mx), Y(my), 13, 0, 7); cx.lineWidth = 2; cx.stroke();
  }
  function hit(ev) {
    const b = cv.getBoundingClientRect(), x = (ev.clientX - b.left - dx) / k + box.x0, y = box.y1 - (ev.clientY - b.top - dy) / k;
    for (let i = D.length - 1; i >= 0; i--) for (const g of SH[D[i].id]) {
      let c = false; for (let a = 0, j = g.length - 1; a < g.length; j = a++) if ((g[a][1] > y) !== (g[j][1] > y) && x < (g[j][0] - g[a][0]) * (y - g[a][1]) / (g[j][1] - g[a][1]) + g[a][0]) c = !c;
      if (c) return [i, ev.clientX - b.left, ev.clientY - b.top];
    }
  }
  cv.addEventListener('click', ev => { const h = hit(ev); if (h) choose(h[0]); });
  cv.addEventListener('mousemove', ev => { const h = hit(ev), t = $('tip'); t.hidden = !h; if (h) { const r = res[h[0]]; t.textContent = `${D[h[0]].n}, ${D[h[0]].c}: ${r.missed} of ${r.bad} bad harvests got nothing`; t.style.left = Math.max(130, Math.min(W - 130, h[1])) + 'px'; t.style.top = h[2] + 'px'; } });
  cv.addEventListener('mouseleave', () => $('tip').hidden = true);

  // ---------- one place
  function chart(s, r) {
    const w = 640, h = 316, L = 58, R = 6, n = r.years.length, bw = (w - L - R) / n, top = 14, base = 196, max = Math.max(1.5, Math.min(2, Math.max(...s.v))), y = v => base - Math.min(v, max) / max * (base - top);
    let o = `<svg viewBox="0 0 ${w} ${h}">`; const tx = (x, yy, t, a = 'start', f = '#51665f', z = 12) => `<text x="${x}" y="${yy}" text-anchor="${a}" font-size="${z}" fill="${f}">${t}</text>`;
    o += `<line x1="${L}" x2="${w - R}" y1="${y(1)}" y2="${y(1)}" stroke="#51665f" stroke-dasharray="3 3"/>` + tx(L - 8, y(1) + 4, 'Normal', 'end') + tx(L - 8, y(1 - rule.drop) + 4, `−${Math.round(rule.drop * 100)}%`, 'end', COL.missed);
    r.years.forEach((q, i) => {
      const x = L + i * bw, g = Math.min(3, bw * .18);
      o += `<g><title>${q.year}: harvest ${pct(q.harvest)} of normal, ${q.paid ? 'paid' : 'not paid'}${q.checked ? ', harvest weighed' : ''}</title><rect x="${x + g / 2}" width="${bw - g}" y="${y(q.harvest)}" height="${base - y(q.harvest)}" fill="${COL[q.kind]}"/>`;
      const ry = 226 + (q.rank * (292 - 226)); o += `<circle cx="${x + bw / 2}" cy="${518 - ry}" r="${Math.min(4.5, bw * .33)}" fill="${q.rainPaid ? COL.caught : q.checked ? '#fbfdfb' : '#a9bab2'}" stroke="${q.rainPaid || q.checked ? COL.caught : 'none'}" stroke-width="1.5"/></g>`;
      if (q.year % 5 === 0) o += tx(x + bw / 2, h - 2, q.year, 'middle');
    });
    const ty = 518 - (226 + rule.pay * 66);
    o += `<line x1="${L}" x2="${w - R}" y1="${y(1 - rule.drop)}" y2="${y(1 - rule.drop)}" stroke="${COL.missed}" stroke-width="1"/><line x1="${L}" x2="${w - R}" y1="${ty - 1}" y2="${ty - 1}" stroke="${COL.caught}"/>` + tx(L - 8, 233, 'Wettest', 'end') + tx(L - 8, 293, 'Driest', 'end') + '</svg>';
    return o;
  }
  function showPlace() {
    const s = D[cur], r = res[cur], m = r.missed;
    $('p-name').textContent = `${s.n}, ${s.c}`;
    $('p-verdict').innerHTML = (r.bad === 0 ? 'No harvest here fell that far below normal.' : m === 0 ? `All <b>${r.bad}</b> bad harvests got a payout.` : `<b class="r">${m} of ${r.bad} bad harvests got nothing.</b>`) + ` The policy also paid in ${r.spare} ${r.spare === 1 ? 'year' : 'years'} when the harvest wasn't bad.`;
    $('chart').innerHTML = chart(s, r); $('chart').setAttribute('aria-label', `Harvests in ${s.n} from ${s.y[0]} to ${s.y[s.y.length - 1]}. Bad harvests without a payout: ${r.years.filter(q => q.kind === 'missed').map(q => q.year).join(', ') || 'none'}.`);
    $('p-money').textContent = `For $100 of cover, the fair price is about $${Math.round(r.paid / r.n * 100)} a season. Over ${r.n} seasons it paid $${num(r.paid * 100)}, and $${num((r.paid - r.spare) * 100)} of that came after a bad harvest. Maize, ${s.m}.`;
  }
  $('key').innerHTML = [['missed', 'Bad harvest, paid nothing'], ['caught', 'Bad harvest, paid'], ['spare', 'Paid, harvest not bad'], ['fine', 'No payout needed']].map(([a, b]) => `<span><i style="background:${COL[a]}"></i>${b}</span>`).join('') + '<span>Dots show how dry each season was</span>';
  $('legend').innerHTML = '<span>Bad harvests that got nothing</span><span>under 50%</span>' + SCALE.map(c => `<i style="background:${c};margin-right:-6px"></i>`).join('') + '<span style="margin-left:6px">85% or more</span><i class="none" style="background:#cfd9d3"></i><span>Under 3 bad harvests</span>';

  const countries = [...new Set(D.map(s => s.c))].sort();
  $('country').innerHTML = countries.map(c => `<option>${c}</option>`).join('');
  function fill(c) { $('place').innerHTML = D.map((s, i) => [s, i]).filter(q => q[0].c === c).sort((a, b) => a[0].n.localeCompare(b[0].n)).map(([s, i]) => `<option value="${i}">${label(s)}</option>`).join(''); }
  function choose(i) { cur = i; if ($('country').value !== D[i].c || !$('place').options.length) { $('country').value = D[i].c; fill(D[i].c); } $('place').value = i; showPlace(); drawMap(); }
  $('country').addEventListener('change', e => { fill(e.target.value); choose(+$('place').value); });
  $('place').addEventListener('change', e => choose(+e.target.value));
  [['Garissa', 'Kenya', 'A place where it failed'], ['Choma', 'Zambia', 'A place where it mostly worked']].forEach(([n, c, t]) => { const b = document.createElement('button'); b.textContent = `${t}: ${n}`; b.addEventListener('click', () => choose(D.findIndex(s => s.n === n && s.c === c))); $('try').append(b); });

  // ---------- everything
  const run = r => E.total(D.map(s => E.replay(s, r)));
  function update() {
    for (const id of ['pay', 'drop', 'check']) { rule[id] = +$(id).value / 100; $('o-' + id).textContent = $(id).value + '%'; }
    res = D.map(s => E.replay(s, rule)); const t = E.total(res);
    $('headline').innerHTML = `Across ${countries.length} countries, <b>${num(t.missed)} of ${num(t.bad)} bad harvests got nothing (${pct(t.missed / t.bad)})</b>. Of every $100 paid out, only $${Math.round((t.paid - t.spare) / t.paid * 100)} followed a bad harvest.`;
    showPlace(); drawMap(); curve();
  }
  function curve() {
    const w = 600, h = 390, L = 52, B = 50, a = [], c = [], x = v => L + (v - .15) / .3 * (w - L - 16), y = v => h - B - v / .85 * (h - B - 26);
    for (let i = 0; i <= 5; i++) { const p = i * .05; let t = run({ ...rule, pay: .2 + p, check: 0 }); a.push([t.paid / t.n, t.missed / t.bad]); t = run({ ...rule, pay: .2, check: p }); c.push([t.paid / t.n, t.missed / t.bad]); }
    const ln = (q, col) => `<polyline points="${q.map(p => x(p[0]) + ',' + y(p[1])).join(' ')}" fill="none" stroke="${col}" stroke-width="3"/>` + q.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="4.5" fill="${col}"/>`).join('');
    const tx = (X, Y, t, an = 'start', f = '#51665f', z = 13, b = 400) => `<text x="${X}" y="${Y}" text-anchor="${an}" font-size="${z}" font-weight="${b}" fill="${f}">${t}</text>`;
    let o = `<svg viewBox="0 0 ${w} ${h}">`;
    for (const v of [0, .2, .4, .6, .8]) o += `<line x1="${L}" x2="${w - 16}" y1="${y(v)}" y2="${y(v)}" stroke="#cdd8d2"/>` + tx(L - 8, y(v) + 4, pct(v), 'end');
    for (const v of [.15, .2, .25, .3, .35, .4, .45]) o += tx(x(v), h - B + 20, '$' + Math.round(v * 100), 'middle');
    o += tx(L, 14, 'Bad harvests that got nothing') + tx(w - 16, h - 8, 'Fair price per season for $100 of cover', 'end') + ln(a, COL.spare) + ln(c, COL.caught);
    const ec = c[5]; o += tx(x(a[3][0]) + 8, y(a[3][1]) - 16, 'Pay in more dry seasons', 'start', '#94630f', 15, 700) + tx(x(ec[0]) + 12, y(ec[1]) + 5, 'Weigh the harvest instead', 'start', COL.caught, 15, 700);
    $('curve').innerHTML = o + '</svg>';
    const s = run({ ...rule, pay: .2, check: .2 }), q = run({ ...rule, pay: .4, check: 0 }), z = run({ ...rule, pay: .2, check: 0 });
    $('better-text').innerHTML = `Start with a policy that pays in the driest 20% of seasons and misses ${pct(z.missed / z.bad)}. Paying in the driest 40% cuts that to ${pct(q.missed / q.bad)}, at a fair price of $${Math.round(q.paid / q.n * 100)}. Weighing the harvest in those extra seasons also cuts it to ${pct(s.missed / s.bad)}, <b>at $${Math.round(s.paid / s.n * 100)}</b>. The visits pay for themselves if each costs less than about $${Math.round((q.paid - s.paid) / s.checks * 100)} per $100 of cover.`;
  }
  $('sens').innerHTML = [['Main result, 1981 to 2026', 72, 82], ['NASA satellite rain, 2000 to 2026', 71, 82], ['Only losses over 50%', 67, 82], ['Pay in the driest 10%', 86, 92], ['Pay in the driest 30%', 61, 72], ['A different way to set normal', 71, 82], ['Only places with 20 or more years', 71, 81], ['Without Somalia', 71, 82]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}%</td><td>${r[2]}%</td></tr>`).join('');
  for (const id of ['pay', 'drop', 'check']) $(id).addEventListener('input', () => requestAnimationFrame(update));
  addEventListener('resize', drawMap);
  $('country').value = 'Kenya'; fill('Kenya'); $('place').value = cur; update(); document.fonts && document.fonts.ready.then(drawMap);
  window.__app = { rule, update, choose, D };
})();
