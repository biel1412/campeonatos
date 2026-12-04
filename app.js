'use strict';
/* ============================================================
   Campeonatos — simulador de Brasileirão, Libertadores e Copa do Brasil
   Tudo roda no navegador e fica salvo no aparelho (localStorage).
   ============================================================ */

const KEY = 'campeonatos_v1';

/* ---------- utilidades ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = sel => document.querySelector(sel);
const played = m => m.hg != null && m.ag != null;
const byDate = (x, y) => (x.d + x.t).localeCompare(y.d + y.t);
const fmtShort = d => parseD(d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '');
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
const fmtLong = d => cap1(parseD(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));

const COMP = {
  BR:  { name: 'Brasileirão',    short: 'BR',  color: '#22c55e' },
  LIB: { name: 'Libertadores',   short: 'LIB', color: '#eab308' },
  CDB: { name: 'Copa do Brasil', short: 'CDB', color: '#3b82f6' },
  SB:  { name: 'Série B',        short: 'B',   color: '#94a3b8' },
};
const STAGE = { R: 'Rodada', G: 'Fase de grupos', QF: 'Quartas de final', SF: 'Semifinal', F: 'Final' };
const STAGE_ORDER = { R: 0, G: 0, QF: 0, SF: 1, F: 2 };

/* ---------- times ---------- */
// id, nome, sigla, cor principal, cor secundária, força (usada só no 🎲 sortear)
// Ordem = classificação inicial sugerida (define as copas da 1ª temporada; editável).
const TEAMS0 = [
  ['flamengo', 'Flamengo', 'FLA', '#c4122e', '#111111', 86],
  ['palmeiras', 'Palmeiras', 'PAL', '#006437', '#ffffff', 85],
  ['cruzeiro', 'Cruzeiro', 'CRU', '#003da5', '#ffffff', 82],
  ['mirassol', 'Mirassol', 'MIR', '#f5d400', '#00853f', 78],
  ['fluminense', 'Fluminense', 'FLU', '#7a1e3a', '#00613c', 80],
  ['botafogo', 'Botafogo', 'BOT', '#111111', '#ffffff', 80],
  ['bahia', 'Bahia', 'BAH', '#0057a8', '#e30613', 79],
  ['saopaulo', 'São Paulo', 'SAO', '#ffffff', '#e30613', 79],
  ['gremio', 'Grêmio', 'GRE', '#0d80bf', '#111111', 77],
  ['bragantino', 'Bragantino', 'RBB', '#ffffff', '#d50032', 76],
  ['atleticomg', 'Atlético-MG', 'CAM', '#111111', '#ffffff', 79],
  ['santos', 'Santos', 'SAN', '#ffffff', '#111111', 76],
  ['corinthians', 'Corinthians', 'COR', '#111111', '#ffffff', 78],
  ['vasco', 'Vasco', 'VAS', '#111111', '#e30613', 77],
  ['vitoria', 'Vitória', 'VIT', '#e30613', '#111111', 73],
  ['internacional', 'Internacional', 'INT', '#e30613', '#ffffff', 78],
  ['coritiba', 'Coritiba', 'CFC', '#00543c', '#ffffff', 73],
  ['athletico', 'Athletico-PR', 'CAP', '#c8102e', '#111111', 75],
  ['chapecoense', 'Chapecoense', 'CHA', '#00843d', '#ffffff', 71],
  ['remo', 'Remo', 'REM', '#1b2a5c', '#ffffff', 70],
];
const SERIEB0 = [
  ['americamg', 'América-MG', 'AME', '#00843d', '#111111', 70],
  ['athletic', 'Athletic-MG', 'ATH', '#111111', '#ffffff', 65],
  ['atleticogo', 'Atlético-GO', 'ACG', '#c8102e', '#111111', 68],
  ['avai', 'Avaí', 'AVA', '#0057a8', '#ffffff', 67],
  ['botafogosp', 'Botafogo-SP', 'BFC', '#c8102e', '#ffffff', 66],
  ['ceara', 'Ceará', 'CEA', '#111111', '#ffffff', 71],
  ['crb', 'CRB', 'CRB', '#c8102e', '#ffffff', 67],
  ['criciuma', 'Criciúma', 'CRI', '#f5d400', '#111111', 68],
  ['cuiaba', 'Cuiabá', 'CUI', '#00843d', '#f5d400', 68],
  ['fortaleza', 'Fortaleza', 'FOR', '#0057a8', '#c8102e', 72],
  ['goias', 'Goiás', 'GOI', '#00843d', '#ffffff', 68],
  ['juventude', 'Juventude', 'JUV', '#00843d', '#ffffff', 69],
  ['londrina', 'Londrina', 'LEC', '#0d80bf', '#ffffff', 64],
  ['nautico', 'Náutico', 'NAU', '#c8102e', '#ffffff', 65],
  ['novorizontino', 'Novorizontino', 'NOV', '#f5d400', '#111111', 68],
  ['operario', 'Operário-PR', 'OPE', '#111111', '#ffffff', 66],
  ['pontepreta', 'Ponte Preta', 'PON', '#111111', '#ffffff', 65],
  ['saobernardo', 'São Bernardo', 'SBE', '#f5d400', '#111111', 64],
  ['sport', 'Sport', 'SPT', '#c8102e', '#111111', 70],
  ['vilanova', 'Vila Nova', 'VIL', '#c8102e', '#ffffff', 66],
];

/* ---------- calendário simulado ----------
   Semana 0 = semana da última segunda-feira de janeiro.
   Brasileirão nos fins de semana (sáb/dom/seg), copas no meio de semana (ter/qua/qui).
   Pausas de Data FIFA em março, junho (2 semanas), setembro, outubro e novembro. */
const FIFA = [8, 19, 20, 31, 37, 41];
const WK = {
  LIB_G: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18], // abr–jun
  LIB_SF: [35, 36],                                // out
  LIB_F: 44,                                       // sábado, início de dez
  CDB_QF: [27, 28],                                // ago
  CDB_SF: [32, 33],                                // set
  CDB_F: [39, 40],                                 // out/nov
};
const BR_SLOTS = [[5, '16:00'], [5, '18:30'], [5, '21:00'], [6, '11:00'], [6, '16:00'], [6, '16:00'], [6, '18:30'], [6, '18:30'], [6, '20:30'], [7, '20:00']];
const MID = [[1, '19:00'], [1, '21:30'], [2, '19:00'], [2, '21:30'], [3, '19:00'], [3, '21:30']];

function week0(y) { const d = new Date(y, 0, 25); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; }
function dateAt(y, w, off) { const d = week0(y); d.setDate(d.getDate() + w * 7 + off); return ymd(d); }
function leagueWeeks() { const out = []; for (let w = 0; out.length < 38; w++) if (!FIFA.includes(w)) out.push(w); return out; }

