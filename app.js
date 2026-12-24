/* mYIELD Exit — Net Cash-Out Desk
   Read-only. Data from api.montramarkets.xyz (open CORS) + RPC totalSupply. No wallet, no signature. */
const API = 'https://api.montramarkets.xyz/api';
const RPC = 'https://rpc.montramarkets.xyz';
const VAULT = '0xaf4c89ec19e12f26cf1a96912265a32aa0e2530e';
const $ = s => document.querySelector(s);

const fUsd = v => (v == null || !isFinite(v)) ? '—' : (v > 0 && v < 0.01 ? '<$0.01' : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const fTok = v => {
  if (v == null || !isFinite(v)) return '—';
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  if (v >= 1) return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return Number(v.toPrecision(3)).toString();
};
const fPct = (v, d = 2) => (v == null || !isFinite(v)) ? '—' : v.toFixed(d) + '%';
const fAmt = a => a.toLocaleString('en-US', { maximumFractionDigits: a > 0 && a < 1 ? 4 : 2 });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function j(u, sig) { const r = await fetch(u, { signal: sig }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); }

const S = {
  legs: [], px: 0, marked: 0, sale: 0, supply: null, st: null, amt: 0, change24: null,
  exitMode: 'inkind', slicePct: 0.1, sparkRange: '7d', openRoutes: {}, sparkPts: [], loading: false, touched: false
};

async function getSupply(sig) {
  try {
    const r = await fetch(RPC, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: sig,
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: VAULT, data: '0x18160ddd' }, 'latest'] })
    });
    const js = await r.json();
    return /^0x[0-9a-fA-F]+$/.test(js.result || '') ? Number(BigInt(js.result)) / 1e18 : null;
  } catch (e) { return null; }
}

