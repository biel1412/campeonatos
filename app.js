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
  WC:  { name: 'Copa do Mundo',  short: 'COPA', color: '#a855f7' },
  LL:  { name: 'La Liga',        short: 'ESP', color: '#f97316' },
};
const STAGE = { R: 'Rodada', G: 'Fase de grupos', R32: '16 avos de final', R16: 'Oitavas de final', QF: 'Quartas de final', SF: 'Semifinal', '3P': 'Disputa de 3º lugar', F: 'Final' };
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
  return { v: 1, teams, serieB: SERIEB0.map(t => t[0]), seasons: [], wcs: [] };
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { /* ignore */ }
  return freshState();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Não consegui salvar no aparelho: ' + e.message); } }

let S = load();
const ui = {
  tab: 'home', llView: 'tabela', llRound: null, wcView: 'grupos', wcNew: false, wcSel: null, wcYear: null, brView: 'tabela', brRound: null, cupView: 'LIB', filter: 'pend', modal: null,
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

/* ---------- Copa do Mundo ----------
   Formato de 2026: 48 seleções, 12 grupos de 4 (jogos em campo neutro).
   Passam os 2 primeiros de cada grupo + os 8 melhores 3º → 16 avos, oitavas, quartas, semi,
   disputa de 3º e final. No mata-mata, empate após a prorrogação vai para os pênaltis. */
// id, nome, sigla, bandeira, força, está na Copa 2026
const NATIONS = [
  ['n-bra', 'Brasil', 'BRA', '🇧🇷', 88, 1], ['n-arg', 'Argentina', 'ARG', '🇦🇷', 90, 1], ['n-uru', 'Uruguai', 'URU', '🇺🇾', 83, 1],
  ['n-col', 'Colômbia', 'COL', '🇨🇴', 83, 1], ['n-ecu', 'Equador', 'ECU', '🇪🇨', 80, 1], ['n-par', 'Paraguai', 'PAR', '🇵🇾', 77, 1],
  ['n-usa', 'Estados Unidos', 'USA', '🇺🇸', 80, 1], ['n-mex', 'México', 'MEX', '🇲🇽', 80, 1], ['n-can', 'Canadá', 'CAN', '🇨🇦', 77, 1],
  ['n-pan', 'Panamá', 'PAN', '🇵🇦', 72, 1], ['n-hai', 'Haiti', 'HAI', '🇭🇹', 64, 1], ['n-cuw', 'Curaçao', 'CUW', '🇨🇼', 65, 1],
  ['n-esp', 'Espanha', 'ESP', '🇪🇸', 91, 1], ['n-fra', 'França', 'FRA', '🇫🇷', 90, 1], ['n-eng', 'Inglaterra', 'ENG', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 89, 1],
  ['n-por', 'Portugal', 'POR', '🇵🇹', 87, 1], ['n-ger', 'Alemanha', 'GER', '🇩🇪', 86, 1], ['n-ned', 'Holanda', 'NED', '🇳🇱', 85, 1],
  ['n-bel', 'Bélgica', 'BEL', '🇧🇪', 83, 1], ['n-cro', 'Croácia', 'CRO', '🇭🇷', 82, 1], ['n-nor', 'Noruega', 'NOR', '🇳🇴', 80, 1],
  ['n-sui', 'Suíça', 'SUI', '🇨🇭', 80, 1], ['n-aut', 'Áustria', 'AUT', '🇦🇹', 79, 1], ['n-tur', 'Turquia', 'TUR', '🇹🇷', 78, 1],
  ['n-swe', 'Suécia', 'SWE', '🇸🇪', 76, 1], ['n-cze', 'Tchéquia', 'CZE', '🇨🇿', 75, 1], ['n-sco', 'Escócia', 'SCO', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 74, 1],
  ['n-bih', 'Bósnia', 'BIH', '🇧🇦', 72, 1], ['n-mar', 'Marrocos', 'MAR', '🇲🇦', 83, 1], ['n-sen', 'Senegal', 'SEN', '🇸🇳', 79, 1],
  ['n-civ', 'Costa do Marfim', 'CIV', '🇨🇮', 77, 1], ['n-egy', 'Egito', 'EGY', '🇪🇬', 75, 1], ['n-alg', 'Argélia', 'ALG', '🇩🇿', 75, 1],
  ['n-tun', 'Tunísia', 'TUN', '🇹🇳', 72, 1], ['n-gha', 'Gana', 'GHA', '🇬🇭', 72, 1], ['n-cod', 'RD Congo', 'COD', '🇨🇩', 71, 1],
  ['n-rsa', 'África do Sul', 'RSA', '🇿🇦', 70, 1], ['n-cpv', 'Cabo Verde', 'CPV', '🇨🇻', 68, 1], ['n-jpn', 'Japão', 'JPN', '🇯🇵', 81, 1],
  ['n-kor', 'Coreia do Sul', 'KOR', '🇰🇷', 78, 1], ['n-irn', 'Irã', 'IRN', '🇮🇷', 75, 1], ['n-aus', 'Austrália', 'AUS', '🇦🇺', 75, 1],
  ['n-uzb', 'Uzbequistão', 'UZB', '🇺🇿', 70, 1], ['n-ksa', 'Arábia Saudita', 'KSA', '🇸🇦', 70, 1], ['n-jor', 'Jordânia', 'JOR', '🇯🇴', 68, 1],
  ['n-qat', 'Catar', 'QAT', '🇶🇦', 68, 1], ['n-irq', 'Iraque', 'IRQ', '🇮🇶', 68, 1], ['n-nzl', 'Nova Zelândia', 'NZL', '🇳🇿', 65, 1],
  ['n-ita', 'Itália', 'ITA', '🇮🇹', 84, 0], ['n-den', 'Dinamarca', 'DEN', '🇩🇰', 80, 0], ['n-pol', 'Polônia', 'POL', '🇵🇱', 76, 0],
  ['n-srb', 'Sérvia', 'SRB', '🇷🇸', 76, 0], ['n-ukr', 'Ucrânia', 'UKR', '🇺🇦', 76, 0], ['n-nga', 'Nigéria', 'NGA', '🇳🇬', 76, 0],
  ['n-cmr', 'Camarões', 'CMR', '🇨🇲', 74, 0], ['n-chi', 'Chile', 'CHI', '🇨🇱', 74, 0], ['n-gre', 'Grécia', 'GRC', '🇬🇷', 73, 0],
  ['n-per', 'Peru', 'PER', '🇵🇪', 72, 0], ['n-ven', 'Venezuela', 'VEN', '🇻🇪', 72, 0], ['n-wal', 'País de Gales', 'WAL', '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 72, 0],
  ['n-irl', 'Irlanda', 'IRL', '🇮🇪', 71, 0], ['n-crc', 'Costa Rica', 'CRC', '🇨🇷', 70, 0], ['n-jam', 'Jamaica', 'JAM', '🇯🇲', 67, 0],
  ['n-bol', 'Bolívia', 'BOL', '🇧🇴', 66, 0],
];
const WC2026 = NATIONS.filter(n => n[5]).map(n => n[0]);
const GROUPS = 'ABCDEFGHIJKL';
const WC_ORDER = { G: 0, R32: 1, R16: 2, QF: 3, SF: 4, '3P': 5, F: 5 };
const WC_KO = [['R32', 16, [17, 18, 19, 20, 21, 22]], ['R16', 8, [24, 25, 26, 27]], ['QF', 4, [29, 30]], ['SF', 2, [33, 34]], ['3P', 1, [37]], ['F', 1, [38]]];
const DAY_TIMES = { 1: ['16:00'], 2: ['16:00', '20:00'], 3: ['13:00', '17:00', '21:00'], 4: ['13:00', '16:00', '19:00', '22:00'], 5: ['12:00', '14:30', '17:00', '19:30', '22:00'], 6: ['11:00', '13:00', '15:00', '17:00', '19:00', '21:00'] };

function addNations(st) { NATIONS.forEach(([id, name, short, flag, rating]) => { if (!st.teams[id]) st.teams[id] = { name, short, flag, rating, c1: '#1e293b', c2: '#334155' }; }); if (!st.wcs) st.wcs = []; }
function wcStart(y) { const d = new Date(y, 5, 11); while (d.getDay() !== 4) d.setDate(d.getDate() + 1); return d; }
function wcDay(w, n) { const d = wcStart(w.year); d.setDate(d.getDate() + n); return ymd(d); }
const curWC = () => (S.wcs && S.wcs.length) ? S.wcs[S.wcs.length - 1] : null;
const wcGroupMatches = (w, g) => w.matches.filter(m => m.st === 'G' && m.g === g);
const wcDone = w => !!(w && tieInfo(w, 'WC', 'F', 0)?.winner);

function createWC(year, ids) {
  const w = { wc: true, year, teams: ids.slice(), groups: [], matches: [] };
  // potes pela força: o 1º pote tem as 12 mais fortes, e assim por diante
  const sorted = ids.slice().sort((a, b) => T(b).rating - T(a).rating);
  for (let g = 0; g < 12; g++) w.groups.push([]);
  for (let p = 0; p < 4; p++) shuffle(sorted.slice(p * 12, p * 12 + 12)).forEach((id, g) => w.groups[g].push(id));
  const slots = []; // [dia, matches[], simultâneo]
  w.groups.forEach((gr, g) => {
    const [a, b, c, d] = gr;
    const md = [[[a, b], [c, d]], [[a, c], [d, b]], [[d, a], [b, c]]];
    const base = [0, 6, 11], span = [6, 5, 6];
    md.forEach((pairs, k) => {
      const day = base[k] + Math.floor(g * span[k] / 12);
      const ms = pairs.map(([h, x], j) => ({ id: `WC${year}-G-${g}-${k}-${j}`, c: 'WC', st: 'G', g, r: k + 1, leg: 0, h, a: x, d: wcDay(w, day), t: '', hg: null, ag: null, ph: null, pa: null }));
      w.matches.push(...ms);
      if (k === 2) slots.push([day, ms]); else ms.forEach(m => slots.push([day, [m]]));
    });
  });
  // horários: espalha os jogos de cada dia; na 3ª rodada os dois jogos do grupo são no mesmo horário
  const byDay = {};
  slots.forEach(s => (byDay[s[0]] = byDay[s[0]] || []).push(s[1]));
  Object.values(byDay).forEach(list => { const times = DAY_TIMES[Math.min(list.length, 6)]; list.forEach((ms, i) => ms.forEach(m => m.t = times[i % times.length])); });
  return w;
}

function bracketOrder(n) { let o = [1, 2]; while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(s => [s, m - s]); } return o; }
function ensureKO(w, st, r, pair, day, time) {
  const ex = w.matches.filter(m => m.st === st && m.r === r);
  const ok = pair[0] && pair[1];
  if (ok && ex.length && ex[0].h === pair[0] && ex[0].a === pair[1]) return;
  if (ex.length) w.matches = w.matches.filter(m => !(m.st === st && m.r === r));
  if (ok) w.matches.push({ id: `WC${w.year}-${st}-${r}-${pair[0]}-${pair[1]}`, c: 'WC', st, r, leg: 0, h: pair[0], a: pair[1], d: wcDay(w, day), t: time, hg: null, ag: null, ph: null, pa: null });
}
function wcThirds(w) {
  return w.groups.map((gr, g) => ({ ...standings(gr, wcGroupMatches(w, g), true)[2], g }))
    .sort((x, y) => (y.P - x.P) || (y.SG - x.SG) || (y.GP - x.GP) || T(x.id).name.localeCompare(T(y.id).name));
}
function reconcileWC(w) {
  const groupDone = w.matches.filter(m => m.st === 'G').every(played);
  let r32 = Array(16).fill([null, null]);
  if (groupDone) {
    const tab = w.groups.map((gr, g) => standings(gr, wcGroupMatches(w, g), true).map(r => ({ ...r, g })));
    const rank = arr => arr.sort((x, y) => (y.P - x.P) || (y.SG - x.SG) || (y.GP - x.GP) || T(x.id).name.localeCompare(T(y.id).name));
    const seeds = [...rank(tab.map(t => t[0])), ...rank(tab.map(t => t[1])), ...rank(tab.map(t => t[2])).slice(0, 8)];
    const order = bracketOrder(32).map(i => seeds[i - 1]);
    const pairs = []; for (let i = 0; i < 32; i += 2) pairs.push([order[i], order[i + 1]]);
    // evita repetir confronto do mesmo grupo logo nos 16 avos
    for (let i = 0; i < pairs.length; i++) if (pairs[i][0].g === pairs[i][1].g) {
      for (let j = 0; j < pairs.length; j++) if (j !== i && pairs[j][1].g !== pairs[i][0].g && pairs[i][1].g !== pairs[j][0].g) { [pairs[i][1], pairs[j][1]] = [pairs[j][1], pairs[i][1]]; break; }
    }
    r32 = pairs.map(p => [p[0].id, p[1].id]);
  }
  let prev = r32;
  WC_KO.forEach(([st, n, days]) => {
    const perDay = Math.ceil(n / days.length), times = DAY_TIMES[perDay];
    let pairs = prev;
    if (st === '3P') { const sf = [0, 1].map(i => tieInfo(w, 'WC', 'SF', i)); pairs = [sf.map(t => t && t.winner ? (t.winner === t.a ? t.b : t.a) : null)]; }
    for (let i = 0; i < n; i++) ensureKO(w, st, i, pairs[i] || [null, null], days[Math.floor(i / perDay)], times[i % perDay]);
    if (st !== '3P' && st !== 'F') { const win = [...Array(n).keys()].map(i => tieInfo(w, 'WC', st, i)?.winner || null); prev = []; for (let i = 0; i < n; i += 2) prev.push([win[i], win[i + 1]]); }
  });
}
function wcPodium(w) {
  const f = tieInfo(w, 'WC', 'F', 0), t3 = tieInfo(w, 'WC', '3P', 0);
  return { champ: f?.winner || null, vice: f?.winner ? (f.winner === f.a ? f.b : f.a) : null, third: t3?.winner || null };
}
function wcNextYear() { let y = Math.max(cur()?.year || 2027, ...(S.wcs || []).map(w => w.year + 1)); while (y % 4 !== 2) y++; return y; }

function renderWC() {
  const w = curWC();
  if (!w || ui.wcNew) return renderWCCreate();
  const pod = wcPodium(w);
  const seg = [['grupos', 'Grupos'], ['mata', 'Mata-mata'], ['jogos', 'Jogos']].map(([k, l]) => `<button class="seg-b${ui.wcView === k ? ' on' : ''}" data-act="wcview" data-v="${k}">${l}</button>`).join('');
  let h = `<section class="card wc-head"><div class="card-h"><span>🌍 Copa do Mundo ${w.year}</span><span>${fmtShort(w.matches.filter(m => m.st === 'G').sort(byDate)[0].d)} – ${fmtShort(wcDay(w, 38))}</span></div>`;
  if (pod.champ) h += `<div class="champ">${badge(pod.champ, true)}<div><div class="muted small">Campeão do mundo</div><div class="cname">${tname(pod.champ)}</div><div class="muted small">🥈 ${tname(pod.vice)}${pod.third ? ` · 🥉 ${tname(pod.third)}` : ''}</div></div></div>
    <button class="btn primary full" data-act="wcnew">Criar nova Copa do Mundo</button>`;
  else { const nx = w.matches.filter(m => !played(m)).sort(byDate)[0]; h += nx ? `<div class="muted small">Próximo: ${STAGE[nx.st]}${nx.st === 'G' ? ' ' + GROUPS[nx.g] : ''} · ${fmtShort(nx.d)} ${nx.t}</div>` : ''; }
  h += `</section><div class="seg">${seg}</div>`;
  if (ui.wcView === 'grupos') {
    const thirds = wcThirds(w).slice(0, 8).map(r => r.id);
    w.groups.forEach((gr, g) => {
      const rows = standings(gr, wcGroupMatches(w, g), true);
      h += `<section class="card flush grp"><div class="card-h pad"><span><b>Grupo ${GROUPS[g]}</b></span></div>${tableHTML(rows, i => i < 2 ? 'z-up' : (i === 2 && rows[2].J > 0 && thirds.includes(rows[2].id)) ? 'z-third' : '', true)}
        <div class="grp-ms">${wcGroupMatches(w, g).sort(byDate).map(m => matchRow(m, { noTag: true })).join('')}</div></section>`;
    });
    h += `<div class="legend"><span><i class="lg z-up"></i>Classificado (1º e 2º)</span><span><i class="lg z-third"></i>Entre os 8 melhores 3º</span></div>`;
  } else if (ui.wcView === 'mata') {
    h += `<p class="muted small pad">Jogo único. Se empatar, coloque o placar depois da prorrogação e depois os pênaltis.</p>`;
    WC_KO.forEach(([st, n]) => {
      h += `<h3 class="sec">${STAGE[st]}</h3>`;
      for (let i = 0; i < n; i++) {
        const m = w.matches.find(x => x.st === st && x.r === i);
        h += m ? matchRow(m, { noTag: true }) : `<div class="match pending-ko"><div class="mmeta">${STAGE[st]} · jogo ${i + 1}</div><div class="muted small">A definir</div></div>`;
      }
    });
  } else {
    const ms = w.matches.slice().sort(byDate);
    let lastD = '';
    for (const m of ms) { if (m.d !== lastD) { h += `<div class="day">${fmtShort(m.d)}</div>`; lastD = m.d; } h += matchRow(m, { noTag: true }); }
  }
  if (!pod.champ) h += `<button class="btn danger full" data-act="wcdel">Apagar esta Copa do Mundo</button>`;
  return h;
}
function renderWCCreate() {
  if (!ui.wcSel) ui.wcSel = WC2026.slice();
  if (!ui.wcYear) ui.wcYear = wcNextYear();
  const n = ui.wcSel.length;
  return `<section class="card"><h2>🌍 Criar Copa do Mundo</h2>
    <p class="muted">Formato de 2026: 48 seleções em 12 grupos de 4. Passam os 2 primeiros de cada grupo e os 8 melhores terceiros. Depois vêm 16 avos, oitavas, quartas, semifinal, disputa de 3º e final. Os grupos são sorteados com potes pela força das seleções.</p>
    <label class="field">Ano <input type="number" id="wcYear" value="${ui.wcYear}" inputmode="numeric"></label>
    <div class="card-h"><span>Seleções: <b class="${n === 48 ? 'ok' : 'bad'}">${n}/48</b></span><button class="link" data-act="wc2026">usar as 48 de 2026</button></div>
    <div class="chips pick">${NATIONS.map(([id]) => `<button class="chip${ui.wcSel.includes(id) ? ' sel' : ''}" data-act="wcpick" data-id="${id}">${badge(id)}${tname(id)}</button>`).join('')}</div>
    <button class="btn primary full" data-act="wccreate" ${n === 48 ? '' : 'disabled'}>Sortear grupos e criar</button>
    ${ui.wcNew && curWC() ? '<button class="btn ghost full" data-act="wccancel">Cancelar</button>' : ''}</section>`;
}
function renderWCHist() {
  const done = (S.wcs || []).filter(wcDone);
  if (!done.length) return '';
  const cnt = {};
  done.forEach(w => { const c = wcPodium(w).champ; cnt[c] = (cnt[c] || 0) + 1; });
  let h = `<section class="card"><div class="card-h"><span>🌍 Copa do Mundo</span></div>
    <div class="chips">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([id, c]) => `<span class="chip">${badge(id)}${tname(id)} <b>${'⭐'.repeat(Math.min(c, 6))}${c > 6 ? c : ''}</b></span>`).join('')}</div>`;
  done.slice().reverse().forEach(w => { const p = wcPodium(w); h += `<div class="hl mt"><span class="tag" style="--c:${COMP.WC.color}">${w.year}</span>${badge(p.champ)}<b>${tname(p.champ)}</b><span class="muted small">vice: ${tname(p.vice)}${p.third ? ` · 3º: ${tname(p.third)}` : ''}</span></div>`; });
  return h + '</section>';
}

/* ---------- La Liga ----------
   20 times, turno e returno (38 rodadas), de agosto a maio. Você lança os resultados.
   1º campeão · 1º–4º Champions · 5º–6º Europa League · 7º Conference · 18º–20º caem.
   A Segunda División (20 times) joga sozinha; os 3 primeiros sobem.
   Horários no fuso de Brasília. */
const LL0 = [
  ['es-bar', 'Barcelona', 'BAR', '#a50044', '#004d98', 90], ['es-rma', 'Real Madrid', 'RMA', '#ffffff', '#febe10', 90],
  ['es-vil', 'Villarreal', 'VIL', '#ffe667', '#005187', 82], ['es-atm', 'Atlético de Madrid', 'ATM', '#cb3524', '#272e61', 85],
  ['es-bet', 'Real Betis', 'BET', '#00954c', '#ffffff', 79], ['es-cel', 'Celta de Vigo', 'CEL', '#8ac3ee', '#e5254e', 76],
  ['es-ath', 'Athletic Club', 'ATH', '#ee2523', '#ffffff', 79], ['es-rso', 'Real Sociedad', 'RSO', '#0067b1', '#ffffff', 78],
  ['es-esp', 'Espanyol', 'ESP', '#007fc8', '#ffffff', 74], ['es-get', 'Getafe', 'GET', '#005999', '#ffffff', 73],
  ['es-ray', 'Rayo Vallecano', 'RAY', '#ffffff', '#e53027', 73], ['es-val', 'Valencia', 'VAL', '#ffffff', '#ee3524', 75],
  ['es-osa', 'Osasuna', 'OSA', '#d91a21', '#0a346f', 73], ['es-sev', 'Sevilla', 'SEV', '#ffffff', '#d4021d', 75],
  ['es-ala', 'Alavés', 'ALA', '#0761af', '#ffffff', 72], ['es-elc', 'Elche', 'ELC', '#ffffff', '#05642c', 71],
  ['es-lev', 'Levante', 'LEV', '#00478e', '#b4053f', 71], ['es-rac', 'Racing Santander', 'RAC', '#ffffff', '#00843d', 70],
  ['es-dep', 'Deportivo', 'DEP', '#ffffff', '#0067b1', 71], ['es-mal', 'Málaga', 'MAL', '#0067b1', '#ffffff', 70],
];
const SEG0 = [
  ['es-gir', 'Girona', 'GIR', '#ce1126', '#ffffff', 74], ['es-mll', 'Mallorca', 'MLL', '#e20613', '#111111', 73],
  ['es-ovi', 'Real Oviedo', 'OVI', '#0055a5', '#ffffff', 70], ['es-alm', 'Almería', 'ALM', '#ee1119', '#ffffff', 70],
  ['es-lpa', 'Las Palmas', 'LPA', '#ffe400', '#0055a5', 70], ['es-cas', 'Castellón', 'CAS', '#111111', '#ffffff', 67],
  ['es-vll', 'Real Valladolid', 'VLL', '#5c2d91', '#ffffff', 69], ['es-spo', 'Sporting Gijón', 'SPO', '#e30613', '#ffffff', 68],
  ['es-cad', 'Cádiz', 'CAD', '#ffe500', '#0047ab', 68], ['es-gra', 'Granada', 'GRA', '#e30613', '#ffffff', 68],
  ['es-eib', 'Eibar', 'EIB', '#a50034', '#003da5', 67], ['es-alb', 'Albacete', 'ALB', '#ffffff', '#c8102e', 66],
  ['es-bur', 'Burgos', 'BUR', '#ffffff', '#111111', 66], ['es-cor', 'Córdoba', 'CCF', '#00843d', '#ffffff', 66],
  ['es-lga', 'Leganés', 'LGA', '#0055a5', '#ffffff', 68], ['es-and', 'Andorra', 'AND', '#003da5', '#ffe500', 66],
  ['es-ceu', 'Ceuta', 'CEU', '#111111', '#ffffff', 64], ['es-zar', 'Zaragoza', 'ZAR', '#ffffff', '#0055a5', 67],
  ['es-hue', 'Huesca', 'HUE', '#0055a5', '#c8102e', 65], ['es-mir', 'Mirandés', 'CDM', '#c8102e', '#111111', 64],
];
const LL_BREAK = [4, 9, 13, 20, 21, 31];   // Datas FIFA e pausa de fim de ano
const LL_MIDW = [6, 16, 25, 35];           // rodadas no meio de semana
const LL_WK = [[4, '16:00'], [5, '09:00'], [5, '11:15'], [5, '13:30'], [5, '16:00'], [6, '09:00'], [6, '11:15'], [6, '13:30'], [6, '16:00'], [7, '16:00']];
const SEG_WK = [[4, '15:30'], [5, '09:00'], [5, '11:15'], [5, '13:30'], [5, '16:00'], [6, '07:00'], [6, '09:00'], [6, '11:15'], [6, '13:30'], [7, '15:30']];
const LL_MID = [[2, '14:00'], [2, '14:00'], [2, '14:00'], [2, '14:30'], [2, '14:30'], [2, '15:00'], [2, '16:00'], [2, '16:00'], [2, '16:30'], [2, '16:30']];
function llWeek0(y) { const d = new Date(y, 7, 9); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; }
function llDate(y, w, off) { const d = llWeek0(y); d.setDate(d.getDate() + w * 7 + off); return ymd(d); }
function llSlots() { const out = []; for (let w = 0; out.length < 38; w++) { if (LL_MIDW.includes(w)) out.push([w, 'mid']); if (out.length < 38 && !LL_BREAK.includes(w)) out.push([w, 'wk']); } return out; }
const llLabel = y => `${y}/${String(y + 1).slice(2)}`;
const curLL = () => (S.ll && S.ll.length) ? S.ll[S.ll.length - 1] : null;

function addSpain(st) {
  [...LL0, ...SEG0].forEach(([id, name, short, c1, c2, rating]) => { if (!st.teams[id]) st.teams[id] = { name, short, c1, c2, rating }; });
  if (!st.ll) st.ll = [];
  if (!st.segunda) st.segunda = SEG0.map(t => t[0]);
}
function leagueGen(year, c, teams, wk) {
  const rr = roundRobin(shuffle(teams.slice()));
  const all = rr.concat(rr.map(r => r.map(([h, a]) => [a, h])));
  const slots = llSlots(), out = [];
  all.forEach((pairs, i) => {
    const [w, kind] = slots[i], sl = shuffle((kind === 'mid' ? LL_MID : wk).slice());
    pairs.forEach(([h, a], j) => out.push({ id: `${year}-${c}-${i + 1}-${h}-${a}`, c, st: 'R', r: i + 1, leg: 0, h, a, d: llDate(year, w, sl[j][0]), t: sl[j][1], hg: null, ag: null, ph: null, pa: null }));
  });
  return out;
}
function newLL(year, teams, seg) {
  return { ll: true, year, teams: teams.slice(), matches: leagueGen(year, 'LL', teams, LL_WK), closed: false, promoted: [], seg: { teams: seg.slice(), matches: leagueGen(year, 'SEG', seg, SEG_WK) } };
}
const llTable = l => standings(l.teams, l.matches);
const segTable = l => standings(l.seg.teams, l.seg.matches);
const llDone = l => !!l && l.matches.every(played);
const segDone = l => !!l && l.seg.matches.every(played);
// A Segunda acompanha o calendário: joga sozinha até a data do seu próximo jogo de La Liga.
function syncSegunda(l) {
  if (!l || l.closed) return false;
  const next = l.matches.filter(m => !played(m)).sort(byDate)[0];
  const cutoff = next ? next.d : '9999-12-31';
  let changed = false;
  for (const m of l.seg.matches) if (!played(m) && m.d < cutoff) { [m.hg, m.ag] = simScore(m.h, m.a); changed = true; }
  return changed;
}
function nextLL() {
  const l = curLL(); syncSegunda(l);
  if (!llDone(l) || !segDone(l)) return;
  const order = llTable(l).map(r => r.id), releg = order.slice(17);
  l.promoted = segTable(l).slice(0, 3).map(r => r.id);
  order.forEach((id, i) => { const t = S.teams[id]; t.rating = Math.round(t.rating * 0.7 + (90 - i * 1.0) * 0.3); });
  releg.forEach(id => S.teams[id].rating -= 2);
  S.segunda = l.seg.teams.filter(x => !l.promoted.includes(x)).concat(releg);
  l.closed = true;
  S.ll.push(newLL(l.year + 1, order.slice(0, 17).concat(l.promoted), S.segunda));
  ui.llRound = null; save(); render(); window.scrollTo(0, 0);
}
const llZone = i => i === 0 ? 'z-champ' : i < 4 ? 'z-ucl' : i < 6 ? 'z-uel' : i === 6 ? 'z-uecl' : i >= 17 ? 'z-rel' : '';
const llLegend = `<div class="legend"><span><i class="lg z-champ"></i>Campeão</span><span><i class="lg z-ucl"></i>Champions (1º–4º)</span><span><i class="lg z-uel"></i>Europa League (5º–6º)</span><span><i class="lg z-uecl"></i>Conference (7º)</span><span><i class="lg z-rel"></i>Rebaixados (18º–20º)</span></div>`;

function renderLL() {
  const l = curLL();
  if (!l) {
    const y = cur() ? cur().year : 2027;
    return `<section class="card"><h2>🇪🇸 La Liga</h2>
      <p class="muted">20 times em turno e returno, de agosto a maio, com os times da temporada 2026/27. Você lança os resultados. A Segunda División joga sozinha e os 3 primeiros sobem. Caem os 3 últimos.</p>
      <label class="field">Temporada começa em <input type="number" id="llYear" value="${y}" inputmode="numeric"></label>
      <button class="btn primary full" data-act="llstart">Começar La Liga</button></section>`;
  }
  const v = ui.llView;
  const seg = [['tabela', 'Tabela'], ['rodadas', 'Rodadas'], ['segunda', 'Segunda']].map(([k, t]) => `<button class="seg-b${v === k ? ' on' : ''}" data-act="llview" data-v="${k}">${t}</button>`).join('');
  let h = `<div class="ll-title">🇪🇸 La Liga ${llLabel(l.year)}</div><div class="seg">${seg}</div>`;
  if (v === 'tabela') {
    if (llDone(l)) h += renderLLEnd(l);
    h += `<section class="card flush">${tableHTML(llTable(l), llZone)}</section>${llLegend}<p class="muted small pad">Desempate simplificado: pontos, vitórias, saldo de gols, gols pró. Horários de Brasília.</p>`;
  } else if (v === 'rodadas') {
    if (ui.llRound == null) { const p = l.matches.filter(m => !played(m)).sort(byDate)[0]; ui.llRound = p ? p.r : 38; }
    const r = ui.llRound, rm = l.matches.filter(m => m.r === r).sort(byDate);
    h += `<div class="roundnav"><button class="btn" data-act="llround" data-d="-1" ${r <= 1 ? 'disabled' : ''}>‹</button>
      <div><b>${r}ª rodada</b><div class="muted small">${fmtShort(rm[0].d)} – ${fmtShort(rm[rm.length - 1].d)}</div></div>
      <button class="btn" data-act="llround" data-d="1" ${r >= 38 ? 'disabled' : ''}>›</button></div>
      ${rm.map(m => matchRow(m, { noTag: true })).join('')}
      ${rm.some(m => !played(m)) ? '<button class="btn ghost full" data-act="llsimround">🎲 Sortear placares que faltam nesta rodada</button>' : ''}`;
  } else {
    const ms = l.seg.matches, last = ms.filter(played).sort(byDate).pop(), nxt = ms.filter(m => !played(m)).sort(byDate)[0];
    h += `<p class="muted small pad">A Segunda División joga sozinha: os resultados aparecem conforme a La Liga avança. Os 3 primeiros sobem.</p>
      <section class="card flush">${tableHTML(segTable(l), i => i < 3 ? 'z-up' : '')}</section>
      <div class="legend"><span><i class="lg z-up"></i>Acesso à La Liga (1º–3º)</span></div>`;
    if (last) h += `<h3 class="sec">Última rodada · ${last.r}ª</h3>` + ms.filter(m => m.r === last.r).sort(byDate).map(sbRow).join('');
    if (nxt && (!last || nxt.r !== last.r)) h += `<h3 class="sec">Próxima rodada · ${nxt.r}ª</h3>` + ms.filter(m => m.r === nxt.r).sort(byDate).map(sbRow).join('');
  }
  return h;
}
function renderLLEnd(l) {
  const o = llTable(l).map(r => r.id), up = segTable(l).slice(0, 3).map(r => r.id);
  const list = ids => `<div class="chips">${ids.map(id => `<span class="chip">${badge(id)}${tname(id)}</span>`).join('')}</div>`;
  return `<section class="card end"><div class="card-h"><span>🏁 Fim da La Liga ${llLabel(l.year)}</span></div>
    <div class="champ">${badge(o[0], true)}<div><div class="muted small">Campeão espanhol</div><div class="cname">${tname(o[0])}</div></div></div>
    <h4>Champions League <small>(1º ao 4º)</small></h4>${list(o.slice(0, 4))}
    <h4>Europa League <small>(5º e 6º)</small></h4>${list(o.slice(4, 6))}
    <h4>Conference League <small>(7º)</small></h4>${list(o.slice(6, 7))}
    <h4>Rebaixados para a Segunda</h4>${list(o.slice(17))}
    <h4>Sobem da Segunda <small>(1º ao 3º)</small></h4>${list(up)}
    <button class="btn primary full" data-act="llnext">Iniciar La Liga ${llLabel(l.year + 1)} ▶</button></section>`;
}
function renderLLHist() {
  const done = (S.ll || []).filter(llDone);
  if (!done.length) return '';
  let h = `<section class="card"><div class="card-h"><span>🇪🇸 La Liga</span></div>`;
  done.slice().reverse().forEach(l => {
    const t = llTable(l);
    h += `<div class="hl mt"><span class="tag" style="--c:${COMP.LL.color}">${llLabel(l.year)}</span>${badge(t[0].id)}<b>${tname(t[0].id)}</b><span class="muted small">vice: ${tname(t[1].id)}</span></div>
      <div class="muted small">⬇ ${t.slice(17).map(r => tname(r.id)).join(', ')}${l.closed ? ` · ⬆ ${l.promoted.map(tname).join(', ')}` : ''}</div>`;
  });
  return h + '</section>';
}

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
function laterPlayed(s, m) { const o = m.c === 'WC' ? WC_ORDER : STAGE_ORDER; return m.c !== 'BR' && s.matches.some(x => x.c === m.c && o[x.st] > o[m.st] && played(x)); }
const isKO = m => ['LIB', 'CDB', 'WC'].includes(m.c) && m.st !== 'G' && m.st !== 'R';
function isDecisive(m) { return isKO(m) && m.leg !== 1; }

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
  if (t.flag) return `<span class="badge flag${big ? ' big' : ''}">${t.flag}</span>`;
  return `<span class="badge${big ? ' big' : ''}" style="background:${t.c1};color:${txtColor(t.c1)};border-color:${t.c2}">${esc(t.short)}</span>`;
}
const tname = id => id ? esc(T(id).name) : 'A definir';
function stageLabel(m) {
  if (m.c === 'BR' || m.c === 'LL') return `${m.r}ª rodada`;
  if (m.c === 'WC') return m.st === 'G' ? `Grupo ${GROUPS[m.g]} · ${m.r}ª rodada` : STAGE[m.st];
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
  $('#nav').innerHTML = s ? [['home', '🏠', 'Início'], ['jogos', '📅', 'Jogos'], ['br', '⚽', 'Brasileirão'], ['ll', '🇪🇸', 'La Liga'], ['copas', '🏆', 'Copas'], ['hist', '📜', 'Histórico']]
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
    ${curWC() && !wcDone(curWC()) ? `<div class="st-row"><span class="tag" style="--c:${COMP.WC.color}">COPA</span><span>Copa do Mundo ${curWC().year}</span><b>${(() => { const nx = curWC().matches.filter(m => !played(m)).sort(byDate)[0]; return nx ? STAGE[nx.st] : ''; })()}</b></div>` : ''}
    ${curLL() ? (() => { const l = curLL(), done = l.matches.filter(played).length; return `<div class="st-row"><span class="tag" style="--c:${COMP.LL.color}">ESP</span><span>La Liga ${llLabel(l.year)}</span><b>${llDone(l) ? `🏆 ${tname(llTable(l)[0].id)}` : `${Math.floor(done / 10)}/38 rodadas`}</b></div>`; })() : ''}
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
  const seg = `<div class="seg"><button class="seg-b${ui.cupView === 'LIB' ? ' on' : ''}" data-act="cupview" data-v="LIB">Libertadores</button><button class="seg-b${ui.cupView === 'CDB' ? ' on' : ''}" data-act="cupview" data-v="CDB">Copa do Brasil</button><button class="seg-b${ui.cupView === 'WC' ? ' on' : ''}" data-act="cupview" data-v="WC">Mundial</button></div>`;
  if (ui.cupView === 'WC') return seg + renderWC();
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
  const wcH = renderWCHist();
  const count = {};
  const add = (id, k) => { if (!id) return; count[id] = count[id] || { BR: 0, LIB: 0, CDB: 0, ESP: 0 }; count[id][k]++; };
  sums.forEach(x => { add(x.br, 'BR'); add(x.lib, 'LIB'); add(x.cdb, 'CDB'); });
  (S.ll || []).filter(llDone).forEach(l => add(llTable(l)[0].id, 'ESP'));
  const rank = Object.entries(count).map(([id, c]) => ({ id, ...c, tot: c.BR + c.LIB + c.CDB + c.ESP }))
    .sort((a, b) => b.tot - a.tot || b.BR - a.BR || b.LIB - a.LIB || T(a.id).name.localeCompare(T(b.id).name));
  let h = `<section class="card flush"><div class="card-h pad"><span>🏆 Ranking de títulos</span></div>`;
  h += rank.length ? `<table class="tbl"><thead><tr><th>#</th><th class="l">Time</th><th>BR</th><th>LIB</th><th>CDB</th><th>ESP</th><th>Total</th></tr></thead><tbody>
    ${rank.map((r, i) => `<tr><td class="pos">${i + 1}</td><td class="l team">${badge(r.id)}<span class="nm">${tname(r.id)}</span></td><td>${r.BR}</td><td>${r.LIB}</td><td>${r.CDB}</td><td>${r.ESP}</td><td class="pts">${r.tot}</td></tr>`).join('')}
    </tbody></table>` : '<p class="muted pad">Nenhum título decidido ainda.</p>';
  h += `</section>` + wcH + renderLLHist();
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
  const s = ctxOf(md.id), m = s && s.matches.find(x => x.id === md.id);
  if (!m) return '<p>Jogo não encontrado.</p>';
  const locked = s.closed || laterPlayed(s, m);
  const closedMsg = s.ll ? 'Temporada da La Liga encerrada — resultado bloqueado.' : 'Temporada encerrada — resultado bloqueado.';
  let pensHTML = '';
  let aggTxt = '';
  if (isDecisive(m) && md.hg != null && md.ag != null) {
    const ti = tieInfo(s, m.c, m.st, m.r, { id: m.id, hg: md.hg, ag: md.ag, ph: md.ph, pa: md.pa });
    if (ti.ms.length > 1) aggTxt = `<div class="agg">Agregado: ${esc(T(ti.a).short)} ${ti.ga} × ${ti.gb} ${esc(T(ti.b).short)}</div>`;
    if (ti.done && ti.ga === ti.gb) pensHTML = `<div class="pens-box"><div class="muted small">Empate${ti.ms.length > 1 ? ' no agregado' : m.c === 'WC' ? ' após a prorrogação' : ''} — disputa de pênaltis</div>
      <div class="score-edit">${stepper('ph', md.ph)}<span class="x">×</span>${stepper('pa', md.pa)}</div></div>`;
  }
  return `<div class="sheet-h"><div><span class="tag" style="--c:${COMP[m.c].color}">${COMP[m.c].short}</span> <b>${COMP[m.c].name}</b><div class="muted small">${stageLabel(m)} · ${fmtLong(m.d)} · ${m.t}${isNeutral(m) ? ' · campo neutro' : ''}</div></div><button class="icon-btn" data-act="close">✕</button></div>
    <div class="teams-edit">
      <div class="te">${badge(m.h, true)}<div class="nm">${tname(m.h)}</div><div class="muted small">${m.c === 'WC' ? '' : 'mandante'}</div></div>
      <div class="te">${badge(m.a, true)}<div class="nm">${tname(m.a)}</div><div class="muted small">${m.c === 'WC' ? '' : 'visitante'}</div></div>
    </div>
    ${locked ? `<p class="warn">${s.closed ? closedMsg : 'Este resultado já definiu a fase seguinte, que tem jogos lançados. Apague os resultados da fase seguinte para poder mudar.'}</p>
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
  if (syncSerieB(s) | syncSegunda(curLL())) save();
  renderTop();
  let h;
  if (!s) h = renderSetup();
  else if (ui.tab === 'home') h = renderHome();
  else if (ui.tab === 'jogos') h = renderJogos();
  else if (ui.tab === 'br') h = renderBR();
  else if (ui.tab === 'copas') h = renderCopas();
  else if (ui.tab === 'll') h = renderLL();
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
// um jogo pode ser da temporada atual ou de uma Copa do Mundo
function ctxOf(id) { const s = cur(); if (s && s.matches.some(m => m.id === id)) return s; return (S.wcs || []).find(w => w.matches.some(m => m.id === id)) || (S.ll || []).find(l => l.matches.some(m => m.id === id)); }
const recon = ctx => ctx.ll ? null : ctx.wc ? reconcileWC(ctx) : reconcile(ctx);
const isNeutral = m => m.c === 'WC' || (m.c === 'LIB' && m.st === 'F');
function saveMatch() {
  const md = ui.modal, s = ctxOf(md.id), m = s.matches.find(x => x.id === md.id);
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
  if (isKO(m)) {
    const ti = tieInfo(s, m.c, m.st, m.r);
    if (ti && ti.done && ti.ga !== ti.gb) { ti.last.ph = null; ti.last.pa = null; }
    if (ti && ti.done && ti.ga === ti.gb && ti.last.ph == null) { /* ficou pendente de pênaltis */ }
  }
  recon(s);
}
function clearMatch() {
  const s = ctxOf(ui.modal.id), m = s.matches.find(x => x.id === ui.modal.id);
  Object.assign(m, { hg: null, ag: null, ph: null, pa: null });
  // se a volta de um confronto já tinha pênaltis e a ida foi apagada, mantém; reconcile cuida da fase seguinte
  recon(s); ui.modal = null; save(); render();
}
function simFill(m) {
  const s = ctxOf(m.id);
  const [h, a] = simScore(m.h, m.a, isNeutral(m));
  m.hg = h; m.ag = a; m.ph = m.pa = null;
  if (isDecisive(m)) { const ti = tieInfo(s, m.c, m.st, m.r); if (ti.done && ti.ga === ti.gb) [m.ph, m.pa] = simPens(); }
}
function startCareer() {
  const y = parseInt(document.getElementById('setupYear').value, 10) || 2027;
  const order = ui.setupOrder.slice();
  S = freshState(); addNations(S); addSpain(S);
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
    S = d; addNations(S); addSpain(S); save(); ui.modal = null; ui.tab = 'home'; render();
  } catch (e) { alert('Não foi possível importar: ' + e.message); }
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, s = cur();
  if (act === 'close-ov') { if (e.target === el) { ui.modal = null; render(); } return; }
  switch (act) {
    case 'tab': ui.tab = el.dataset.tab; ui.scrollJogos = true; render(); window.scrollTo(0, 0); break;
    case 'open': { const m = ctxOf(el.dataset.id).matches.find(x => x.id === el.dataset.id); ui.modal = { type: 'match', id: m.id, hg: m.hg ?? 0, ag: m.ag ?? 0, ph: m.ph, pa: m.pa }; renderModal(); break; }
    case 'step': { const k = el.dataset.k, d = +el.dataset.d; ui.modal[k] = Math.max(0, Math.min(30, (ui.modal[k] ?? 0) + d)); if ((k === 'ph' || k === 'pa')) { const o = k === 'ph' ? 'pa' : 'ph'; if (ui.modal[o] == null) ui.modal[o] = 0; } renderModal(); break; }
    case 'dice': { const s = ctxOf(ui.modal.id), m = s.matches.find(x => x.id === ui.modal.id); const [h, a] = simScore(m.h, m.a, isNeutral(m)); Object.assign(ui.modal, { hg: h, ag: a, ph: null, pa: null });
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
    case 'reset': if (confirm('Apagar TODAS as temporadas e o histórico?') && confirm('Tem certeza? Não dá para desfazer.')) { localStorage.removeItem(KEY); S = freshState(); addNations(S); addSpain(S); ui.modal = null; ui.setupOrder = TEAMS0.map(t => t[0]); render(); } break;
    case 'up': case 'down': { const i = +el.dataset.i, j = act === 'up' ? i - 1 : i + 1; const o = ui.setupOrder; [o[i], o[j]] = [o[j], o[i]]; const y = document.getElementById('setupYear'); if (y) ui.setupYear = +y.value || ui.setupYear; render(); break; }
    case 'start': startCareer(); break;
    case 'llstart': { const y = parseInt(document.getElementById('llYear').value, 10) || 2027; S.ll.push(newLL(y, LL0.map(t => t[0]), S.segunda)); ui.llView = 'rodadas'; ui.llRound = null; save(); render(); break; }
    case 'llview': ui.llView = el.dataset.v; render(); break;
    case 'llround': ui.llRound = Math.max(1, Math.min(38, ui.llRound + +el.dataset.d)); render(); break;
    case 'llsimround': curLL().matches.filter(m => m.r === ui.llRound && !played(m)).forEach(simFill); save(); render(); break;
    case 'llnext': if (confirm(`Encerrar ${llLabel(curLL().year)} e começar ${llLabel(curLL().year + 1)}?`)) nextLL(); break;
    case 'wcview': ui.wcView = el.dataset.v; render(); break;
    case 'wcpick': { const id = el.dataset.id, a = ui.wcSel; if (a.includes(id)) a.splice(a.indexOf(id), 1); else if (a.length < 48) a.push(id); else { alert('Já tem 48 seleções. Toque em uma para tirar.'); return; } render(); break; }
    case 'wc2026': ui.wcSel = WC2026.slice(); render(); break;
    case 'wccreate': { const y = parseInt(document.getElementById('wcYear').value, 10) || wcNextYear(); const w = createWC(y, ui.wcSel); reconcileWC(w); S.wcs.push(w); ui.wcNew = false; ui.wcYear = null; ui.wcView = 'grupos'; save(); render(); window.scrollTo(0, 0); break; }
    case 'wcnew': ui.wcNew = true; ui.wcSel = WC2026.slice(); ui.wcYear = null; render(); window.scrollTo(0, 0); break;
    case 'wccancel': ui.wcNew = false; render(); break;
    case 'wcdel': if (confirm('Apagar esta Copa do Mundo e todos os resultados dela?')) { S.wcs.pop(); save(); render(); } break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.rename) { const t = S.teams[el.dataset.rename]; const v = el.value.trim(); if (v) { t[el.dataset.f] = el.dataset.f === 'short' ? v.toUpperCase() : v; save(); renderTop(); } }
  if (el.dataset.act === 'importfile' && el.files[0]) { const r = new FileReader(); r.onload = () => importData(r.result); r.readAsText(el.files[0]); }
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
addNations(S);
addSpain(S);
render();