/* ---------- estado ---------- */
function freshState() {
  const teams = {};
  [...TEAMS0, ...SERIEB0].forEach(([id, name, short, c1, c2, rating]) => teams[id] = { name, short, c1, c2, rating });
  return { v: 1, teams, serieB: SERIEB0.map(t => t[0]), seasons: [] };
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { /* ignore */ }
  return freshState();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Não consegui salvar no aparelho: ' + e.message); } }

let S = load();
const ui = {
  tab: 'home', brView: 'tabela', brRound: null, cupView: 'LIB', filter: 'pend', modal: null,
  setupOrder: TEAMS0.map(t => t[0]), setupYear: 2027, scrollJogos: true,
};
const cur = () => S.seasons[S.seasons.length - 1];
const T = id => S.teams[id] || { name: '?', short: '?', c1: '#444', c2: '#888', rating: 70 };

/* ---------- geração de jogos ---------- */
function roundRobin(list) {
  const arr = list.slice(); if (arr.length % 2) arr.push(null);
  const n = arr.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      let a = arr[i], b = arr[n - 1 - i];
      if ((i === 0 && r % 2 === 1) || (i > 0 && i % 2 === 1)) [a, b] = [b, a];
      if (a && b) pairs.push([a, b]);
    }
    rounds.push(pairs);
    arr.splice(1, 0, arr.pop());
  }
  return rounds;
}
function mk(s, c, st, r, leg, h, a, w, off, t) {
  return { id: `${s.year}-${c}-${st}-${r}-${leg}-${h}-${a}`, c, st, r, leg, h, a, d: dateAt(s.year, w, off), t, hg: null, ag: null, ph: null, pa: null };
}

function newSeason(year, serieA, ranking) {
  const s = {
    year, serieA: serieA.slice(), ranking: ranking.slice(), matches: [], promoted: [], closed: false,
    lib: { teams: ranking.slice(0, 5) },
    cdb: { teams: ranking.slice(0, 8), flip: [0, 1, 2].map(() => Math.random() < 0.5) },
  };
  // Brasileirão: turno e returno, 38 rodadas
  const rr = roundRobin(shuffle(serieA.slice()));
  const all = rr.concat(rr.map(r => r.map(([h, a]) => [a, h])));
  const weeks = leagueWeeks();
  all.forEach((pairs, i) => {
    const sl = shuffle(BR_SLOTS.slice());
    pairs.forEach(([h, a], j) => s.matches.push(mk(s, 'BR', 'R', i + 1, 0, h, a, weeks[i], sl[j][0], sl[j][1])));
  });
  // Libertadores: grupo único com os 5, turno e returno
  const lr = roundRobin(shuffle(s.lib.teams.slice()));
  const lall = lr.concat(lr.map(r => r.map(([h, a]) => [a, h])));
  lall.forEach((pairs, i) => {
    const sl = shuffle(MID.slice(2));
    pairs.forEach(([h, a], j) => s.matches.push(mk(s, 'LIB', 'G', i + 1, 0, h, a, WK.LIB_G[i], sl[j][0], sl[j][1])));
  });
  // Copa do Brasil: sorteio das quartas
  const ct = shuffle(s.cdb.teams.slice());
  s.cdb.qf = [[ct[0], ct[1]], [ct[2], ct[3]], [ct[4], ct[5]], [ct[6], ct[7]]];
  reconcile(s);
  s.sb = newSerieB(year, S.serieB);
  return s;
}

/* ---------- Série B (automática) ----------
   20 times, turno e returno nos mesmos fins de semana do Brasileirão.
   Os resultados são sorteados sozinhos conforme o calendário avança;
   os 4 primeiros sobem no fim da temporada. */
const SB_SLOTS = [[4, '19:00'], [4, '21:30'], [5, '16:00'], [5, '17:00'], [5, '18:30'], [5, '20:30'], [6, '16:00'], [6, '18:00'], [7, '19:00'], [7, '21:30']];
function newSerieB(year, ids) {
  const sb = { teams: ids.slice(), matches: [] };
  const rr = roundRobin(shuffle(ids.slice()));
  const all = rr.concat(rr.map(r => r.map(([h, a]) => [a, h])));
  const weeks = leagueWeeks();
  all.forEach((pairs, i) => {
    const sl = shuffle(SB_SLOTS.slice());
    pairs.forEach(([h, a], j) => sb.matches.push({ id: `${year}-SB-${i + 1}-${h}-${a}`, c: 'SB', st: 'R', r: i + 1, leg: 0, h, a, d: dateAt(year, weeks[i], sl[j][0]), t: sl[j][1], hg: null, ag: null }));
  });
  return sb;
}
// Joga sozinho todos os jogos da Série B até a data atual do calendário
// (a data do próximo jogo seu ainda pendente). Quando o Brasileirão acaba, a Série B termina junto.
function syncSerieB(s) {
  if (!s || s.closed) return false;
  if (!s.sb) s.sb = newSerieB(s.year, S.serieB);
  const nextUser = s.matches.filter(m => m.c === 'BR' && !played(m)).sort(byDate)[0];
  const cutoff = nextUser ? nextUser.d : '9999-12-31';
  let changed = false;
  for (const m of s.sb.matches) {
    if (!played(m) && (m.d < cutoff || !nextUser)) { [m.hg, m.ag] = simScore(m.h, m.a); changed = true; }
  }
  return changed;
}
const sbTable = s => s.sb ? standings(s.sb.teams, s.sb.matches) : [];
const sbDone = s => !!s.sb && s.sb.matches.every(played);