async function load(keepAmt = false) {
  if (S.loading) return;
  S.loading = true;
  document.querySelectorAll('.hero-copy .err').forEach(el => el.remove());
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error('Request timeout (15s)')), 15000);
  try {
    const my = await j(API + '/myield', ac.signal);
    const [st, supply] = await Promise.all([j(API + '/staking', ac.signal).catch(() => null), getSupply(ac.signal)]);
    const metas = await Promise.all(my.holdings.map(h => {
      const hubOnly = h.route && h.route.length > 0 && h.route.every(x => x.kind === 'hub');
      return hubOnly ? Promise.resolve(null) : j(API + '/tokens/' + h.token, ac.signal).catch(() => null);
    }));
    S.my = my; S.st = st; S.supply = supply;
    S.sale = Number(my.value.sale) / 1e18;   // HYPE per share (converted to USD once hypeUsd is known)
    S.marked = Number(my.value.marked != null ? my.value.marked : my.value.sale) / 1e18; // HYPE per share
    S.change24 = null;
    // 24h change: the daily array only holds ~24h snapshots, so use the
    // historical series and the point nearest to readAt minus 24 hours.
    const nowMs = my.readAt || Date.now();
    const hist = my.history || [];
    let ref = null;
    if (hist.length) {
      const target = nowMs - 86400000;
      ref = hist.reduce((best, x) => Math.abs(x.t - target) < Math.abs(best.t - target) ? x : best, hist[0]);
      if (Math.abs(ref.t - target) > 6 * 3600000) ref = null;
    }
    const refNav = ref ? Number(ref.marked || ref.sale) / 1e18 : 0;
    if (ref && refNav > 0 && isFinite(S.marked)) S.change24 = (S.marked / refNav - 1) * 100;
    else {
      const d = my.daily || [];
      if (d.length >= 2) S.change24 = (Number(d[d.length - 1].marked || d[d.length - 1].sale) / Number(d[d.length - 2].marked || d[d.length - 2].sale) - 1) * 100;
    }

    // worthPerShare and value.* are denominated in HYPE (the unit's own accounting
    // currency), NOT dollars: unitUsd (staking) = navHype x HYPE/USD.
    let hypeHint = 0;
    S.legs = my.holdings.map((h, i) => {
      const m = metas[i] || {};
      const worthHype = Number(h.worthPerShare) / 1e18;
      const held = Number(h.heldPerShare) / 10 ** (h.decimals == null ? 18 : h.decimals);
      // h.route is a sequential multi-hop path (e.g. HYPE -> KNTQ hub 0.3% -> token launch 1.0%)
      const routes = (h.route || []).slice();
      const totalFeeBps = routes.length
        ? routes.reduce((s, x) => s + (Number(x.feeBps) || 0), 0)
        : (Number(h.feeBps) || 0);
      const isHubOnly = routes.length > 0 && routes.every(x => x.kind === 'hub');
      const launchHop = routes.find(x => x.kind !== 'hub') || routes[0] || { kind: 'pool', impactBps: 0 };
      const r = { feeBps: totalFeeBps, impactBps: Number(launchHop.impactBps) || 0, kind: isHubOnly ? 'hub' : (launchHop.kind || 'pool') };
      // depth = the pool's quote side, from live state: L / sqrt(P) (or L * sqrt(P) when quote is token1)
      const live = m.live || {}, pool = m.pool || {}, q = m.quote || {};
      if (q.symbol === 'HYPE' && q.usd > 0) hypeHint = Math.max(hypeHint, q.usd);
      let depth = null;
      try {
        if (!isHubOnly && live.sqrtPriceX96 && live.activeLiquidity && q.usd > 0) {
          const sqrtP = Number(BigInt(live.sqrtPriceX96)) / 2 ** 96;
          const L = Number(BigInt(live.activeLiquidity));
          const rawQuote = pool.quoteIsCurrency0 === false ? L * sqrtP : L / sqrtP;
          const d = rawQuote / 10 ** (q.decimals == null ? 18 : q.decimals) * q.usd;
          if (isFinite(d) && d > 0) depth = d;
        } else if (!isHubOnly && r.impactBps > 0) {
          const estQuote = q.usd > 0 ? q.usd * 1.72 : (hypeHint > 0 ? hypeHint * 1.72 : 118);
          depth = (estQuote * 5000) / r.impactBps; // fallback estimate if /api/tokens lacks live state
        }
      } catch (err) { depth = null; }
      const c24 = h.change24hPct != null && isFinite(Number(h.change24hPct)) ? Number(h.change24hPct) : null;
      return {
        sym: h.symbol, addr: h.token, weightBps: h.weightBps || 0, worthHype,
        feeBps: r.feeBps, route: r.kind, routes, depth,
        vol24: Number(m.volume24hUsd || 0), tokensPerShare: held, change24: c24,
        leavingSince: h.leavingSince || null, targetBps: h.targetBps != null ? h.targetBps : null
      };
    });

    if (!S.legs.length) throw new Error('No holdings returned');
    S.navHype = S.legs.reduce((t, l) => t + l.worthHype, 0);
    const unitUsd = S.st && Number(S.st.unitUsd) > 0 ? Number(S.st.unitUsd) : 0;
    S.px = unitUsd || S.navHype * hypeHint;        // USD per share
    if (!(S.px > 0) || !isFinite(S.px)) throw new Error('USD price unavailable');
    S.hypeUsd = S.navHype > 0 ? S.px / S.navHype : hypeHint; // HYPE/USD used by the unit
    S.legs.forEach(l => { l.worth = l.worthHype * S.hypeUsd; });
    S.nav = S.legs.reduce((t, l) => t + l.worth, 0);
    S.sale *= S.hypeUsd;
    if (!isFinite(S.change24)) S.change24 = null;
    if (!(keepAmt && S.touched)) {
      const qp = new URLSearchParams(location.search);
      const qAmt = Number(qp.get('amt')), qUsd = Number(qp.get('usd'));
      if (qAmt > 0 && isFinite(qAmt)) S.amt = qAmt;
      else if (qUsd > 0 && isFinite(qUsd)) S.amt = Math.round((qUsd / S.px) * 100) / 100;
      else S.amt = Math.round((1250 / S.px) * 100) / 100;
      $('#amt').value = S.amt;
      if (qp.has('amt') || qp.has('usd')) syncUrl();
    }
    renderAll();
    return true;
  } catch (e) {
    document.querySelector('.hero-copy').insertAdjacentHTML('beforeend',
      '<p class="err">Could not load api.montramarkets.xyz: ' + esc(e.message) + ' <button type="button" class="retry">Retry</button></p>');
    const rb = document.querySelector('.hero-copy .retry');
    if (rb) rb.onclick = () => load(S.touched);
    if (!S.legs.length) {
      const setT = (s, v) => { const el = document.querySelector(s); if (el) el.textContent = v; };
      setT('#big-px-sub', ''); setT('#why-sub', ''); setT('#mirror-status', 'unavailable');
      const tb = document.querySelector('#legs tbody');
      if (tb) tb.innerHTML = '<tr><td class="empty" colspan="8">The API could not be reached. Click Retry above or reload.</td></tr>';
    }
    console.error(e);
    return false;
  } finally {
    clearTimeout(timer);
    S.loading = false;
  }
}

function compute(amtRaw) {
  const n = Number(amtRaw);
  const amt = isFinite(n) && n > 0 ? n : 0;
  const rows = S.legs.map(l => {
    const val = l.worth * amt;
    const tokens = l.tokensPerShare * amt;
    const fee = val * l.feeBps / 1e4;
    const impact = l.depth ? Math.min(val, (val * val) / (2 * l.depth)) : 0;
    const est = Boolean(l.depth && val / l.depth > 0.03);
    const net = Math.max(0, val - fee - impact);
    const pctVol = l.vol24 > 0 ? val / l.vol24 * 100 : null;
    const slices = l.vol24 > 0 ? Math.max(1, Math.ceil(val / (S.slicePct * l.vol24))) : null;
    const slicedImpact = l.depth && slices ? Math.min(val, (val * val) / (2 * l.depth * slices)) : impact;
    return Object.assign({}, l, { val, tokens, fee, impact, est, net, pctVol, slices, slicedImpact });
  });
  const tot = { val: 0, fee: 0, impact: 0, net: 0 };
  rows.forEach(r => { tot.val += r.val; tot.fee += r.fee; tot.impact += r.impact; tot.net += r.net; });
  return { rows, tot };
}

function updateAsOf() {
  const ao = $('#as-of');
  if (!ao || !S.my) return;
  const at = S.my.readAt ? new Date(S.my.readAt) : new Date();
  const ageMin = (Date.now() - at.getTime()) / 60000;
  ao.textContent = 'as of ' + at.toISOString().slice(11, 16) + ' UTC' + (ageMin > 5 ? ' · stale' : '');
  ao.classList.toggle('stale', ageMin > 5);
}

function renderAll() {
  renderHero(); renderWhy(); renderPresets(); renderDesk(); renderBatch(); renderMirror();
  const at = S.my && S.my.readAt ? new Date(S.my.readAt) : new Date();
  $('#stamp').textContent = 'Snapshot ' + at.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  updateAsOf();
}
setInterval(updateAsOf, 60000);

function renderHero() {
  $('#big-px').textContent = '$' + S.px.toFixed(4);
  const ch = isFinite(S.change24) ? S.change24 : null;
  $('#big-px-sub').textContent = '24h ' + (ch == null ? '—' : (ch > 0 ? '+' : ch < 0 ? '\u2212' : '') + Math.abs(ch).toFixed(2) + '%') + ' · sale $' + S.sale.toFixed(2);
  const tvl = S.supply != null ? S.supply * S.px : null;
  const stakers = S.st && S.st.totals ? S.st.totals.stakers : (S.st ? S.st.stakers : null);
  const rows = [
    ['Supply', S.supply != null ? S.supply.toFixed(2) + ' shares' : '—', ''],
    ['Vault', tvl != null ? fUsd(tvl) : '—', ''],
    ['Stakers', stakers == null ? '—' : String(stakers), ''],
    ['Transfer', 'refused by contract', ''],
    ['Redeem', 'in kind · no fee', '']
  ];
  $('#facts').innerHTML = rows.map(r => `<div><dt>${esc(r[0])}</dt><dd class="${r[2]}">${esc(r[1])}</dd></div>`).join('');

  const legs = S.legs.slice().sort((a, b) => b.weightBps - a.weightBps);
  $('#legs-strip').innerHTML = legs.map(l => `<span><b>${esc(l.sym)}</b><em>${(l.weightBps / 100).toFixed(1)}%</em></span>`).join('');
  renderSpark();
}

function renderSpark() {
  const wrap = $('#spark-wrap'), svg = $('#spark'), cap = $('#spark-cap');
  if (!wrap || !svg || !S.my) return;
  const allHist = S.my.history || [];
  if (!allHist.length) { wrap.hidden = true; return; }
  wrap.hidden = false;
  const nowMs = S.my.readAt || Date.now();
  const win = S.sparkRange === '24h' ? 86400000 : S.sparkRange === '30d' ? 30 * 86400000 : 7 * 86400000;
  const raw = allHist.filter(x => x.t >= nowMs - win);
  const step = Math.max(1, Math.floor(raw.length / 56));
  const sampled = raw.filter((_, i) => i % step === 0 || i === raw.length - 1)
    .map(x => ({ t: x.t, v: Number(x.marked || x.sale) / 1e18 * S.hypeUsd }))
    .filter(p => isFinite(p.v) && p.v > 0);
  if (sampled.length < 2) {
    S.sparkPts = [];
    S.sparkSummary = 'No data in range';
    svg.innerHTML = '';
    if (cap) cap.textContent = S.sparkSummary;
    return;
  }
  const mn = Math.min(...sampled.map(p => p.v)), mx = Math.max(...sampled.map(p => p.v)), span = mx - mn || 1;
  S.sparkPts = sampled.map((p, i) => ({
    x: Number((i / (sampled.length - 1) * 214 + 3).toFixed(1)),
    y: Number((30 - ((p.v - mn) / span) * 26).toFixed(1)),
    t: p.t, v: p.v
  }));
  const coords = S.sparkPts.map(p => `${p.x},${p.y}`);
  const last = S.sparkPts[S.sparkPts.length - 1];
  S.sparkSummary = `${S.sparkRange} ${fUsd(mn)}–${fUsd(mx)} · spot HYPE`;
  svg.innerHTML = `<polyline points="${coords.join(' ')}"/><line id="spark-guide" x1="${last.x}" y1="2" x2="${last.x}" y2="32" hidden/><circle id="spark-dot" cx="${last.x}" cy="${last.y}" r="2.2"/>`;
  if (cap) cap.textContent = S.sparkSummary;
  wrap.hidden = false;
}