/* ---------- mata-mata ---------- */
function tieMatches(s, c, st, r) { return s.matches.filter(m => m.c === c && m.st === st && m.r === r).sort((x, y) => x.leg - y.leg); }
function tieInfo(s, c, st, r, override) {
  const ms = tieMatches(s, c, st, r).map(m => (override && override.id === m.id) ? { ...m, ...override } : m);
  if (!ms.length) return null;
  const a = ms[0].h, b = ms[0].a; let ga = 0, gb = 0, done = true;
  for (const m of ms) {
    if (!played(m)) { done = false; continue; }
    if (m.h === a) { ga += m.hg; gb += m.ag; } else { ga += m.ag; gb += m.hg; }
  }
  const last = ms[ms.length - 1];
  let winner = null, pens = false;
  if (done) {
    if (ga > gb) winner = a; else if (gb > ga) winner = b;
    else { pens = true; if (last.ph != null && last.pa != null && last.ph !== last.pa) winner = last.ph > last.pa ? last.h : last.a; }
  }
  return { a, b, ga, gb, done, winner, pens, ms, last };
}
function ensureTie(s, c, st, r, pair, slotIdx) {
  const ex = s.matches.filter(m => m.c === c && m.st === st && m.r === r);
  const ok = pair[0] && pair[1];
  if (ok && ex.length && ex[0].h === pair[0] && ex[0].a === pair[1]) return;
  if (ex.length) s.matches = s.matches.filter(m => !(m.c === c && m.st === st && m.r === r));
  if (!ok) return;
  if (c === 'LIB' && st === 'F') { s.matches.push(mk(s, c, st, r, 0, pair[0], pair[1], WK.LIB_F, 5, '17:00')); return; }
  const weeks = c === 'LIB' ? WK.LIB_SF : WK['CDB_' + st];
  const slot = MID[slotIdx % MID.length];
  s.matches.push(mk(s, c, st, r, 1, pair[0], pair[1], weeks[0], slot[0], slot[1]));
  s.matches.push(mk(s, c, st, r, 2, pair[1], pair[0], weeks[1], slot[0], slot[1]));
}
function libGroup(s) { return s.matches.filter(m => m.c === 'LIB' && m.st === 'G'); }
function reconcile(s) {
  if (s.cdb) {
    s.cdb.qf.forEach((p, i) => ensureTie(s, 'CDB', 'QF', i, p, 2 + i));
    const qw = [0, 1, 2, 3].map(i => tieInfo(s, 'CDB', 'QF', i)?.winner || null);
    [[qw[0], qw[1]], [qw[2], qw[3]]].forEach((p, i) => ensureTie(s, 'CDB', 'SF', i, s.cdb.flip[i] ? [p[1], p[0]] : p, 3 + i * 2));
    const sw = [0, 1].map(i => tieInfo(s, 'CDB', 'SF', i)?.winner || null);
    ensureTie(s, 'CDB', 'F', 0, s.cdb.flip[2] ? [sw[1], sw[0]] : sw, 3);
  }
  if (s.lib) {
    const g = libGroup(s);
    const seeds = g.every(played) ? standings(s.lib.teams, g, true).map(r => r.id) : [null, null, null, null];
    // melhor campanha decide a volta em casa
    ensureTie(s, 'LIB', 'SF', 0, [seeds[3], seeds[0]], 3);
    ensureTie(s, 'LIB', 'SF', 1, [seeds[2], seeds[1]], 5);
    const w = [0, 1].map(i => tieInfo(s, 'LIB', 'SF', i)?.winner || null);
    let f = w;
    if (w[0] && w[1] && seeds.indexOf(w[1]) < seeds.indexOf(w[0])) f = [w[1], w[0]];
    ensureTie(s, 'LIB', 'F', 0, f, 0);
  }
}
const champ = (s, c) => s[c === 'LIB' ? 'lib' : 'cdb'] ? (tieInfo(s, c, 'F', 0)?.winner || null) : null;
function laterPlayed(s, m) { return m.c !== 'BR' && s.matches.some(x => x.c === m.c && STAGE_ORDER[x.st] > STAGE_ORDER[m.st] && played(x)); }
function isDecisive(m) { return m.c !== 'BR' && m.st !== 'G' && m.leg !== 1; }

/* ---------- classificação ---------- */
function standings(ids, matches, conmebol) {
  const t = {};
  ids.forEach(id => t[id] = { id, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, form: [] });
  matches.filter(played).sort(byDate).forEach(m => {
    const h = t[m.h], a = t[m.a]; if (!h || !a) return;
    h.J++; a.J++; h.GP += m.hg; h.GC += m.ag; a.GP += m.ag; a.GC += m.hg;
    if (m.hg > m.ag) { h.V++; a.D++; h.P += 3; h.form.push('V'); a.form.push('D'); }
    else if (m.hg < m.ag) { a.V++; h.D++; a.P += 3; h.form.push('D'); a.form.push('V'); }
    else { h.E++; a.E++; h.P++; a.P++; h.form.push('E'); a.form.push('E'); }
  });
  const rows = Object.values(t);
  rows.forEach(r => r.SG = r.GP - r.GC);
  // Brasileirão: pontos, vitórias, saldo, gols pró. Conmebol: pontos, saldo, gols pró, vitórias.
  rows.sort((x, y) => conmebol
    ? (y.P - x.P) || (y.SG - x.SG) || (y.GP - x.GP) || (y.V - x.V) || T(x.id).name.localeCompare(T(y.id).name)
    : (y.P - x.P) || (y.V - x.V) || (y.SG - x.SG) || (y.GP - x.GP) || T(x.id).name.localeCompare(T(y.id).name));
  return rows;
}
const brMatches = s => s.matches.filter(m => m.c === 'BR');
const leagueDone = s => brMatches(s).every(played);
const cupsDone = s => (!s.lib || champ(s, 'LIB')) && (!s.cdb || champ(s, 'CDB'));
const brTable = s => standings(s.serieA, brMatches(s));

/* ---------- simulação (🎲 opcional) ---------- */
function poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
function simScore(h, a, neutral) {
  const diff = (T(h).rating - T(a).rating) / 12;
  const home = neutral ? 1.18 : 1.38, away = neutral ? 1.18 : 1.02;
  return [Math.min(poisson(home * Math.exp(diff * 0.35)), 7), Math.min(poisson(away * Math.exp(-diff * 0.35)), 7)];
}
function simPens() { let a = 3 + Math.floor(Math.random() * 3), b = 3 + Math.floor(Math.random() * 3); if (a === b) Math.random() < .5 ? a++ : b++; return [a, b]; }