function renderWhy() {
  const minted = 15000 / S.px;
  $('#why-minted').textContent = Math.round(minted).toLocaleString('en-US');
  $('#why-x').textContent = S.supply > 0 ? (minted / S.supply < 1 ? (minted / S.supply).toFixed(2) : (minted / S.supply).toFixed(1)) + '×' : '—';
  $('#why-sub').textContent = '≈ $15,000 of Holiday prizes paid in mYIELD at the week\u2019s last-day price: ' +
    Math.round(minted).toLocaleString('en-US') + ' shares to mint' +
    (S.supply != null ? ' against ' + S.supply.toFixed(0) + ' in existence' : '') + '. One $1,250 prize is ' +
    (1250 / S.px).toFixed(2) + ' mYIELD, which redeems into twelve microcap tokens.';
}

function renderPresets() {
  const opts = [['1 prize · $1,250', 1250], ['1/4 pool · $3,750', 3750], ['whole pool · $15,000', 15000]];
  $('#presets').innerHTML = opts.map(o => `<button type="button" data-usd="${o[1]}">${esc(o[0])}</button>`).join('') +
    '<button type="button" data-shares="1">1 share</button><button type="button" data-shares="10">10 shares</button>';
  document.querySelectorAll('#presets button').forEach(b => b.onclick = () => {
    if (b.dataset.usd) setAmt(Math.round((Number(b.dataset.usd) / S.px) * 100) / 100);
    else setAmt(Number(b.dataset.shares));
  });
  syncPresets();
}