/* ---------- componentes ---------- */
function txtColor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#111' : '#fff';
}
function badge(id, big) {
  const t = T(id);
  return `<span class="badge${big ? ' big' : ''}" style="background:${t.c1};color:${txtColor(t.c1)};border-color:${t.c2}">${esc(t.short)}</span>`;
}
const tname = id => id ? esc(T(id).name) : 'A definir';
function stageLabel(m) {
  if (m.c === 'BR') return `${m.r}ª rodada`;
  if (m.st === 'G') return `Grupo · ${m.r}ª rodada`;
  const leg = m.leg === 0 ? 'jogo único' : m.leg === 1 ? 'ida' : 'volta';
  return `${STAGE[m.st]} · ${leg}`;
}
function matchRow(m, opts = {}) {
  const p = played(m);
  return `<button class="match${p ? ' done' : ''}" data-act="open" data-id="${m.id}">
    <div class="mmeta">${opts.noTag ? '' : `<span class="tag" style="--c:${COMP[m.c].color}">${COMP[m.c].short}</span>`}
      <span>${stageLabel(m)}</span><span class="dot">·</span><span>${opts.noDate ? '' : fmtShort(m.d) + ' '}${m.t}</span></div>
    <div class="mline">
      <span class="tm home"><span class="nm">${tname(m.h)}</span>${badge(m.h)}</span>
      <span class="score${p ? '' : ' empty'}">${p ? `${m.hg}<i>×</i>${m.ag}` : '<i>×</i>'}</span>
      <span class="tm away">${badge(m.a)}<span class="nm">${tname(m.a)}</span></span>
    </div>
    ${m.ph != null ? `<div class="pens">pênaltis ${m.ph} × ${m.pa}</div>` : ''}
  </button>`;
}
function tieCard(s, c, st, r, title) {
  const ti = tieInfo(s, c, st, r);
  if (!ti) return `<div class="tie pending"><div class="tie-h">${title}</div><div class="muted small">A definir</div></div>`;
  const single = ti.ms.length === 1;
  let foot = '';
  if (ti.done) {
    foot = single ? '' : `Agregado: ${esc(T(ti.a).short)} ${ti.ga} × ${ti.gb} ${esc(T(ti.b).short)}`;
    if (ti.pens && ti.last.ph != null) foot += `${foot ? ' · ' : ''}pênaltis ${ti.last.ph}×${ti.last.pa}`;
    if (ti.winner) foot += `<b class="adv">${st === 'F' ? '🏆 ' : '✔ '}${tname(ti.winner)}</b>`;
  } else if (!single && ti.ms.some(played)) foot = `Agregado parcial: ${esc(T(ti.a).short)} ${ti.ga} × ${ti.gb} ${esc(T(ti.b).short)}`;
  return `<div class="tie"><div class="tie-h">${title}</div>${ti.ms.map(m => matchRow(m, { noTag: true })).join('')}
    ${foot ? `<div class="tie-f">${foot}</div>` : ''}</div>`;
}
function tableHTML(rows, zoneFn, compact) {
  return `<table class="tbl${compact ? ' compact' : ''}"><thead><tr><th>#</th><th class="l">Time</th><th>P</th><th>J</th><th>V</th>${compact ? '' : '<th>E</th><th>D</th><th>GP</th><th>GC</th>'}<th>SG</th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr class="${zoneFn ? zoneFn(i) : ''}"><td class="pos">${i + 1}</td>
    <td class="l team">${badge(r.id)}<span class="nm">${tname(r.id)}</span></td><td class="pts">${r.P}</td><td>${r.J}</td><td>${r.V}</td>
    ${compact ? '' : `<td>${r.E}</td><td>${r.D}</td><td>${r.GP}</td><td>${r.GC}</td>`}<td>${r.SG > 0 ? '+' : ''}${r.SG}</td></tr>`).join('')}
  </tbody></table>`;
}
const brZone = i => i === 0 ? 'z-champ' : i < 5 ? 'z-lib' : i < 8 ? 'z-cdb' : i >= 16 ? 'z-rel' : '';
const legend = `<div class="legend"><span><i class="lg z-champ"></i>Campeão</span><span><i class="lg z-lib"></i>Libertadores (1º–5º)</span><span><i class="lg z-cdb"></i>Copa do Brasil (1º–8º)</span><span><i class="lg z-rel"></i>Rebaixados</span></div>`;

/* ---------- telas ---------- */
function renderTop() {
  const s = cur();
  $('#top').innerHTML = `<div class="top-in"><div><div class="app-t">Campeonatos</div>${s ? `<div class="app-s">Temporada ${s.year}</div>` : ''}</div>
    ${s ? '<button class="icon-btn" data-act="settings" aria-label="Ajustes">⚙️</button>' : ''}</div>`;
  $('#nav').innerHTML = s ? [['home', '🏠', 'Início'], ['jogos', '📅', 'Jogos'], ['br', '⚽', 'Brasileirão'], ['copas', '🏆', 'Copas'], ['hist', '📜', 'Histórico']]
    .map(([k, i, l]) => `<button class="${ui.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}"><span>${i}</span>${l}</button>`).join('') : '';
}

function renderSetup() {
  return `<section class="card"><h2>Nova carreira</h2>
    <p class="muted">Os 20 times da Série A estão abaixo. A ordem define quem joga as copas na <b>1ª temporada</b>: os 5 primeiros vão para a Libertadores e os 8 primeiros para a Copa do Brasil. Depois disso, quem decide é a tabela do Brasileirão que você simular.</p>
    <label class="field">Ano da 1ª temporada <input type="number" id="setupYear" value="${ui.setupYear}" inputmode="numeric"></label>
    <ol class="order">${ui.setupOrder.map((id, i) => `<li class="${i === 0 ? 'z-champ' : i < 5 ? 'z-lib' : i < 8 ? 'z-cdb' : ''}">
      <span class="pos">${i + 1}</span>${badge(id)}<span class="nm">${tname(id)}</span>
      <button class="mini" data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''}>▲</button>
      <button class="mini" data-act="down" data-i="${i}" ${i === ui.setupOrder.length - 1 ? 'disabled' : ''}>▼</button></li>`).join('')}</ol>
    <button class="btn primary full" data-act="start">Começar temporada</button>
    <p class="muted small">Já tem backup? <label class="link">Importar arquivo<input type="file" accept="application/json,.json" data-act="importfile" hidden></label></p>
  </section>`;
}

function phaseText(s, c) {
  if (!s[c === 'LIB' ? 'lib' : 'cdb']) return '—';
  const w = champ(s, c); if (w) return `🏆 ${tname(w)}`;
  const nx = s.matches.filter(m => m.c === c && !played(m)).sort(byDate)[0];
  if (!nx) return 'Aguardando';
  return `${STAGE[nx.st]} · próximo ${fmtShort(nx.d)}`;
}

function renderHome() {
  const s = cur();
  const pend = s.matches.filter(m => !played(m)).sort(byDate);
  const br = brMatches(s), brPlayed = br.filter(played).length;
  const roundsDone = [...new Set(br.map(m => m.r))].filter(r => br.filter(m => m.r === r).every(played)).length;
  let h = '';
  if (pend.length) {
    const d = pend[0].d;
    const day = s.matches.filter(m => m.d === d).sort(byDate);
    h += `<section class="card"><div class="card-h"><span>📅 Próxima data do calendário</span></div><div class="bigdate">${fmtLong(d)}</div>
      ${day.map(m => matchRow(m, { noDate: true })).join('')}</section>`;
  }
  h += `<section class="card"><div class="card-h"><span>Situação ${s.year}</span></div>
    <div class="st-row"><span class="tag" style="--c:${COMP.BR.color}">BR</span><span>Brasileirão</span><b>${leagueDone(s) ? `🏆 ${tname(brTable(s)[0].id)}` : `${roundsDone}/38 rodadas`}</b></div>
    <div class="bar"><i style="width:${(brPlayed / br.length * 100).toFixed(1)}%"></i></div>
    <div class="st-row"><span class="tag" style="--c:${COMP.LIB.color}">LIB</span><span>Libertadores</span><b>${phaseText(s, 'LIB')}</b></div>
    <div class="st-row"><span class="tag" style="--c:${COMP.CDB.color}">CDB</span><span>Copa do Brasil</span><b>${phaseText(s, 'CDB')}</b></div>
    ${s.sb ? `<div class="st-row"><span class="tag" style="--c:${COMP.SB.color}">B</span><span>Série B <small class="muted">(automática)</small></span><b>${sbDone(s) ? `🏆 ${tname(sbTable(s)[0].id)}` : `líder: ${tname(sbTable(s)[0].id)}`}</b></div>` : ''}
  </section>`;
  if (leagueDone(s)) h += renderEndSeason(s);
  else {
    const rows = brTable(s);
    h += `<section class="card"><div class="card-h"><span>Brasileirão — topo e Z4</span><button class="link" data-act="tab" data-tab="br">ver tabela</button></div>
      ${tableHTML(rows.slice(0, 8), brZone, true)}<div class="sep">…</div>${tableHTML(rows.slice(16), i => 'z-rel', true).replace(/<td class="pos">(\d+)<\/td>/g, (_, n) => `<td class="pos">${+n + 16}</td>`)}</section>`;
  }
  return h;
}

function renderEndSeason(s) {
  const rows = brTable(s), order = rows.map(r => r.id), ny = s.year + 1;
  const cupsOk = cupsDone(s), up = sbTable(s).slice(0, 4).map(r => r.id);
  const list = ids => `<div class="chips">${ids.map(id => `<span class="chip">${badge(id)}${tname(id)}</span>`).join('')}</div>`;
  return `<section class="card end"><div class="card-h"><span>🏁 Fim do Brasileirão ${s.year}</span></div>
    <div class="champ">${badge(order[0], true)}<div><div class="muted small">Campeão brasileiro</div><div class="cname">${tname(order[0])}</div></div></div>
    <h4>Libertadores ${ny} <small>(1º ao 5º)</small></h4>${list(order.slice(0, 5))}
    <h4>Copa do Brasil ${ny} <small>(1º ao 8º)</small></h4>${list(order.slice(0, 8))}
    <h4>Rebaixados para a Série B</h4>${list(order.slice(16))}
    <h4>Sobem da Série B <small>(1º ao 4º da Série B)</small></h4>${list(up)}
    ${cupsOk ? '' : '<p class="warn">Termine a Libertadores e a Copa do Brasil desta temporada para virar o ano.</p>'}
    <button class="btn primary full" data-act="nextseason" ${cupsOk ? '' : 'disabled'}>Iniciar temporada ${ny} ▶</button>
  </section>`;
}

function renderJogos() {
  const s = cur();
  const f = ui.filter;
  let ms = s.matches.slice().sort(byDate);
  if (f === 'pend') ms = ms.filter(m => !played(m));
  else if (f !== 'all') ms = ms.filter(m => m.c === f);
  const chips = [['pend', 'Pendentes'], ['all', 'Todos'], ['BR', 'Brasileirão'], ['LIB', 'Libertadores'], ['CDB', 'Copa do Brasil']]
    .map(([k, l]) => `<button class="seg-b${f === k ? ' on' : ''}" data-act="filter" data-v="${k}">${l}</button>`).join('');
  let h = `<div class="seg scroll">${chips}</div>`;
  if (!ms.length) return h + `<p class="empty-msg">Nenhum jogo aqui. ${f === 'pend' ? 'Temporada sem jogos pendentes 🎉' : ''}</p>`;
  const firstPend = s.matches.filter(m => !played(m)).sort(byDate)[0];
  let lastD = '', lastMonth = '';
  for (const m of ms) {
    const month = parseD(m.d).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (month !== lastMonth) { h += `<div class="month">${month}</div>`; lastMonth = month; }
    if (m.d !== lastD) { h += `<div class="day" ${firstPend && m.d === firstPend.d ? 'id="nextday"' : ''}>${fmtShort(m.d)}</div>`; lastD = m.d; }
    h += matchRow(m, { noDate: true });
  }
  return h;
}

function renderBR() {
  const s = cur();
  const seg = `<div class="seg"><button class="seg-b${ui.brView === 'tabela' ? ' on' : ''}" data-act="brview" data-v="tabela">Tabela</button><button class="seg-b${ui.brView === 'rodadas' ? ' on' : ''}" data-act="brview" data-v="rodadas">Rodadas</button><button class="seg-b${ui.brView === 'serieb' ? ' on' : ''}" data-act="brview" data-v="serieb">Série B</button></div>`;
  if (ui.brView === 'serieb') return seg + renderSerieB(s);
  if (ui.brView === 'tabela') return seg + `<section class="card flush">${tableHTML(brTable(s), brZone)}</section>${legend}
    <p class="muted small pad">Desempate: pontos, vitórias, saldo de gols, gols pró.</p>`;
  const br = brMatches(s);
  if (ui.brRound == null) { const p = br.filter(m => !played(m)).sort(byDate)[0]; ui.brRound = p ? p.r : 38; }
  const r = ui.brRound, rm = br.filter(m => m.r === r).sort(byDate);
  const anyPend = rm.some(m => !played(m));
  return seg + `<div class="roundnav"><button class="btn" data-act="round" data-d="-1" ${r <= 1 ? 'disabled' : ''}>‹</button>
    <div><b>${r}ª rodada</b><div class="muted small">${fmtShort(rm[0].d)} – ${fmtShort(rm[rm.length - 1].d)}</div></div>
    <button class="btn" data-act="round" data-d="1" ${r >= 38 ? 'disabled' : ''}>›</button></div>
    ${rm.map(m => matchRow(m, { noTag: true })).join('')}
    ${anyPend ? '<button class="btn ghost full" data-act="simround">🎲 Sortear placares que faltam nesta rodada</button>' : ''}`;
}

function sbRow(m) {
  const p = played(m);
  return `<div class="match sb${p ? ' done' : ''}"><div class="mmeta"><span>${m.r}ª rodada</span><span class="dot">·</span><span>${fmtShort(m.d)} ${m.t}</span></div>
    <div class="mline"><span class="tm home"><span class="nm">${tname(m.h)}</span>${badge(m.h)}</span>
    <span class="score${p ? '' : ' empty'}">${p ? `${m.hg}<i>×</i>${m.ag}` : '<i>×</i>'}</span>
    <span class="tm away">${badge(m.a)}<span class="nm">${tname(m.a)}</span></span></div></div>`;
}
function renderSerieB(s) {
  if (!s.sb) return '<p class="empty-msg">Série B indisponível.</p>';
  const ms = s.sb.matches;
  const last = ms.filter(played).sort(byDate).pop();
  const nxt = ms.filter(m => !played(m)).sort(byDate)[0];
  let h = `<p class="muted small pad">A Série B joga sozinha: os resultados aparecem conforme o calendário avança. Os 4 primeiros sobem.</p>
    <section class="card flush">${tableHTML(sbTable(s), i => i < 4 ? 'z-up' : '')}</section>
    <div class="legend"><span><i class="lg z-up"></i>Acesso à Série A (1º–4º)</span></div>`;
  if (last) h += `<h3 class="sec">Última rodada · ${last.r}ª</h3>` + ms.filter(m => m.r === last.r).sort(byDate).map(sbRow).join('');
  if (nxt && (!last || nxt.r !== last.r)) h += `<h3 class="sec">Próxima rodada · ${nxt.r}ª</h3>` + ms.filter(m => m.r === nxt.r).sort(byDate).map(sbRow).join('');
  return h;
}

function renderCopas() {
  const s = cur();
  const seg = `<div class="seg"><button class="seg-b${ui.cupView === 'LIB' ? ' on' : ''}" data-act="cupview" data-v="LIB">Libertadores</button><button class="seg-b${ui.cupView === 'CDB' ? ' on' : ''}" data-act="cupview" data-v="CDB">Copa do Brasil</button></div>`;
  let h = seg;
  const w = champ(s, ui.cupView);
  if (w) h += `<section class="card champ-card">${badge(w, true)}<div><div class="muted small">Campeão ${COMP[ui.cupView].name} ${s.year}</div><div class="cname">${tname(w)}</div></div></section>`;
  if (ui.cupView === 'LIB') {
    const g = libGroup(s);
    const rows = standings(s.lib.teams, g, true);
    h += `<section class="card flush"><div class="card-h pad"><span>Fase de grupos — os 4 primeiros vão à semi</span></div>${tableHTML(rows, i => i < 4 ? 'z-lib' : '')}</section>`;
    h += `<h3 class="sec">Semifinais <small>(volta na casa de quem fez melhor campanha)</small></h3>${tieCard(s, 'LIB', 'SF', 0, 'Semifinal 1 · 1º × 4º')}${tieCard(s, 'LIB', 'SF', 1, 'Semifinal 2 · 2º × 3º')}`;
    h += `<h3 class="sec">Final <small>(jogo único)</small></h3>${tieCard(s, 'LIB', 'F', 0, 'Final')}`;
    h += `<h3 class="sec">Jogos da fase de grupos</h3>`;
    for (let r = 1; r <= 10; r++) h += `<div class="day">${r}ª rodada</div>` + g.filter(m => m.r === r).sort(byDate).map(m => matchRow(m, { noTag: true })).join('');
  } else {
    h += `<p class="muted small pad">Mata-mata com ida e volta em todas as fases. Empate no agregado vai para os pênaltis.</p>`;
    h += `<h3 class="sec">Quartas de final</h3>` + [0, 1, 2, 3].map(i => tieCard(s, 'CDB', 'QF', i, `Confronto ${i + 1}`)).join('');
    h += `<h3 class="sec">Semifinais</h3>` + tieCard(s, 'CDB', 'SF', 0, 'Semifinal 1 · vencedores C1 × C2') + tieCard(s, 'CDB', 'SF', 1, 'Semifinal 2 · vencedores C3 × C4');
    h += `<h3 class="sec">Final</h3>` + tieCard(s, 'CDB', 'F', 0, 'Final');
  }
  return h;
}

function seasonSummary(s) {
  const done = leagueDone(s), tbl = done ? brTable(s) : null;
  return { year: s.year, done, br: tbl && tbl[0].id, vice: tbl && tbl[1].id, lib: champ(s, 'LIB'), cdb: champ(s, 'CDB'), rel: tbl ? tbl.slice(16).map(r => r.id) : [], promo: s.closed ? s.promoted : [], sb: sbDone(s) ? sbTable(s)[0].id : null, hasSB: !!s.sb };
}
function renderHist() {
  const sums = S.seasons.map(seasonSummary);
  const count = {};
  const add = (id, k) => { if (!id) return; count[id] = count[id] || { BR: 0, LIB: 0, CDB: 0 }; count[id][k]++; };
  sums.forEach(x => { add(x.br, 'BR'); add(x.lib, 'LIB'); add(x.cdb, 'CDB'); });
  const rank = Object.entries(count).map(([id, c]) => ({ id, ...c, tot: c.BR + c.LIB + c.CDB }))
    .sort((a, b) => b.tot - a.tot || b.BR - a.BR || b.LIB - a.LIB || T(a.id).name.localeCompare(T(b.id).name));
  let h = `<section class="card flush"><div class="card-h pad"><span>🏆 Ranking de títulos</span></div>`;
  h += rank.length ? `<table class="tbl"><thead><tr><th>#</th><th class="l">Time</th><th>BR</th><th>LIB</th><th>CDB</th><th>Total</th></tr></thead><tbody>
    ${rank.map((r, i) => `<tr><td class="pos">${i + 1}</td><td class="l team">${badge(r.id)}<span class="nm">${tname(r.id)}</span></td><td>${r.BR}</td><td>${r.LIB}</td><td>${r.CDB}</td><td class="pts">${r.tot}</td></tr>`).join('')}
    </tbody></table>` : '<p class="muted pad">Nenhum título decidido ainda.</p>';
  h += `</section>`;
  for (const x of sums.slice().reverse()) {
    const line = (lbl, color, id, extra) => `<div class="hl"><span class="tag" style="--c:${color}">${lbl}</span>${id ? `${badge(id)}<b>${tname(id)}</b>${extra || ''}` : '<span class="muted">em andamento</span>'}</div>`;
    h += `<section class="card"><div class="card-h"><span>Temporada ${x.year}</span>${x.done ? `<button class="link" data-act="season" data-year="${x.year}">tabela final</button>` : ''}</div>
      ${line('BR', COMP.BR.color, x.br, x.vice ? `<span class="muted small">vice: ${tname(x.vice)}</span>` : '')}
      ${line('LIB', COMP.LIB.color, x.lib)}${line('CDB', COMP.CDB.color, x.cdb)}${x.hasSB ? line('B', COMP.SB.color, x.sb) : ''}
      ${x.rel.length ? `<div class="muted small mt">⬇ Rebaixados: ${x.rel.map(tname).join(', ')}</div>` : ''}
      ${x.promo.length ? `<div class="muted small">⬆ Subiram: ${x.promo.map(tname).join(', ')}</div>` : ''}</section>`;
  }
  return h;
}

/* ---------- modais ---------- */
function renderModal() {
  const el = $('#modal'), md = ui.modal;
  if (!md) { el.innerHTML = ''; document.body.classList.remove('locked'); return; }
  document.body.classList.add('locked');
  let inner = '';
  if (md.type === 'match') inner = modalMatch(md);
  else if (md.type === 'settings') inner = modalSettings();
  else if (md.type === 'season') {
    const s = S.seasons.find(x => x.year === md.year);
    inner = `<div class="sheet-h"><b>Brasileirão ${md.year} — tabela final</b><button class="icon-btn" data-act="close">✕</button></div>${tableHTML(brTable(s), brZone)}${legend}`;
  }
  el.innerHTML = `<div class="overlay" data-act="close-ov"><div class="sheet">${inner}</div></div>`;
}
function stepper(k, v) {
  return `<div class="stepper"><button data-act="step" data-k="${k}" data-d="-1">−</button><span>${v == null ? '–' : v}</span><button data-act="step" data-k="${k}" data-d="1">+</button></div>`;
}
function modalMatch(md) {
  const s = cur(), m = s.matches.find(x => x.id === md.id);
  if (!m) return '<p>Jogo não encontrado.</p>';
  const locked = s.closed || laterPlayed(s, m);
  let pensHTML = '';
  let aggTxt = '';
  if (isDecisive(m) && md.hg != null && md.ag != null) {
    const ti = tieInfo(s, m.c, m.st, m.r, { id: m.id, hg: md.hg, ag: md.ag, ph: md.ph, pa: md.pa });
    if (ti.ms.length > 1) aggTxt = `<div class="agg">Agregado: ${esc(T(ti.a).short)} ${ti.ga} × ${ti.gb} ${esc(T(ti.b).short)}</div>`;
    if (ti.done && ti.ga === ti.gb) pensHTML = `<div class="pens-box"><div class="muted small">Empate${ti.ms.length > 1 ? ' no agregado' : ''} — disputa de pênaltis</div>
      <div class="score-edit">${stepper('ph', md.ph)}<span class="x">×</span>${stepper('pa', md.pa)}</div></div>`;
  }
  return `<div class="sheet-h"><div><span class="tag" style="--c:${COMP[m.c].color}">${COMP[m.c].short}</span> <b>${COMP[m.c].name}</b><div class="muted small">${stageLabel(m)} · ${fmtLong(m.d)} · ${m.t}${m.c === 'LIB' && m.st === 'F' ? ' · campo neutro' : ''}</div></div><button class="icon-btn" data-act="close">✕</button></div>
    <div class="teams-edit">
      <div class="te">${badge(m.h, true)}<div class="nm">${tname(m.h)}</div><div class="muted small">mandante</div></div>
      <div class="te">${badge(m.a, true)}<div class="nm">${tname(m.a)}</div><div class="muted small">visitante</div></div>
    </div>
    ${locked ? `<p class="warn">${s.closed ? 'Temporada encerrada — resultado bloqueado.' : 'Este resultado já definiu a fase seguinte, que tem jogos lançados. Apague os resultados da fase seguinte para poder mudar.'}</p>
      <div class="final-score">${played(m) ? `${m.hg} × ${m.ag}` : '–'}</div>` :
      `<div class="score-edit">${stepper('hg', md.hg)}<span class="x">×</span>${stepper('ag', md.ag)}</div>${aggTxt}${pensHTML}
      <div class="actions"><button class="btn" data-act="dice">🎲 Sortear</button>${played(m) ? '<button class="btn ghost" data-act="clear">Apagar</button>' : ''}<button class="btn primary" data-act="save">Salvar</button></div>`}`;
}
function modalSettings() {
  const ids = Object.keys(S.teams).sort((a, b) => T(a).name.localeCompare(T(b).name));
  return `<div class="sheet-h"><b>Ajustes</b><button class="icon-btn" data-act="close">✕</button></div>
    <h4>Backup</h4><p class="muted small">Os dados ficam só neste aparelho. Faça backup de vez em quando.</p>
    <div class="actions wrap"><button class="btn" data-act="export">⬇️ Baixar backup</button><button class="btn" data-act="copy">📋 Copiar backup</button>
      <label class="btn">⬆️ Importar<input type="file" accept="application/json,.json" data-act="importfile" hidden></label></div>
    <details><summary>Colar backup (texto)</summary><textarea id="pasteBackup" rows="4" placeholder="Cole aqui o texto do backup"></textarea><button class="btn full" data-act="importtext">Importar texto</button></details>
    <h4>Times</h4><p class="muted small">Renomeie times ou siglas. As mudanças valem para todo o histórico.</p>
    <div class="rename">${ids.map(id => `<div class="rn">${badge(id)}<input data-rename="${id}" data-f="name" value="${esc(T(id).name)}"><input class="sig" data-rename="${id}" data-f="short" maxlength="4" value="${esc(T(id).short)}"></div>`).join('')}</div>
    <h4>Zona de perigo</h4><button class="btn danger full" data-act="reset">Apagar tudo e recomeçar</button>`;
}

/* ---------- render ---------- */
function render() {
  const s = cur();
  if (syncSerieB(s)) save();
  renderTop();
  let h;
  if (!s) h = renderSetup();
  else if (ui.tab === 'home') h = renderHome();
  else if (ui.tab === 'jogos') h = renderJogos();
  else if (ui.tab === 'br') h = renderBR();
  else if (ui.tab === 'copas') h = renderCopas();
  else h = renderHist();
  $('#main').innerHTML = h;
  renderModal();
  if (s && ui.tab === 'jogos' && ui.scrollJogos) {
    ui.scrollJogos = false;
    const nd = document.getElementById('nextday');
    if (nd && ui.filter !== 'pend') nd.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
  }
}

/* ---------- ações ---------- */
function saveMatch() {
  const s = cur(), md = ui.modal, m = s.matches.find(x => x.id === md.id);
  if (md.hg == null || md.ag == null) { alert('Coloque o placar dos dois times.'); return; }
  let ph = null, pa = null;
  if (isDecisive(m)) {
    const ti = tieInfo(s, m.c, m.st, m.r, { id: m.id, hg: md.hg, ag: md.ag, ph: md.ph, pa: md.pa });
    if (ti.done && ti.ga === ti.gb) {
      if (md.ph == null || md.pa == null || md.ph === md.pa) { alert('Empate no confronto: coloque o placar dos pênaltis (não pode empatar).'); return; }
      ph = md.ph; pa = md.pa;
    }
  }
  Object.assign(m, { hg: md.hg, ag: md.ag, ph, pa });
  afterResult(s, m);
  ui.modal = null; save(); render();
}
function afterResult(s, m) {
  // se um jogo de ida mudou e a volta tinha pênaltis que não fazem mais sentido, limpa
  if (m.c !== 'BR' && m.st !== 'G') {
    const ti = tieInfo(s, m.c, m.st, m.r);
    if (ti && ti.done && ti.ga !== ti.gb) { ti.last.ph = null; ti.last.pa = null; }
    if (ti && ti.done && ti.ga === ti.gb && ti.last.ph == null) { /* ficou pendente de pênaltis */ }
  }
  reconcile(s);
}
function clearMatch() {
  const s = cur(), m = s.matches.find(x => x.id === ui.modal.id);
  Object.assign(m, { hg: null, ag: null, ph: null, pa: null });
  // se a volta de um confronto já tinha pênaltis e a ida foi apagada, mantém; reconcile cuida da fase seguinte
  reconcile(s); ui.modal = null; save(); render();
}
function simFill(m) {
  const s = cur();
  const [h, a] = simScore(m.h, m.a, m.c === 'LIB' && m.st === 'F');
  m.hg = h; m.ag = a; m.ph = m.pa = null;
  if (isDecisive(m)) { const ti = tieInfo(s, m.c, m.st, m.r); if (ti.done && ti.ga === ti.gb) [m.ph, m.pa] = simPens(); }
}
function startCareer() {
  const y = parseInt(document.getElementById('setupYear').value, 10) || 2027;
  const order = ui.setupOrder.slice();
  S = freshState();
  S.seasons.push(newSeason(y, order, order));
  ui.tab = 'home'; save(); render(); window.scrollTo(0, 0);
}
function nextSeason() {
  const s = cur();
  syncSerieB(s);
  if (!leagueDone(s) || !cupsDone(s) || !sbDone(s)) return;
  const order = brTable(s).map(r => r.id);
  s.promoted = sbTable(s).slice(0, 4).map(r => r.id);
  const releg = order.slice(16);
  order.forEach((id, i) => { const t = S.teams[id]; t.rating = Math.round(t.rating * 0.7 + (86 - i * 0.9) * 0.3); });
  releg.forEach(id => S.teams[id].rating -= 2);
  S.serieB = s.sb.teams.filter(x => !s.promoted.includes(x)).concat(releg);
  s.closed = true;
  const serieA = order.slice(0, 16).concat(s.promoted);
  S.seasons.push(newSeason(s.year + 1, serieA, order));
  ui.tab = 'home'; ui.brRound = null; save(); render(); window.scrollTo(0, 0);
}
function importData(txt) {
  try {
    const d = JSON.parse(txt);
    if (!d || !d.teams || !Array.isArray(d.seasons)) throw new Error('arquivo inválido');
    if (!confirm('Substituir os dados atuais pelo backup?')) return;
    S = d; save(); ui.modal = null; ui.tab = 'home'; render();
  } catch (e) { alert('Não foi possível importar: ' + e.message); }
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, s = cur();
  if (act === 'close-ov') { if (e.target === el) { ui.modal = null; render(); } return; }
  switch (act) {
    case 'tab': ui.tab = el.dataset.tab; ui.scrollJogos = true; render(); window.scrollTo(0, 0); break;
    case 'open': { const m = s.matches.find(x => x.id === el.dataset.id); ui.modal = { type: 'match', id: m.id, hg: m.hg ?? 0, ag: m.ag ?? 0, ph: m.ph, pa: m.pa }; renderModal(); break; }
    case 'step': { const k = el.dataset.k, d = +el.dataset.d; ui.modal[k] = Math.max(0, Math.min(30, (ui.modal[k] ?? 0) + d)); if ((k === 'ph' || k === 'pa')) { const o = k === 'ph' ? 'pa' : 'ph'; if (ui.modal[o] == null) ui.modal[o] = 0; } renderModal(); break; }
    case 'dice': { const m = s.matches.find(x => x.id === ui.modal.id); const [h, a] = simScore(m.h, m.a, m.c === 'LIB' && m.st === 'F'); Object.assign(ui.modal, { hg: h, ag: a, ph: null, pa: null });
      if (isDecisive(m)) { const ti = tieInfo(s, m.c, m.st, m.r, { id: m.id, hg: h, ag: a }); if (ti.done && ti.ga === ti.gb) [ui.modal.ph, ui.modal.pa] = simPens(); } renderModal(); break; }
    case 'save': saveMatch(); break;
    case 'clear': clearMatch(); break;
    case 'close': ui.modal = null; render(); break;
    case 'filter': ui.filter = el.dataset.v; ui.scrollJogos = true; render(); break;
    case 'brview': ui.brView = el.dataset.v; render(); break;
    case 'round': ui.brRound = Math.max(1, Math.min(38, ui.brRound + +el.dataset.d)); render(); break;
    case 'simround': brMatches(s).filter(m => m.r === ui.brRound && !played(m)).forEach(simFill); save(); render(); break;
    case 'cupview': ui.cupView = el.dataset.v; render(); break;
    case 'nextseason': if (confirm(`Encerrar ${s.year} e começar ${s.year + 1}?`)) nextSeason(); break;
    case 'settings': ui.modal = { type: 'settings' }; renderModal(); break;
    case 'season': ui.modal = { type: 'season', year: +el.dataset.year }; renderModal(); break;
    case 'export': { const blob = new Blob([JSON.stringify(S)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `campeonatos-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); break; }
    case 'copy': navigator.clipboard?.writeText(JSON.stringify(S)).then(() => alert('Backup copiado! Cole em um lugar seguro (Notas, por exemplo).'), () => alert('Não consegui copiar.')); break;
    case 'importtext': importData(document.getElementById('pasteBackup').value); break;
    case 'reset': if (confirm('Apagar TODAS as temporadas e o histórico?') && confirm('Tem certeza? Não dá para desfazer.')) { localStorage.removeItem(KEY); S = freshState(); ui.modal = null; ui.setupOrder = TEAMS0.map(t => t[0]); render(); } break;
    case 'up': case 'down': { const i = +el.dataset.i, j = act === 'up' ? i - 1 : i + 1; const o = ui.setupOrder; [o[i], o[j]] = [o[j], o[i]]; const y = document.getElementById('setupYear'); if (y) ui.setupYear = +y.value || ui.setupYear; render(); break; }
    case 'start': startCareer(); break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.rename) { const t = S.teams[el.dataset.rename]; const v = el.value.trim(); if (v) { t[el.dataset.f] = el.dataset.f === 'short' ? v.toUpperCase() : v; save(); renderTop(); } }
  if (el.dataset.act === 'importfile' && el.files[0]) { const r = new FileReader(); r.onload = () => importData(r.result); r.readAsText(el.files[0]); }
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
render();