function syncPresets() {
  document.querySelectorAll('#presets button').forEach(b => {
    let on = false;
    if (b.dataset.usd) on = Math.abs(Math.round((Number(b.dataset.usd) / S.px) * 100) / 100 - S.amt) < 0.001;
    else on = Math.abs(Number(b.dataset.shares) - S.amt) < 0.001;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function syncUrl() {
  try {
    const u = new URL(location.href);
    u.searchParams.delete('usd');
    if (S.amt > 0) u.searchParams.set('amt', String(S.amt));
    else u.searchParams.delete('amt');
    history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
  } catch (e) {}
}

function setAmt(v) { S.touched = true; S.amt = Math.max(0, v || 0); $('#amt').value = S.amt; syncUrl(); renderDesk(); renderBatch(); syncPresets(); }

function renderKpis(tot, amt) {
  const netPct = tot.val > 0 ? tot.net / tot.val * 100 : 0;
  const saleVal = amt * S.sale;
  const diff = Math.round(saleVal * 100) / 100 - Math.round(tot.net * 100) / 100;
  const diffTxt = (diff >= 0 ? '+' : '\u2212') + fUsd(Math.abs(diff));
  const isHype = S.exitMode === 'hype';
  const fourth = isHype
    ? `<div class="kpi net"><span class="k">Sale-side valuation</span><span class="v">${fUsd(saleVal)}</span><small>${diffTxt} vs in-kind · spot quote, before size impact</small></div>`
    : `<div class="kpi net"><span class="k">Net cash out</span><span class="v">${fUsd(tot.net)}</span><small>${netPct.toFixed(2)}% of nominal</small></div>`;
  $('#kpis').innerHTML = `
    <div class="kpi"><span class="k">Nominal value</span><span class="v">${fUsd(tot.val)}</span><small>${fAmt(amt)} mYIELD × NAV</small></div>
    <div class="kpi"><span class="k">Pool fees</span><span class="v">${fUsd(tot.fee)}</span><small>${tot.val > 0 ? (tot.fee / tot.val * 100).toFixed(2) : '0.00'}% ${isHype ? 'in-kind' : 'blended tier'}</small></div>
    <div class="kpi"><span class="k">Price impact</span><span class="v">${fUsd(tot.impact)}</span><small>${isHype ? 'in-kind curve, capped' : 'value² / (2 · depth), capped'}</small></div>
    ${fourth}`;
}

let _liveTimer = null, _liveSkip = true, _lastAnnKey = null;
function announce(tot, amt) {
  const key = amt + ':' + S.exitMode;
  if (_liveSkip) { _liveSkip = false; _lastAnnKey = key; return; }
  if (key === _lastAnnKey) return;
  _lastAnnKey = key;
  clearTimeout(_liveTimer);
  _liveTimer = setTimeout(() => {
    const el = document.querySelector('#live');
    if (!el) return;
    if (!(amt > 0)) { el.textContent = 'No amount set.'; return; }
    const aTxt = fAmt(amt);
    el.textContent = S.exitMode === 'hype'
      ? `Sale-side valuation ${fUsd(amt * S.sale)} vs ${fUsd(tot.net)} in-kind net for ${aTxt} mYIELD.`
      : `Net cash out ${fUsd(tot.net)}, ${tot.val > 0 ? (tot.net / tot.val * 100).toFixed(2) : '0.00'}% of ${fUsd(tot.val)} for ${aTxt} mYIELD.`;
  }, 500);
}

function renderDesk() {
  const amt = Math.max(0, Number(S.amt) || 0);
  const { rows, tot } = compute(amt);
  $('#amt-usd').textContent = '≈ ' + fUsd(amt * S.nav) + ' at $' + S.nav.toFixed(4) + ' per share';
  renderKpis(tot, amt);
  announce(tot, amt);
  const saleVal = amt * S.sale;
  const pausedTag = S.my && S.my.paused ? ' (vault currently paused)' : '';
  const mn = $('#mode-note');
  if (mn) {
    mn.textContent = S.exitMode === 'hype'
      ? `Sale-side valuation: ${fUsd(saleVal)} (spot quote, before size impact)${pausedTag} vs in-kind net ${fUsd(tot.net)}. Table below shows in-kind 12-leg breakdown.`
      : `In-kind redeem is fee-free and unpausable (sale-side spot quote: ${fUsd(saleVal)}${pausedTag}). The guardian's redeemForHype is a one-transaction alternative and can be paused.`;
  }
  const sx = $('#share-x');
  if (sx) {
    if (amt > 0 && tot.val > 0) {
      const pct = (tot.net / tot.val * 100).toFixed(1);
      const txt = S.exitMode === 'hype'
        ? `mYIELD Exit: ${fAmt(amt)} mYIELD sale-side ${fUsd(saleVal)} vs ${fUsd(tot.net)} (${pct}%) in-kind net.`
        : `mYIELD Exit: ${fAmt(amt)} mYIELD (${fUsd(tot.val)}) nets ${fUsd(tot.net)} (${pct}%) after pool fees & depth impact.`;
      sx.href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(txt) + '&url=' + encodeURIComponent(location.href);
    } else {
      sx.href = 'https://x.com/intent/tweet';
    }
  }
  if (!(amt > 0)) {
    $('#legs tbody').innerHTML = '<tr><td class="empty" colspan="8">Enter an amount above, or pick a preset, to see what the exit pays.</td></tr>';
    $('#legs tfoot').innerHTML = '';
    return;
  }
  const body = rows.slice().sort((a, b) => b.val - a.val).map(r => {
    const okAddr = /^0x[0-9a-fA-F]{40}$/.test(r.addr || '');
    const symCell = (okAddr
      ? `<a class="leg-link" href="https://montramarkets.xyz/token/${r.addr}" target="_blank" rel="noreferrer"><b>${esc(r.sym)}</b></a>`
      : `<b>${esc(r.sym)}</b>`) + (r.leavingSince ? '<span class="rot-tag">rotating</span>' : '');
    const hops = r.routes && r.routes.length > 1 ? r.routes.slice().reverse() : [];
    const hasMore = hops.length > 1;
    const rKey = r.addr || r.sym;
    const isOpen = Boolean(S.openRoutes[rKey]);
    const routeBtn = hasMore ? `<button type="button" class="route-btn" data-leg="${esc(rKey)}" aria-expanded="${isOpen ? 'true' : 'false'}">${hops.length}-hop</button>` : '';
    const alt = hasMore && !isOpen ? `<span class="route-alt">${hops.map(rt => `${esc(rt.kind || 'pool')} ${((Number(rt.feeBps) || 0) / 100).toFixed(1)}%`).join(' → ')}</span>` : '';
    const routeList = hasMore && isOpen ? `<div class="routes-list">${hops.map((rt, idx) => `<div>${idx + 1}. ${esc(rt.kind || 'pool')}: ${((Number(rt.feeBps) || 0) / 100).toFixed(1)}% fee · ${((Number(rt.impactBps) || 0) / 100).toFixed(2)}% imp</div>`).join('')}</div>` : '';
    const est = r.est ? '<span class="est-tag" title="Beyond 3% of active depth; linear estimate">est</span>' : '';
    return `<tr>
      <td>${symCell}</td>
      <td class="r"><span class="wbar"><i data-w="${Math.min(100, r.weightBps / 20)}"></i></span>${(r.weightBps / 100).toFixed(1)}%</td>
      <td class="r">${fTok(r.tokens)}</td>
      <td class="r">${fUsd(r.val)}</td>
      <td class="r">${(r.feeBps / 100).toFixed(1)}% · ${fUsd(r.fee)}${routeBtn}${alt}${routeList}</td>
      <td class="r">${r.depth == null ? (r.route === 'hub' ? 'hub' : '—') : fUsd(r.depth)}</td>
      <td class="r">${est}${fUsd(r.impact)}</td>
      <td class="r">${fUsd(r.net)}</td>
    </tr>`;
  }).join('');
  $('#legs tbody').innerHTML = body;
  document.querySelectorAll('#legs tbody i[data-w]').forEach(el => { el.style.width = el.dataset.w + '%'; });
  document.querySelectorAll('#legs .route-btn').forEach(b => b.onclick = () => {
    const k = b.dataset.leg;
    S.openRoutes[k] = !S.openRoutes[k];
    renderDesk();
    const nb = [...document.querySelectorAll('#legs .route-btn')].find(x => x.dataset.leg === k);
    if (nb) nb.focus();
  });
  const wSum = rows.reduce((s, r) => s + r.weightBps, 0) / 100;
  $('#legs tfoot').innerHTML = `<tr><td>Total <span class="tnote">${rows.length} tokens</span></td><td class="r">${wSum.toFixed(1)}%</td><td class="r">—</td>
    <td class="r">${fUsd(tot.val)}</td><td class="r">${fUsd(tot.fee)}</td><td class="r">—</td>
    <td class="r">${fUsd(tot.impact)}</td><td class="r">≈${fUsd(tot.net)}</td></tr>`;
}

function sortBatch(rows) {
  const rank = r => r.pctVol != null ? r.pctVol : (r.route === 'hub' ? -1 : 999);
  return rows.slice().sort((a, b) => rank(b) - rank(a));
}

function renderBatch() {
  const bcp = $('#batch-cap-pct');
  if (bcp) bcp.textContent = Math.round(S.slicePct * 100) + '%';
  const amt = Math.max(0, Number(S.amt) || 0);
  if (!(amt > 0)) {
    $('#batch-table tbody').innerHTML = '<tr><td class="empty" colspan="7">No exit to plan yet. Set an amount in the desk above.</td></tr>';
    $('#batch-note').textContent = '';
    return;
  }
  const { rows } = compute(amt);
  const sorted = sortBatch(rows);
  $('#batch-table tbody').innerHTML = sorted.map(r => {
    let tag = '', cls = 'tag';
    if (r.pctVol == null) { tag = 'no 24h flow'; cls = 'tag w'; }
    else if (r.pctVol > 50) { tag = 'bottleneck'; cls = 'tag b'; }
    else if (r.pctVol > 25) { tag = 'watch'; cls = 'tag w'; }
    const slices = r.slices ? r.slices + '×' : '—';
    const etaH = r.slices ? (r.slices - 1) * 0.5 : 0;
    const plan = r.slices ? (r.slices === 1 ? 'fits in one slice' : `${r.slices} slices · ~${etaH.toFixed(1)} h`) : (r.route === 'hub' ? 'route via hub' : 'check pool');
    return `<tr>
      <td><b>${esc(r.sym)}</b></td>
      <td class="r">${fUsd(r.val)}</td>
      <td class="r">${fUsd(r.vol24)}</td>
      <td class="r">${r.pctVol == null ? '—' : fPct(r.pctVol, 1)}</td>
      <td class="r">${slices}</td>
      <td class="r">${fUsd(r.slicedImpact)}</td>
      <td>${tag ? `<span class="${cls}">${esc(tag)}</span>` : ''}<span class="plan">${plan}</span></td>
    </tr>`;
  }).join('');
  const worst = sorted.filter(r => r.pctVol != null).slice(0, 2);
  const maxH = Math.max(...rows.map(r => r.slices ? (r.slices - 1) * 0.5 : 0));
  const totImp = rows.reduce((s, r) => s + r.impact, 0);
  const totSliced = rows.reduce((s, r) => s + r.slicedImpact, 0);
  const saved = totImp - totSliced;
  const etaTxt = maxH > 0 ? `~${maxH.toFixed(1)} h (parallel)` : 'immediate (1 slice)';
  const impTxt = saved >= 0.01 ? `${fUsd(totImp)} → ${fUsd(totSliced)} (saves ${fUsd(saved)})` : fUsd(totImp);
  $('#batch-note').textContent = `Whole exit: ${etaTxt} · impact ${impTxt}. ` +
    `A slice is ${Math.round(S.slicePct * 100)}% of a day\u2019s flow, about 30 minutes apart. ` +
    (worst.length ? 'Today the exit lands hardest on ' + worst.map(r => r.sym + ' (' + (r.pctVol < 0.05 ? '<0.1%' : fPct(r.pctVol, r.pctVol < 1 ? 1 : 0)) + ' of a day\u2019s flow)').join(' and ') + '.' : '');
}

function renderMirror() {
  $('#mirror-nav').textContent = fUsd(S.px) + ' per share';
  $('#mirror-status').textContent = 'pending mint · recipe below';
  const legs = S.legs.slice().sort((a, b) => b.weightBps - a.weightBps).map(l => {
    const chg = l.change24 == null ? '' : `<span class="chg ${l.change24 > 0 ? 'up' : l.change24 < 0 ? 'dn' : ''}">${l.change24 > 0 ? '+' : l.change24 < 0 ? '\u2212' : ''}${Math.abs(l.change24).toFixed(1)}%</span>`;
    const drift = l.targetBps != null && Math.abs(l.targetBps - l.weightBps) >= 100 ? `<span class="tdrift" title="Rebalance target weight">target ${(l.targetBps / 100).toFixed(1)}%</span>` : '';
    return `<div class="mleg">
      <div class="row"><b>${esc(l.sym)}</b><span class="w">${(l.weightBps / 100).toFixed(2)}%${drift}${chg}</span></div>
      <div class="mini"><i data-w="${Math.min(100, l.weightBps / 20)}"></i></div>
      <div class="foot2"><span>${fTok(l.tokensPerShare)} / share</span><span>${fUsd(l.worth)}</span></div>
    </div>`;
  }).join('');
  $('#mirror-grid').innerHTML = legs;
  document.querySelectorAll('#mirror-grid i[data-w]').forEach(el => { el.style.width = el.dataset.w + '%'; });
}

function flashBtn(btn, msg, isErr = false) {
  if (!btn) return;
  const orig = btn.dataset.orig || btn.textContent;
  btn.dataset.orig = orig;
  btn.textContent = msg;
  btn.classList.remove('ok', 'err-btn');
  btn.classList.add(isErr ? 'err-btn' : 'ok');
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = orig; btn.classList.remove('ok', 'err-btn'); }, 1600);
}
function copyText(btn, txt, okMsg) {
  if (!navigator.clipboard || !navigator.clipboard.writeText) { flashBtn(btn, 'Clipboard blocked', true); return; }
  navigator.clipboard.writeText(txt).then(() => flashBtn(btn, okMsg)).catch(() => flashBtn(btn, 'Clipboard blocked', true));
}
$('#copy-link').addEventListener('click', e => {
  const btn = e.currentTarget;
  syncUrl();
  copyText(btn, location.href, 'Copied link');
});
$('#copy-contracts').addEventListener('click', e => {
  const btn = e.currentTarget;
  if (!S.legs.length) { flashBtn(btn, 'No data', true); return; }
  const txt = S.legs.slice().sort((a, b) => b.weightBps - a.weightBps).map(l => `${l.sym}: ${l.addr}`).join('\n');
  copyText(btn, txt, `Copied ${S.legs.length} addresses`);
});
$('#refresh-btn').addEventListener('click', async e => {
  if (S.loading) return;
  const b = e.currentTarget;
  clearTimeout(b._t);
  b.dataset.orig = b.dataset.orig || b.textContent;
  b.textContent = 'Refreshing…';
  const ok = await load(true);
  flashBtn(b, ok ? 'Updated' : 'Failed', !ok);
});
function setWalletMsg(txt, isErr = false) {
  const m = $('#wallet-msg');
  if (!m) return;
  if (!txt) { m.hidden = true; m.textContent = ''; m.classList.remove('err-m'); return; }
  m.textContent = txt;
  m.classList.toggle('err-m', isErr);
  m.hidden = false;
}
let _walletAc = null;
async function checkWallet() {
  const inp = $('#wallet'), btn = $('#wallet-btn');
  if (!inp || !btn) return;
  if (!S.px) { flashBtn(btn, S.loading ? 'Loading…' : 'No price', true); return; }
  const addr = inp.value.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) { flashBtn(btn, 'Invalid address', true); setWalletMsg('Enter a valid 0x… address (42 characters).', true); return; }
  if (_walletAc) _walletAc.abort();
  const ac = _walletAc = new AbortController();
  clearTimeout(btn._t);
  btn.dataset.orig = btn.dataset.orig || btn.textContent;
  btn.textContent = '…';
  setWalletMsg('');
  const timer = setTimeout(() => ac.abort(), 15000);
  try {
    const data = '0x70a08231' + addr.slice(2).toLowerCase().padStart(64, '0');
    const r = await fetch(RPC, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: ac.signal,
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: VAULT, data }, 'latest'] })
    });
    const js = await r.json();
    if (ac !== _walletAc) return;
    if (js.error || !/^0x[0-9a-fA-F]+$/.test(js.result || '')) { flashBtn(btn, 'RPC error', true); setWalletMsg('RPC error reading balance.', true); return; }
    const bal = Number(BigInt(js.result)) / 1e18;
    if (bal > 0) setAmt(bal >= 0.0001 ? Math.round(bal * 10000) / 10000 : Number(bal.toPrecision(4)));
    const lbl = bal >= 0.01 ? bal.toFixed(2) : (bal > 0 ? bal.toPrecision(2) : '0 mYIELD');
    const short = addr.slice(0, 6) + '…' + addr.slice(-4);
    setWalletMsg(bal > 0 ? `Loaded ${fAmt(bal)} mYIELD from ${short}.` : `0 mYIELD held by ${short} (input unchanged).`, bal === 0);
    flashBtn(btn, lbl, bal === 0);
  } catch (err) {
    if (err && err.name === 'AbortError' && ac !== _walletAc) return;
    flashBtn(btn, 'RPC error', true);
    setWalletMsg('RPC request failed.', true);
  } finally {
    clearTimeout(timer);
    if (ac === _walletAc) _walletAc = null;
  }
}
$('#wallet-btn').addEventListener('click', checkWallet);
$('#wallet').addEventListener('input', () => setWalletMsg(''));
$('#wallet').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkWallet(); } });
document.querySelectorAll('#exit-mode button').forEach(b => b.onclick = () => {
  S.exitMode = b.dataset.mode || 'inkind';
  document.querySelectorAll('#exit-mode button').forEach(x => {
    const on = x === b;
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderDesk();
});
document.querySelectorAll('#slice-pct button').forEach(b => b.onclick = () => {
  S.slicePct = Number(b.dataset.pct) || 0.1;
  document.querySelectorAll('#slice-pct button').forEach(x => {
    const on = x === b;
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderBatch();
});
document.querySelectorAll('#spark-ranges button').forEach(b => b.onclick = () => {
  S.sparkRange = b.dataset.range || '7d';
  document.querySelectorAll('#spark-ranges button').forEach(x => {
    const on = x === b;
    x.classList.toggle('on', on);
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderSpark();
});
const sparkEl = $('#spark');
if (sparkEl) {
  const scrubSpark = e => {
    if (!S.sparkPts.length) return;
    const rect = sparkEl.getBoundingClientRect();
    if (!rect.width) return;
    const xSvg = Math.max(0, Math.min(220, ((e.clientX - rect.left) / rect.width) * 220));
    const pt = S.sparkPts.reduce((best, p) => Math.abs(p.x - xSvg) < Math.abs(best.x - xSvg) ? p : best, S.sparkPts[0]);
    const g = $('#spark-guide'), d = $('#spark-dot'), c = $('#spark-cap');
    if (g) { g.setAttribute('x1', pt.x); g.setAttribute('x2', pt.x); g.hidden = false; }
    if (d) { d.setAttribute('cx', pt.x); d.setAttribute('cy', pt.y); }
    if (c) c.textContent = new Date(pt.t).toISOString().replace('T', ' ').slice(5, 16) + ' UTC · ' + fUsd(pt.v);
  };
  const resetSpark = () => {
    const g = $('#spark-guide'), d = $('#spark-dot'), c = $('#spark-cap');
    if (g) g.hidden = true;
    const last = S.sparkPts[S.sparkPts.length - 1];
    if (d && last) { d.setAttribute('cx', last.x); d.setAttribute('cy', last.y); }
    if (c && S.sparkSummary) c.textContent = S.sparkSummary;
  };
  sparkEl.addEventListener('pointerdown', scrubSpark);
  sparkEl.addEventListener('pointermove', scrubSpark);
  sparkEl.addEventListener('pointerup', resetSpark);
  sparkEl.addEventListener('pointerleave', resetSpark);
  sparkEl.addEventListener('pointercancel', resetSpark);
}
function batchExportRows() {
  const amt = Math.max(0, Number(S.amt) || 0);
  if (!(amt > 0)) return [];
  return sortBatch(compute(amt).rows).map(r => ({
    leg: r.sym,
    exit_usd: Number(r.val.toFixed(2)),
    vol24_usd: Number(r.vol24.toFixed(2)),
    share_pct: r.pctVol == null ? null : Number(r.pctVol.toFixed(2)),
    slices: r.slices,
    eta_hours: r.slices ? Number(((r.slices - 1) * 0.5).toFixed(1)) : null,
    sliced_impact_usd: Number(r.slicedImpact.toFixed(2)),
    plan: r.slices ? (r.slices === 1 ? '1 slice' : `${r.slices} slices`) : (r.route === 'hub' ? 'route via hub' : 'check pool')
  }));
}
function csvCell(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
$('#copy-csv').addEventListener('click', e => {
  const btn = e.currentTarget;
  const rows = batchExportRows();
  if (!rows.length) { flashBtn(btn, 'Set an amount first', true); return; }
  const cols = Object.keys(rows[0]);
  const csv = [cols.join(','), ...rows.map(r => cols.map(k => csvCell(r[k])).join(','))].join('\n');
  copyText(btn, csv, 'Copied CSV');
});
$('#copy-json').addEventListener('click', e => {
  const btn = e.currentTarget;
  const rows = batchExportRows();
  if (!rows.length) { flashBtn(btn, 'Set an amount first', true); return; }
  copyText(btn, JSON.stringify(rows, null, 2), 'Copied JSON');
});
document.addEventListener('keydown', e => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    const inp = $('#amt');
    if (inp) { inp.focus(); inp.select(); }
  } else if (e.key === 'Escape' && document.activeElement === $('#amt') && S.px > 0) {
    setAmt(Math.round((1250 / S.px) * 100) / 100);
  }
});

$('#amt').addEventListener('input', e => {
  S.touched = true;
  const n = Number(e.target.value);
  if (n < 0) { e.target.value = '0'; S.amt = 0; }
  else S.amt = isFinite(n) && n > 0 ? n : 0;
  syncUrl(); renderDesk(); renderBatch(); syncPresets();
});
load();
