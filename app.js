/* 學測英文 1800 單字測驗：純前端，不需要伺服器；作答紀錄存在這台裝置的瀏覽器（localStorage）。 */
(() => {
'use strict';
const DATA = window.DATA;
const ENV = window.APP_ENV || 'site';
const ROOT = document.documentElement;
if (ENV === 'artifact') ROOT.classList.add('env-artifact');

/* ================= 小工具 ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pickOne = a => a[rnd(a.length)];
const pad2 = n => String(n).padStart(2, '0');
const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
const ICON = {
  speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h11l-2 4 2 4H6"/></svg>',
  exam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V13"/><path d="M14 3.5V8h4"/><path d="M7 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4"/><circle cx="16.5" cy="16.5" r="4.5"/><path d="M16.5 14.3v2.4l1.6 1"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><rect x="14" y="14" width="6" height="6" rx="1.2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h9l3 3v14H6z"/><path d="M9 11h6M9 15h6"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
};

/* ================= 日期（以本地日期計天數） ================= */
const DAY = 864e5;
function today() { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
function dkey(n = today()) { const d = new Date(n * DAY); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`; }
function dnum(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null; }
function md(n) { const d = new Date(n * DAY); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; }
const WK = '日一二三四五六';
function wk(n) { return WK[new Date(n * DAY).getUTCDay()]; }
function fmtTime(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} 分 ${pad2(s)} 秒` : `${s} 秒`; }
function dayOf(ms) { const d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }   // 某個時間點是哪一天（本地日期）

/* ================= 資料 ================= */
const CARDS = DATA.cards.map((c, i) => {
  const sp = c[0].indexOf(' ');
  return { no: i + 1, sec: c[0].slice(0, sp), secName: c[0].slice(sp + 1), topic: c[1], en: c[2], words: [] };
});
const SECS = [];
CARDS.forEach(c => { let s = SECS.find(x => x.key === c.sec); if (!s) SECS.push(s = { key: c.sec, name: c.secName, cards: [] }); s.cards.push(c.no); });

function formsOf(head) {
  const out = [];
  head.split('/').forEach(part => {
    part = part.trim();
    const m = /^([A-Za-z\-]+)\(([a-z]+)\)$/.exec(part);
    if (m) out.push(m[1].toLowerCase(), (m[1] + m[2]).toLowerCase()); else out.push(part.toLowerCase());
  });
  return out;
}
const ZH_STOP = new Set(['某人', '某事', '某物', '東西', '事情', '一種', '一個', '使人', '令人', '感到', '進行']);
function zhBigrams(zh) {
  const set = new Set();
  zh.replace(/（[^）]*）|\([^)]*\)/g, '').split(/[；;，,、]/).forEach(s => {
    s = s.replace(/[的地得之]/g, '').trim();
    if (s.length === 1) set.add(s);
    for (let i = 0; i < s.length - 1; i++) { const b = s.slice(i, i + 2); if (!ZH_STOP.has(b)) set.add(b); }
  });
  return set;
}
const W = DATA.W.map((a, i) => {
  const w = { i, w: a[0], p: a[1], zh: a[2], k: a[3], g: a[4], cat: a[5], lv: a[6], gs: a[7], g10: a[8], as: a[9], ca: a[10], op: a[11], ex: a[12] };
  w.pos = a[1].split('/').map(s => s.replace(/[()]/g, '')).filter(Boolean);
  w.p1 = w.pos[0];
  w.forms = formsOf(a[0]);
  w.say = w.forms[0];
  w.card = CARDS[w.g - 1];
  w.card.words.push(w);
  w.bi = zhBigrams(a[2]);
  w.syn = new Set();
  w.kb = a[3].filter(x => x.includes('{'));
  return w;
});
// 近義詞排除（_原始檔/近義詞排除.txt）：中文字面不同但意思相近，不能同時當選項
(DATA.X || []).forEach(([a, b]) => { if (W[a] && W[b]) { W[a].syn.add(b); W[b].syn.add(a); } });
const BYPOS = {};
W.forEach(w => (BYPOS[w.p1] = BYPOS[w.p1] || []).push(w));
const ORIG = new Map();
DATA.O.forEach(a => ORIG.set(a[0], { wi: a[0], pos: a[1], s: a[2], ds: a[3], di: a[4], zh: a[5] }));
const PAST = DATA.P.map((a, j) => ({ id: j, wi: a[0], src: a[1], no: a[2], stem: a[3], opts: a[4], ans: a[5], oi: a[6], der: a[7] }));
const PAST_BY = new Map();
PAST.forEach(p => { if (!PAST_BY.has(p.wi)) PAST_BY.set(p.wi, []); PAST_BY.get(p.wi).push(p); });
// 中譯英：每組 2 句；每句 [中文, 參考答案, 其他寫法[], 句型重點[], 關鍵字詞[[中, 英]], 易錯提醒[], 句中的 1800 字 index[]]
const TR_TH = DATA.TH || {};
const TR = (DATA.T || []).map(a => ({ id: a[0], th: a[1], title: a[2], s: a[3].map(x => ({ zh: x[0], ref: x[1], alt: x[2], pat: x[3], key: x[4], warn: x[5], wis: x[6] })) }));
const TR_BY = new Map(TR.map(t => [t.id, t]));

// 題組資料（綜合測驗、閱讀測驗、文意選填、篇章結構、混合題、模擬考，約 1.4 MB）放在 data2.js，在背景載入，首頁和單字練習不用等它。
// 載入前這些清單都是空的：題組頁先顯示「載入中」，存檔裡的題組紀錄原樣留在 PEND（見 normalize、fullS），到了再由 pReady 整理。
let RD = [], RD_BY = new Map(), RD_N = 0, CZ = [], CZ_BY = new Map(), CZ_N = 0, BK = [], BK_BY = new Map(), PS = [], PS_BY = new Map(),
  MX = [], MX_BY = new Map(), EXM = [], EXM_BY = new Map(), EX_SETS = [], EX_SET_BY = {};
let PREADY = false, PEND = null;
const PKEYS = ['cz', 'rd', 'bk', 'ps', 'mx', 'ex'];   // 存檔裡屬於題組的欄位
const PN = DATA.PN || {};   // 各題組的回數（build.py 放在 data.js），題組資料到之前，模式清單和編號照這個排
function initP(D) {
  // 閱讀測驗：每回 3 篇；每篇 [題材, 英文段落[], 題目[[題幹, 選項[], 圖片選項[], 答案 0–3, 題型, 詳解, 選項中譯]], 中譯段落[], 字詞[[字, 詞性, 中文]], 字數]
  RD = (D.R || []).map(a => ({ no: a[0], p: a[1].map(x => ({ topic: x[0], text: x[1], q: x[2].map(q => ({ s: q[0], o: q[1], fig: q[2], a: q[3], t: q[4], e: q[5], z: q[6] })), zh: x[3], v: x[4], wc: x[5] })) }));
  RD_BY = new Map(RD.map(r => [r.no, r]));
  RD_N = RD.reduce((n, r) => n + r.p.length, 0);

  // 綜合測驗：每回 2 篇；每篇 [英文段落[]（含 [n] 空格）, 題目[[選項[4], 答案 0–3, 考點, 詳解, 選項中譯]], 中譯段落[], 字數]
  CZ = (D.C || []).map(a => ({ no: a[0], p: a[1].map(x => ({ text: x[0], q: x[1].map(q => ({ o: q[0], a: q[1], t: q[2], e: q[3], z: q[4] })), zh: x[2], wc: x[3] })) }));
  CZ_BY = new Map(CZ.map(r => [r.no, r]));
  CZ_N = CZ.reduce((n, r) => n + r.p.length, 0);

  // 文意選填：每回 [回數, 題材, 英文段落[]（[[n]] 是空格）, 選項[10], 每格 [答案 0–9, 詞性, 解析], 中譯段落[], 字數]
  BK = (D.B || []).map(a => ({ no: a[0], topic: a[1], text: a[2], o: a[3], q: a[4].map(q => ({ a: q[0], pos: q[1], e: q[2] })), zh: a[5], wc: a[6] }));
  BK_BY = new Map(BK.map(r => [r.no, r]));
  // 篇章結構：每回 [回數, 題材, 英文段落[]（[[n]] 是空格）, 選項[5], 答案[4]（0–4）, 解析[4], [多餘選項, 解析], 中譯段落[], 字數]
  PS = (D.PS || []).map(a => ({ no: a[0], topic: a[1], text: a[2], o: a[3], a: a[4], e: a[5], x: a[6], zh: a[7], wc: a[8] }));
  PS_BY = new Map(PS.map(r => [r.no, r]));
  // 混合題：每回 [回數, 類型 F/P/L, 題材, 前言, 段落 [代號, 標題, 內文], 填充 [句子, [[可接受的答案], 原文用字, 解析]×2],
  //   多選 [題幹, 選項（只有雙文題有）, 答案代號, 解析], 簡答 [題幹, [可接受的答案], 解析], 中譯[]]
  MX = (D.MX || []).map(a => ({ no: a[0], type: a[1], topic: a[2], intro: a[3], b: a[4].map(x => ({ k: x[0], h: x[1], t: x[2] })),
    f: { s: a[5][0], a: a[5][1].map(x => ({ w: x[0], src: x[1], e: x[2] })) }, m: { s: a[6][0], o: a[6][1], a: a[6][2], e: a[6][3] },
    s: { s: a[7][0], a: a[7][1], e: a[7][2] }, zh: a[8] }));
  MX_BY = new Map(MX.map(r => [r.no, r]));

  // 模擬考：整份試卷（模擬考區 5 回＋衝刺模擬考 3 回，兩個入口），題號和學測一樣（第壹部分選擇題 1–46、第貳部分混合題 47–50、第參部分中譯英 2 題和英文作文）。
  // 每回 [回數, 名稱, 詞彙 10 題, 綜合測驗 2 篇, 文意選填, 篇章結構, 閱讀測驗 3 篇, 混合題, 中譯英 2 題, 作文, 所屬的區（'' 模擬考區／'news' 衝刺模擬考）]；各欄位見 build.py 的 _ex_load。
  // 題目、詳解、中譯是本站自己寫的 HTML（build.py 只放行 i、b、u、br 等少數標籤），所以直接顯示、不跳脫。
  EXM = (D.EX || []).map(([no, name, v, c, b, ps, r, m, t, es, st]) => {
    const e = { no, name, set: st || '',
      v: v.map(x => ({ s: x[0], o: x[1], a: x[2], zh: x[3], oz: x[4], e: x[5] })),
      c: c.map(x => ({ topic: x[0], p: x[1], q: x[2].map(q => ({ o: q[0], a: q[1], oz: q[2], e: q[3] })), zh: x[3] })),
      b: { topic: b[0], p: b[1], o: b[2], a: b[3], oz: b[4], tip: b[5], zh: b[6], e: b[7] },
      ps: { topic: ps[0], p: ps[1], o: ps[2], a: ps[3], oz: ps[4], zh: ps[5], e: ps[6], tip: ps[7] },
      r: r.map(x => ({ topic: x[0], p: x[1], q: x[2].map(q => ({ s: q[0], o: q[1], fig: q[2], a: q[3], z: q[4], e: q[5] })), zh: x[3] })),
      // 混合題：fa/fp = 47、48 的正解／字形不對但給 1 分的寫法，ma = 49 正解（排序過的代號），mkey = 詳解寫的正解，mn = 49 的選項數，sa/sp = 50 同 fa/fp，si = 47–50 的 [答案, 詳解]
      m: { topic: m[0], type: m[1], intro: m[2], b: m[3].map(x => ({ k: x[0], h: x[1], t: x[2] })), ins: m[4], fill: m[5], fa: m[6], fp: m[7],
        ms: m[8], mo: m[9], ma: m[10], mkey: m[11], mn: m[12], ss: m[13], sa: m[14], sp: m[15], si: m[16], zh: m[17] },
      t: t.map(x => ({ zh: x[0], ref: x[1], pts: x[2] })),
      es: { prompt: es[0], fig: es[1], sol: es[2], ft: es[3] || '' } };   // ft：圖片的文字描述（AI 批改要用，AI 看不到 SVG）
    // 第 1–46 題的正解（選項編號），和作答陣列 S.ex[回].a 一一對應
    e.key = [...e.v.map(q => q.a), ...e.c.flatMap(p => p.q.map(q => q.a)), ...e.b.a, ...e.ps.a, ...e.r.flatMap(p => p.q.map(q => q.a))];
    e.mk = e.m.type === 'P' ? 'ABCDEFGHIJ'.slice(0, e.m.mo.length) : e.m.b.map(x => x.k).join('');   // 49 題可以選的代號
    return e;
  });
  EXM_BY = new Map(EXM.map(e => [e.no, e]));
  exSets(EXM);
  PREADY = true;
}
// 混合題多選可以選的代號：雙文題是選項 A–F，論壇題和列舉題是各段的代號
function mxKeys(r) { return r.m.o.length ? 'ABCDEF'.slice(0, r.m.o.length) : r.b.map(x => x.k).join(''); }
// 比對手寫的答案：不分大小寫，去掉雙引號、前後的空白和句尾標點
function mxNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[’‘`]/g, "'").replace(/["“”]/g, '').replace(/\s+/g, ' ').replace(/^[\s'(（]+|[\s'.。!！?？)）]+$/g, ''); }
function mxGrade(r, a) {
  a = a || { f: ['', ''], m: '', s: '' };
  const f = r.f.a.map((x, i) => !!mxNorm(a.f[i]) && x.w.some(w => mxNorm(w) === mxNorm(a.f[i])));
  const m = a.m === r.m.a, s = !!mxNorm(a.s) && r.s.a.some(x => mxNorm(x) === mxNorm(a.s));
  return { f, m, s, n: f.filter(Boolean).length + (m ? 1 : 0) + (s ? 1 : 0) };
}

// 300 字衝刺：每組 [組別, 單字[[字, 級別, 標籤 0／1 學測考過／2 指考考過／3 考過, 列[[詞性, 詞義, 搭配（**粗體**）, 黃底 0/1]], 常見陷阱[], 意思相近的字[]]]]
const SP = (DATA.SP || []).map(a => ({ no: a[0],
  w: a[1].map(x => ({ w: x[0], g: a[0], lv: x[1], tag: x[2], s: x[3].map(r => ({ p: r[0], zh: r[1], k: r[2], y: r[3] })), t: x[4] || [], n: new Set(x[5] || []) })) }));
const SP_BY = new Map(SP.map(g => [g.no, g]));
const SP_W = new Map();
SP.forEach(g => g.w.forEach(x => SP_W.set(x.w, x)));
const SP_N = SP_W.size;
const SP_VER = 3;   // 2026-12-02 改成 300 字打亂分 10 組（2 是 200 字那一版）；存檔的 sp.v 不同就不讀舊紀錄

// 兩個入口：模擬考區（第 1–5 回）和衝刺模擬考（第 6–8 回，2026-11-30 新增）。回數 no 是存檔用的代號，全站不重複；
// e.idx 是在自己那一區的第幾回，e.label 是提示訊息用的全名（衝刺卷第一回），e.g 是所屬的區。
const EX_GROUPS = [
  { id: '', route: 'exam', title: '模擬考區', run: '模擬考', tag: '', eyebrow: '整份試卷・依學測題型與配分', line: n => `${n} 回整份試卷・計時 100 分鐘`,
    intro: n => `${n} 回整份試卷，題型與配分和學測相同，一次作答 100 分鐘。`, pills: ['計時 100 分鐘', '交卷才對答案', '題目不和練習區共用'] },
  { id: 'news', route: 'exnews', title: '衝刺模擬考', run: '衝刺模擬考', tag: '衝刺卷', eyebrow: '整份試卷・閱讀測驗取材自近兩年的新聞', line: n => `${n} 回整份試卷・閱讀測驗是 2025–2026 年的時事`,
    intro: n => `${n} 回全新的整份試卷，題型與配分和學測相同。閱讀測驗取材自 2025–2026 年的新聞，詞彙題避開近七年考過的字。`, pills: ['計時 100 分鐘', '閱讀測驗是時事題材', '和模擬考區不重複'] },
];
function exSets(list) {
  EX_SETS = EX_GROUPS.map(g => ({ ...g, list: list.filter(e => e.set === g.id) })).filter(g => g.list.length);
  EX_SETS.forEach(g => g.list.forEach((e, i) => { e.idx = i + 1; e.g = g; e.label = g.tag + e.name; }));
  EX_SET_BY = Object.fromEntries(EX_SETS.map(g => [g.route, g]));
}
exSets((PN.EX || []).map(([no, name, set]) => ({ no, name, set })));   // 題組資料到之前，模擬考入口先用 data.js 裡的回數和名稱排好
const EX_LIMIT = 100 * 60;   // 作答時間（秒）
const exOptN = n => n <= 20 ? 4 : n <= 30 ? 10 : n <= 34 ? 5 : 4;   // 第 n 題有幾個選項
if (window.DATA2) initP(window.DATA2);   // data2.js 已經先到（預覽版、或從快取讀得快）
function exFresh(t0) { return { t0, t1: 0, d: 0, au: 0, a: Array(46).fill(-1), m: { f: ['', ''], m: '', s: '' }, tr: ['', ''], es: '', fl: [], sc: { f: [-1, -1], s: -1, t: [-1, -1], e: [-1, -1, -1, -1], w: 0, p: 0 } }; }

/* ================= 儲存 ================= */
const KEY = 'gsat1800-v1';
// 外觀另外存一份在這個小欄位：index.html 開頭的一小段程式會先讀它，選深色的人打開時就不會先閃一下淺色（見 applyLook 和 build.py）
const LOOK_KEY = 'gsat1800-look';
// sound 預設開啟：單字旁邊會出現喇叭按鈕，點了才念；聽音題（聽音辨義）也是按播放鈕才念。
// 會「自己出聲」的只有 autoSay（答題後自動念，預設關）。mixListen 是綜合練習要不要混入聽音題（要有聲音才答得出來，所以預設關）。
// theme 預設淺色（不跟著手機的深色模式走；要深色或跟隨系統可以在設定裡選）。
// sv 是設定的版本：2 = 已經套用過「發音預設開啟」，3 = 已經套用過「外觀預設淺色」（見 normalize）
const DEFAULTS = { goal: 30, newN: 10, grad: 2, sound: true, autoSay: false, mixListen: false, accent: 'en-US', rate: 0.9, autoNext: false,
  mixTyping: false, zhFirst: false, theme: 'light', fs: 'm', exam: '2027-01-22', reviewN: 30, sv: 3 };
const SETUP0 = { mode: 'e2c', cards: CARDS.map(c => c.no), levels: [3, 4, 5], filter: 'all', count: 20, order: 'random',
  mockN: 10, mockSrc: 'mix', mockTimed: true };
function fresh() { return { app: 'gsat1800', v: 1, w: {}, days: {}, modes: {}, fav: {}, set: { ...DEFAULTS }, setup: { ...SETUP0, cards: SETUP0.cards.slice() }, sess: null, tr: { d: {}, a: {} }, cz: { d: {}, a: {} }, rd: { d: {}, a: {} }, bk: { d: {}, a: {} }, ps: { d: {}, a: {} }, mx: { d: {}, a: {} }, ex: {}, sp: { c: {}, e: {}, f: {}, x: {}, v: SP_VER }, bak: { d: 0, s: 0 }, since: dkey() }; }
const HEADS = new Set(W.map(w => w.w));
const TYPE_KEYS = ['e2c', 'c2e', 'cloze', 'past', 'listen', 'coll', 'spell'];
const MODE_KEYS = ['e2c', 'c2e', 'cloze', 'mix', 'past', 'mock', 'cards', 'coll', 'spell', 'listen'];
const FILTER_KEYS = ['all', 'new', 'learning', 'due', 'wrong', 'fav', 'ans', 'recent'];
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
function cleanSess(x) {
  // 未完成的練習：逐欄檢查，任何一題不合格就整個丟掉
  if (!isObj(x) || !Array.isArray(x.qs) || !x.qs.length || x.qs.length > 400) return null;
  let qs = [];
  const redo = [];   // 舊版存檔裡「答錯後再插進來補練一次」的題目
  for (const q of x.qs) {
    if (!isObj(q) || !TYPE_KEYS.includes(q.t) || !W[q.wi]) return null;
    const c = { t: q.t, wi: +q.wi };
    redo.push(!!q.retry);
    if (q.t === 'past') { if (!PAST[q.pid]) return null; c.pid = +q.pid; }
    if (q.t === 'cloze' && !ORIG.has(c.wi)) return null;
    if (q.t === 'coll' || q.t === 'spell') {
      if (!Array.isArray(q.acc) || !q.acc.length) return null;
      c.acc = q.acc.map(String); c.h = Math.max(1, num(q.h, 1));
      if (q.t === 'coll') { if (typeof q.k !== 'string' || !/\{[^}]+\}/.test(q.k)) return null; c.k = q.k; }
    } else {
      if (!Array.isArray(q.opts) || q.opts.length !== 4) return null;
      c.opts = q.opts.map(o => ({ t: String(o && o.t), wi: W[o && o.wi] ? +o.wi : -1, ok: o && o.ok ? 1 : 0 }));
      if (c.opts.filter(o => o.ok).length !== 1) return null;
    }
    qs.push(c);
  }
  const i = Math.max(0, Math.min(qs.length, Math.floor(num(x.i))));
  let a = null;
  if (isObj(x.a)) a = { ok: !!x.a.ok, ...(x.a.j != null ? { j: num(x.a.j, -1) } : {}), ...(x.a.v != null ? { v: String(x.a.v) } : {}) };
  // 現在每一題只出現一次：舊存檔裡還沒做到的補練題直接拿掉（拿掉的都在目前這題之後，或就是還沒作答的這一題，所以 i 不用動）
  qs = qs.filter((q, k) => !(redo[k] && (k > i || (k === i && !a))));
  if (i >= qs.length) return null;   // 剩下的都做完了，沒有可以接著做的
  return { title: String(x.title || '練習').slice(0, 40), mode: MODE_KEYS.concat('word').includes(x.mode) ? x.mode : 'mix', qs, i,
    n: Math.max(0, num(x.n)), c: Math.max(0, num(x.c)), wrong: (Array.isArray(x.wrong) ? x.wrong : []).map(Number).filter(k => W[k]),
    t0: num(x.t0, Date.now()), a, words: (Array.isArray(x.words) ? x.words : []).map(Number).filter(k => W[k]) };
}
function normalize(o) {
  const s = fresh();
  if (!PREADY) PEND = isObj(o) ? Object.fromEntries(PKEYS.filter(k => isObj(o[k])).map(k => [k, o[k]])) : {};   // 題組資料還沒到：這幾欄先原樣保留
  if (!isObj(o)) return s;
  if (isObj(o.w)) for (const k in o.w) {
    const r = o.w[k]; if (!HEADS.has(k) || !isObj(r)) continue;
    const t = {};
    for (const f of ['b', 'd', 'n', 'c', 'x', 'st', 'sd', 'lp', 'ls', 'lw', 'wb', 'gr']) if (r[f] != null) t[f] = num(r[f]);
    t.b = Math.max(0, Math.min(6, Math.floor(t.b || 0)));
    for (const f of ['d', 'n', 'c', 'x', 'st']) t[f] = t[f] || 0;
    if (t.x && !t.lw) t.lw = t.ls || today();
    s.w[k] = t;
  }
  if (isObj(o.days)) for (const k in o.days) { const r = o.days[k]; if (dnum(k) != null && isObj(r)) { s.days[k] = { q: num(r.q), c: num(r.c), f: num(r.f) }; if (r.t != null) s.days[k].t = num(r.t); } }
  if (isObj(o.tr)) {
    // 中譯英：d = 每組最後練習的日子，a = 自己寫的答案（鍵為「組-句」）
    if (isObj(o.tr.d)) for (const k in o.tr.d) if (TR_BY.has(+k) && String(+k) === k) s.tr.d[k] = num(o.tr.d[k], today());
    if (isObj(o.tr.a)) for (const k in o.tr.a) { const m = /^(\d+)-([12])$/.exec(k), v = o.tr.a[k]; if (m && TR_BY.has(+m[1]) && typeof v === 'string' && v) s.tr.a[k] = v.slice(0, 2000); }
  }
  if (isObj(o.cz)) {
    // 綜合測驗：a = 每篇五格的作答，d = [對答案那天, 答對題數]
    const okKey = k => { const m = /^(\d+)-([1-9])$/.exec(k); return !!m && CZ_BY.has(+m[1]) && +m[2] <= CZ_BY.get(+m[1]).p.length; };
    if (isObj(o.cz.a)) for (const k in o.cz.a) { const v = o.cz.a[k]; if (okKey(k) && Array.isArray(v) && v.length === 5) s.cz.a[k] = v.map(x => { x = Math.floor(num(x, -1)); return x >= 0 && x <= 3 ? x : -1; }); }
    if (isObj(o.cz.d)) for (const k in o.cz.d) { const v = o.cz.d[k]; if (okKey(k) && Array.isArray(v) && s.cz.a[k] && s.cz.a[k].every(x => x >= 0)) s.cz.d[k] = [num(v[0], today()), Math.max(0, Math.min(5, Math.floor(num(v[1]))))]; }
  }
  if (isObj(o.rd)) {
    // 閱讀測驗：a = 每篇四題的作答，d = [對答案那天, 答對題數]
    const okKey = k => { const m = /^(\d+)-([1-9])$/.exec(k); return !!m && RD_BY.has(+m[1]) && +m[2] <= RD_BY.get(+m[1]).p.length; };
    if (isObj(o.rd.a)) for (const k in o.rd.a) { const v = o.rd.a[k]; if (okKey(k) && Array.isArray(v) && v.length === 4) s.rd.a[k] = v.map(x => { x = Math.floor(num(x, -1)); return x >= 0 && x <= 3 ? x : -1; }); }
    if (isObj(o.rd.d)) for (const k in o.rd.d) { const v = o.rd.d[k]; if (okKey(k) && Array.isArray(v) && s.rd.a[k] && s.rd.a[k].every(x => x >= 0)) s.rd.d[k] = [num(v[0], today()), Math.max(0, Math.min(4, Math.floor(num(v[1]))))]; }
  }
  // 文意選填、篇章結構：a = 每回各格選了第幾個選項（沒填 -1），d = [對答案那天, 答對格數]；答對格數用現在的答案重算
  const pickSet = (src, dst, BY, n, m, keyOf) => {
    if (!isObj(src)) return;
    const okKey = k => String(+k) === k && BY.has(+k);
    if (isObj(src.a)) for (const k in src.a) { const v = src.a[k]; if (okKey(k) && Array.isArray(v) && v.length === n) { const a = v.map(x => { x = Math.floor(num(x, -1)); return x >= 0 && x < m ? x : -1; }); if (a.some(x => x >= 0)) dst.a[k] = a; } }
    if (isObj(src.d)) for (const k in src.d) { const v = src.d[k], a = dst.a[k]; if (okKey(k) && Array.isArray(v) && a && a.every(x => x >= 0)) { const key = keyOf(BY.get(+k)); dst.d[k] = [num(v[0], today()), a.filter((x, i) => x === key[i]).length]; } }
  };
  pickSet(o.bk, s.bk, BK_BY, 10, 10, r => r.q.map(q => q.a));
  pickSet(o.ps, s.ps, PS_BY, 4, 5, r => r.a);
  if (isObj(o.mx)) {
    // 混合題：a = { f: [第 47 格, 第 48 格], m: 多選選的代號, s: 簡答 }，d = [對答案那天, 答對題數, 簡答自己判定算對 0/1]
    const okKey = k => String(+k) === k && MX_BY.has(+k);
    const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    if (isObj(o.mx.a)) for (const k in o.mx.a) {
      const v = o.mx.a[k]; if (!okKey(k) || !isObj(v)) continue;
      const keys = mxKeys(MX_BY.get(+k));
      const a = { f: [0, 1].map(i => str(Array.isArray(v.f) ? v.f[i] : '', 40)), m: [...new Set(str(v.m, 20).split(''))].filter(c => keys.includes(c)).sort().join(''), s: str(v.s, 200) };
      if (a.f[0] || a.f[1] || a.m || a.s) s.mx.a[k] = a;
    }
    if (isObj(o.mx.d)) for (const k in o.mx.d) {
      const v = o.mx.d[k], a = s.mx.a[k]; if (!okKey(k) || !Array.isArray(v) || !a) continue;
      const g = mxGrade(MX_BY.get(+k), a), self = !g.s && v[2] && mxNorm(a.s) ? 1 : 0;
      s.mx.d[k] = [num(v[0], today()), g.n + self, self];
    }
  }
  if (isObj(o.ex)) {
    // 模擬考：每回 { t0 開始, t1 交卷（還在作答是 0）, d 交卷那天, au 時間到自動交卷, a 1–46 題, m 混合題, tr 中譯英, es 作文, fl 標記, sc 自評 }
    const now = Date.now(), str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
    const pt = (x, max) => { x = Math.floor(num(x, -1)); return x >= 0 && x <= max ? x : -1; };
    for (const k in o.ex) {
      const v = o.ex[k], e = EXM_BY.get(+k), t0 = isObj(v) ? num(v.t0) : 0;
      if (!e || String(+k) !== k || !(t0 > 0) || t0 > now + DAY) continue;
      const r = exFresh(t0), t1 = num(v.t1);
      if (t1 >= t0) { r.t1 = Math.min(t1, t0 + EX_LIMIT * 1000); const d = Math.floor(num(v.d)); r.d = d > 0 ? d : dayOf(r.t1); r.au = v.au ? 1 : 0; }
      if (Array.isArray(v.a)) r.a = r.a.map((_, i) => { const x = Math.floor(num(v.a[i], -1)); return x >= 0 && x < exOptN(i + 1) ? x : -1; });
      [[20, 30], [30, 34]].forEach(([from, to]) => { const seen = new Set(); for (let i = from; i < to; i++) if (r.a[i] >= 0) { if (seen.has(r.a[i])) r.a[i] = -1; else seen.add(r.a[i]); } });   // 文意選填、篇章結構的選項只能用一次
      if (isObj(v.m)) r.m = { f: [0, 1].map(i => str(Array.isArray(v.m.f) ? v.m.f[i] : '', 40)), m: [...new Set(str(v.m.m, 20).split(''))].filter(c => e.mk.includes(c)).sort().join(''), s: str(v.m.s, 200) };
      if (Array.isArray(v.tr)) r.tr = [0, 1].map(i => str(v.tr[i], 2000));
      r.es = str(v.es, 6000);
      if (Array.isArray(v.fl)) r.fl = [...new Set(v.fl.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 50))].sort((a, b) => a - b);
      if (isObj(v.sc)) {
        const sc = v.sc, arr = (x, n, max) => Array.from({ length: n }, (_, i) => pt(Array.isArray(x) ? x[i] : -1, max));
        r.sc = { f: arr(sc.f, 2, 2), s: pt(sc.s, 2), t: arr(sc.t, 2, 8), e: arr(sc.e, 4, 5), w: sc.w ? 1 : 0, p: sc.p ? 1 : 0 };
      }
      s.ex[k] = r;
    }
  }
  if (isObj(o.sp) && o.sp.v === SP_VER) {   // 舊版（200 字、分類分組的 300 字）的組別內容不同，不沿用
    // 300 字衝刺：c／e = 中選英／英選中每組最近一次整組測驗 [那天, 答對, 題數]，f = 這一組字卡看完那天，x = 答錯、還沒再答對的字（值是答錯那天）
    for (const m of ['c', 'e']) if (isObj(o.sp[m])) for (const k in o.sp[m]) { const v = o.sp[m][k], g = SP_BY.get(+k); if (g && String(+k) === k && Array.isArray(v)) s.sp[m][k] = [num(v[0], today()), Math.max(0, Math.min(g.w.length, Math.floor(num(v[1])))), g.w.length]; }
    if (isObj(o.sp.f)) for (const k in o.sp.f) if (SP_BY.has(+k) && String(+k) === k && num(o.sp.f[k]) > 0) s.sp.f[k] = num(o.sp.f[k]);
    if (isObj(o.sp.x)) for (const k in o.sp.x) if (SP_W.has(k) && num(o.sp.x[k]) > 0) s.sp.x[k] = num(o.sp.x[k]);
  }
  if (isObj(o.modes)) for (const k of TYPE_KEYS) { const r = o.modes[k]; if (isObj(r)) s.modes[k] = { q: num(r.q), c: num(r.c) }; }
  if (isObj(o.fav)) for (const k in o.fav) if (HEADS.has(k) && o.fav[k]) s.fav[k] = num(o.fav[k], today());
  const src = isObj(o.set) ? o.set : {};
  const pickv = (k, allowed) => { const v = allowed.find(a => a === src[k] || (typeof a === 'number' && src[k] !== '' && src[k] != null && a === +src[k])); if (v !== undefined) s.set[k] = v; };
  pickv('goal', [10, 20, 30, 50, 80, 100]); pickv('newN', [5, 10, 15, 20, 30]); pickv('reviewN', [20, 30, 50, 100]); pickv('grad', [0, 1, 2, 3]);
  pickv('accent', ['en-US', 'en-GB']); pickv('rate', [0.7, 0.9, 1]); pickv('theme', ['auto', 'light', 'dark']); pickv('fs', ['m', 'l', 'xl']);
  ['sound', 'autoSay', 'autoNext', 'mixTyping', 'zhFirst', 'mixListen'].forEach(k => { if (typeof src[k] === 'boolean') s.set[k] = src[k]; });
  // 2026-11 起發音預設開啟。舊存檔裡的 sound: false 分不出是「沒動過」還是「自己關的」，所以沒有 sv 的存檔一律開啟一次（之後再關就會記住）：
  // 原本關著的人只會多出喇叭按鈕，並確保不會自動念；原本就自己開著的人，設定和綜合練習裡的聽音題都照舊
  if (isObj(o.set) && !(num(src.sv) >= 2)) {
    const had = src.sound === true;
    s.set.sound = true; s.set.mixListen = had;
    if (!had) s.set.autoSay = false;
  }
  // 2026-11 起外觀預設淺色。舊存檔裡的「跟隨系統」同樣分不出是沒動過還是自己選的，所以 sv 不到 3 的存檔改成淺色一次：
  // 自己選了深色的人不動；之後再選「跟隨系統」會記住。這裡只動 theme 這一個設定，學習紀錄完全不碰
  if (isObj(o.set) && !(num(src.sv) >= 3) && s.set.theme === 'auto') s.set.theme = 'light';
  if (typeof src.exam === 'string' && dnum(src.exam) != null) s.set.exam = src.exam;
  const su = isObj(o.setup) ? o.setup : {};
  if (MODE_KEYS.includes(su.mode)) s.setup.mode = su.mode;
  if (Array.isArray(su.cards)) { const c = [...new Set(su.cards.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= CARDS.length))].sort((a, b) => a - b); if (c.length) s.setup.cards = c; }
  if (Array.isArray(su.levels)) { const lv = su.levels.map(Number), l = [3, 4, 5].filter(n => lv.includes(n)); if (l.length) s.setup.levels = l; }
  if (FILTER_KEYS.includes(su.filter)) s.setup.filter = su.filter;
  if ([10, 20, 30, 50, 100].includes(+su.count)) s.setup.count = +su.count;
  if (['random', 'seq', 'weak'].includes(su.order)) s.setup.order = su.order;
  if ([10, 20, 30].includes(+su.mockN)) s.setup.mockN = +su.mockN;
  if (['mix', 'orig', 'past'].includes(su.mockSrc)) s.setup.mockSrc = su.mockSrc;
  if (typeof su.mockTimed === 'boolean') s.setup.mockTimed = su.mockTimed;
  s.sess = cleanSess(o.sess);
  if (typeof o.since === 'string' && dnum(o.since) != null) s.since = o.since;
  // 備份提醒：d = 上次備份那天，s = 按「之後再說」那天（都是天數；沒有就是 0，未來的日期不算）
  if (isObj(o.bak)) for (const k of ['d', 's']) { const v = Math.floor(num(o.bak[k])); if (v > 0 && v <= today()) s.bak[k] = v; }
  return s;
}
let storeOK = true;
function load() { try { const t = localStorage.getItem(KEY); return normalize(t ? JSON.parse(t) : null); } catch (e) { storeOK = false; return fresh(); } }
let S = load();
const fullS = () => (PEND ? { ...S, ...PEND } : S);   // 題組資料還沒到時，存檔和備份要放回原樣保留的題組紀錄
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(fullS())); storeOK = true; }
  catch (e) { if (storeOK) toast('這個瀏覽器無法儲存進度（可能是無痕模式）'); storeOK = false; }
}

/* ================= 備份提醒 ================= */
// 紀錄只存在這個瀏覽器，所以累積了一些天數、又一陣子沒備份時，首頁會出現一張小卡。
// S.bak.d = 上次備份（下載備份檔或複製備份碼）那天，S.bak.s = 按「之後再說」那天
const BAK_DAYS = 7, BAK_GAP = 14;   // 有幾天的紀錄才提醒；隔幾天沒備份（或按了之後再說）再提醒一次
function bakDue() {
  if (!storeOK) return null;   // 存不進去的瀏覽器（例如無痕模式）首頁已經另外說明
  const t = today(), b = S.bak;
  const ks = Object.keys(S.days).filter(k => { const r = S.days[k]; return !!(r.q || r.f || r.t); });
  if (ks.length < BAK_DAYS) return null;
  if (b.d && (t - b.d < BAK_GAP || !ks.some(k => dnum(k) > b.d))) return null;   // 剛備份過，或備份之後沒有再練習
  if (b.s && t - b.s < BAK_GAP) return null;
  return { days: ks.length, ago: b.d ? t - b.d : 0 };
}
function bakMark() { S.bak.d = today(); S.bak.s = 0; save(); }

/* ================= 熟練度與間隔複習 ================= */
// 盒子 b：0 未學、1–2 學習中、3–4 熟悉、5–6 精熟；答對且當天第一次升級才升一盒，間隔 1/2/4/7/15/30 天
const INT = [0, 1, 2, 4, 7, 15, 30];
const LVN = ['未學', '學習中', '熟悉', '精熟'];
const wsMake = w => S.w[w.w] || (S.w[w.w] = { b: 0, d: 0, n: 0, c: 0, x: 0, st: 0 });
function lvl(w) { const s = S.w[w.w]; if (!s || (!s.n && !s.b)) return 0; return s.b >= 5 ? 3 : s.b >= 3 ? 2 : 1; }
const isDue = (w, t = today()) => { const s = S.w[w.w]; return !!s && s.b > 0 && s.d <= t; };
const isWrong = w => !!(S.w[w.w] && S.w[w.w].wb);
const isFav = w => !!S.fav[w.w];
function dayRec() { const k = dkey(); return S.days[k] || (S.days[k] = { q: 0, c: 0, f: 0 }); }
function record(w, ok, type, how = {}) {
  const s = wsMake(w), t = today();
  s.n++; s.ls = t;
  if (ok) {
    s.c++;
    if (how.hint) { if (s.b < 1) s.b = 1; s.d = Math.min(s.d || t + 1, t + 1); }
    else {
      if (s.sd !== t) { s.st = (s.st || 0) + 1; s.sd = t; }
      if (s.lp !== t) { s.b = Math.min(6, (s.b || 0) + 1); s.lp = t; }
      s.d = t + INT[s.b];
      if (s.wb && S.set.grad > 0 && s.st >= S.set.grad) { s.wb = 0; s.gr = t; toast(`${w.w} 從錯題本畢業了`); }
    }
  } else {
    s.x++; s.st = 0; s.sd = t; s.b = 1; s.d = t; s.lp = t; s.wb = 1; s.lw = t;
  }
  const r = dayRec(); r.q++; if (ok) r.c++;
  const m = S.modes[type] || (S.modes[type] = { q: 0, c: 0 }); m.q++; if (ok) m.c++;
}
function markEasy(w) { const s = wsMake(w), t = today(); s.b = Math.max(s.b, 5); s.d = t + INT[s.b]; s.lp = t; s.ls = t; s.wb = 0; }
function rateCard(w, r) {
  const s = wsMake(w), t = today(); s.ls = t;
  if (r === 1) { s.b = 1; s.d = t; }
  else if (r === 2) { if (s.b < 1) { s.b = 1; s.d = t + 1; } }
  else markEasy(w);
  dayRec().f++;
}
function streak() {
  let t = today(), n = 0;
  const act = k => { const r = S.days[dkey(k)]; return r && (r.q || r.f || r.t); };
  if (!act(t)) t--;
  while (act(t)) { n++; t--; }
  return n;
}
function levelCounts(list) { const L = [0, 0, 0, 0]; list.forEach(w => L[lvl(w)]++); return L; }

/* ================= 發音（瀏覽器內建語音） ================= */
const TTS = {
  ok: typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined',
  v: null,
  pick() {
    if (!this.ok) return;
    try {
      const vs = window.speechSynthesis.getVoices() || [];
      const want = S.set.accent;
      const en = vs.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith('en'));
      const exact = en.filter(v => v.lang.replace('_', '-').toLowerCase() === want.toLowerCase());
      const pref = /Samantha|Ava|Allison|Susan|Google US|Daniel|Serena|Kate|Google UK|Aria|Jenny|Guy|Libby|Sonia/;
      this.v = exact.find(v => pref.test(v.name)) || exact.find(v => v.localService) || exact[0] || en[0] || null;
    } catch (e) { this.v = null; }
  },
  say(text) {
    if (!this.ok || !S.set.sound || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.v ? this.v.lang : S.set.accent;
      if (this.v) u.voice = this.v;
      u.rate = S.set.rate;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 不支援就安靜略過 */ }
  },
  stop() { try { if (this.ok) window.speechSynthesis.cancel(); } catch (e) {} },
};
if (TTS.ok) { TTS.pick(); try { window.speechSynthesis.onvoiceschanged = () => TTS.pick(); } catch (e) {} }
const canListen = () => TTS.ok && S.set.sound;

/* ================= 題目 ================= */
const TYPES = {
  e2c: { name: '英選中', desc: '給英文單字，從四個中文意思選出正確的' },
  c2e: { name: '中選英', desc: '給中文意思，從四個英文單字選出正確的' },
  cloze: { name: '原創題', desc: '本站自編的學測詞彙題，1800 字各一題' },
  past: { name: '歷屆詞彙題', desc: '學測、指考真題，官方選項' },
  listen: { name: '聽音辨義', desc: '聽發音，選中文意思' },
  coll: { name: '搭配詞填空', desc: '打出常見搭配裡缺的字', typing: true },
  spell: { name: '拼字', desc: '看中文，拼出英文', typing: true },
};
const MODES = [
  { id: 'e2c', ...TYPES.e2c }, { id: 'c2e', ...TYPES.c2e }, { id: 'cloze', ...TYPES.cloze },
  { id: 'mix', name: '綜合練習', desc: '選擇題題型混合出題' },
  { id: 'past', ...TYPES.past },
  { id: 'mock', name: '詞彙限時測驗', desc: '詞彙題計時作答，交卷才對答案' },
  { id: 'cards', name: '字卡', desc: '翻卡背誦，自己評熟悉度' },
  { id: 'coll', ...TYPES.coll }, { id: 'spell', ...TYPES.spell }, { id: 'listen', ...TYPES.listen },
];
// 主要模式：1 英選中、2 中選英、3 原創題（單字題，共用練習設定）
const MAIN_MODES = ['e2c', 'c2e', 'cloze'];
// 4 之後是題組型，各有自己的頁面，順序和學測考卷一樣：
// 4 綜合測驗（#cloze）、5 文意選填（#bank）、6 篇章結構（#struct）、7 閱讀測驗（#read）、8 混合題（#mixed）、9 中譯英（#trans）
// 10 是 300 字衝刺（#sprint）：考前衝刺的單字，自己一套紀錄；點進去分中選英、英選中、字卡三個子頁（#sp-c2e、#sp-e2c、#sp-card）
const CZ_MODE = { name: '綜合測驗', desc: '每回 2 篇短文、每篇 5 格，附詳解與中譯' };
const BK_MODE = { name: '文意選填', desc: '每回 10 格配 10 個選項，附解析與中譯' };
const PS_MODE = { name: '篇章結構', desc: '每回 4 格配 5 個句子，附解析與中譯' };
const RD_MODE = { name: '閱讀測驗', desc: '每回 3 篇文章、每篇 4 題，附詳解與中譯' };
const MX_MODE = { name: '混合題', desc: '每回 1 個題組：填充、多選、簡答，附解析' };
const TR_MODE = { name: '中譯英', desc: '看中文寫出英文句子，附參考解答' };
const SP_MODE = { name: '300 字衝刺', desc: `${SP.length} 組共 ${SP_N} 字：中選英、英選中、字卡` };
const SETS = [
  { id: 'cloze', m: CZ_MODE, n: PN.C, next: 'czNext' }, { id: 'bank', m: BK_MODE, n: PN.B, next: 'bkNext' },
  { id: 'struct', m: PS_MODE, n: PN.PS, next: 'psNext' }, { id: 'read', m: RD_MODE, n: PN.R, next: 'rdNext' },
  { id: 'mixed', m: MX_MODE, n: PN.MX, next: 'mxNext' }, { id: 'trans', m: TR_MODE, n: TR.length, next: 'trNext' },
  { id: 'sprint', m: SP_MODE, n: SP.length, next: 'spNext' },
].filter(x => x.n);
const MODE_NO = {};
SETS.forEach((x, i) => { MODE_NO[x.id] = MAIN_MODES.length + 1 + i; });
const MAIN_N = '三四五六七八九十'[SETS.length];
const modeName = m => (MODES.find(x => x.id === m) || {}).name || '練習';
function hasType(t, w) {
  if (t === 'cloze') return ORIG.has(w.i);
  if (t === 'past') return PAST_BY.has(w.i);
  if (t === 'coll') return w.kb.length > 0;
  if (t === 'listen') return canListen();
  return true;
}
function modeHas(mode, w) {
  if (mode === 'mix' || mode === 'cards') return true;
  if (mode === 'mock') { const src = S.setup.mockSrc; return (src !== 'past' && ORIG.has(w.i)) || (src !== 'orig' && PAST_BY.has(w.i)); }
  return hasType(mode, w);
}
function clash(a, b) { if (a === b || a.syn.has(b.i)) return true; for (const x of a.bi) if (b.bi.has(x)) return true; return false; }
function pickDistractors(w, n = 3) {
  const out = [];
  const tryPool = pool => { for (const x of shuffle(pool)) { if (out.length >= n) return; if (x === w || out.includes(x) || (x.g === w.g && x.cat === w.cat) || clash(w, x) || out.some(y => clash(y, x))) continue; out.push(x); } };
  const same = w.card.words.filter(x => x.p1 === w.p1);
  const sec = (BYPOS[w.p1] || []).filter(x => x.card.sec === w.card.sec && x.g !== w.g);
  tryPool(same); tryPool(sec); tryPool(BYPOS[w.p1] || []); tryPool(W);
  if (out.length < n) for (const x of shuffle(W)) { if (out.length >= n) break; if (x !== w && !out.includes(x) && !clash(w, x)) out.push(x); }
  return out;
}
function mixType(w) {
  const o = [['e2c', 3], ['c2e', 3]];
  if (ORIG.has(w.i)) o.push(['cloze', 4]);
  if (PAST_BY.has(w.i)) o.push(['past', 3]);
  if (canListen() && S.set.mixListen) o.push(['listen', 1]);
  if (S.set.mixTyping) { o.push(['spell', 1]); if (w.kb.length) o.push(['coll', 1]); }
  let r = Math.random() * o.reduce((a, b) => a + b[1], 0);
  for (const [t, wt] of o) if ((r -= wt) < 0) return t;
  return 'e2c';
}
function makeQ(t, w, p) {
  if (t === 'cloze') {
    const o = ORIG.get(w.i), ans = o.s.match(/\{([^}]+)\}/)[1];
    return { t, wi: w.i, opts: shuffle([{ t: ans, wi: w.i, ok: 1 }, ...o.ds.map((d, j) => ({ t: d, wi: o.di[j], ok: 0 }))]) };
  }
  if (t === 'past') {
    p = p || pickOne(PAST_BY.get(w.i));
    return { t, wi: w.i, pid: p.id, opts: p.opts.map((x, j) => ({ t: x, wi: p.oi[j], ok: j === p.ans ? 1 : 0 })) };
  }
  if (t === 'coll') { const k = pickOne(w.kb); return { t, wi: w.i, k, acc: [k.match(/\{([^}]+)\}/)[1].toLowerCase()], h: 1 }; }
  if (t === 'spell') return { t, wi: w.i, acc: w.forms.slice(), h: 1 };
  const ds = pickDistractors(w);
  return { t, wi: w.i, opts: shuffle([w, ...ds]).map(x => ({ t: t === 'c2e' ? x.w : x.zh, wi: x.i, ok: x === w ? 1 : 0 })) };
}
/* ================= 範圍與排序 ================= */
const FILTERS = [['all', '全部'], ['new', '沒學過'], ['learning', '學習中'], ['due', '到期複習'], ['wrong', '錯題本'], ['fav', '收藏'], ['ans', '曾當考題答案'], ['recent', '近十年學測出現']];
function passFilter(w, f, t) {
  const s = S.w[w.w];
  switch (f) {
    case 'new': return lvl(w) === 0;
    case 'learning': return lvl(w) === 1;
    case 'due': return !!(s && s.b > 0 && s.d <= t);
    case 'wrong': return !!(s && s.wb);
    case 'fav': return !!S.fav[w.w];
    case 'ans': return w.ca > 0;
    case 'recent': return w.g10 > 0;
    default: return true;
  }
}
function rangeWords(st = S.setup) {
  const cs = new Set(st.cards), lv = new Set(st.levels), t = today();
  return W.filter(w => cs.has(w.g) && lv.has(w.lv) && passFilter(w, st.filter, t));
}
function orderWords(list, order) {
  if (order === 'seq') return list.slice().sort((a, b) => a.i - b.i);
  if (order === 'weak') {
    const t = today();
    const sc = w => { const s = S.w[w.w]; if (!s || (!s.n && !s.b)) return 3; if (s.wb) return 0; if (s.d <= t) return 1; return 2 + s.b / 10; };
    return shuffle(list).sort((a, b) => sc(a) - sc(b));
  }
  return shuffle(list);
}
function rangeLabel(st) {
  if (st.cards.length === CARDS.length) return '全部 60 組';
  const secs = SECS.filter(s => s.cards.every(n => st.cards.includes(n)));
  const partial = st.cards.filter(n => !secs.some(s => s.cards.includes(n)));
  const parts = secs.map(s => `${s.key} ${s.name}`);
  if (partial.length) parts.push(partial.length <= 4 ? `第 ${partial.sort((a, b) => a - b).join('、')} 組` : `另 ${partial.length} 組`);
  return `${st.cards.length} 組：${parts.join('、')}`;
}

/* ================= 介面小元件 ================= */
let toastT = 0;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
let dlgDone = null;
function ask(msg, yes = '確定', no = '取消') {
  return new Promise(res => {
    const d = $('#dialog');
    $('#dlgMsg').textContent = msg; $('#dlgYes').textContent = yes; $('#dlgNo').textContent = no;
    d.hidden = false;
    if (navUserActive()) layerPush();   // 對話框也算一層：按返回只關掉對話框（見「返回鍵」）
    const done = v => { d.hidden = true; dlgDone = null; res(v); };
    dlgDone = done;
    $('#dlgYes').onclick = () => done(true);
    $('#dlgNo').onclick = () => done(false);
    setTimeout(() => $('#dlgNo').focus(), 30);
  });
}
let sheetFrom = null, sheetOV = null;
function openSheet(html) {
  if ($('#sheet').hidden) { sheetFrom = document.activeElement; sheetOV = OV; }
  $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; $('.sheet').scrollTop = 0; layerPush();
  const t = $('#sheetTitle') || $('.sheet'); t.tabIndex = -1; t.focus({ preventScroll: true });
}
let sheetClose = null;
// 面板和對話框開著時，Tab／Shift+Tab 只在裡面繞，不會跑到後面看不到的頁面
function trapTab(e, box) {
  const f = $$('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(x => !x.disabled && x.getClientRects().length);
  const i = f.indexOf(document.activeElement);
  if (!f.length || (e.shiftKey ? i <= 0 : i === f.length - 1 || !box.contains(document.activeElement))) { e.preventDefault(); if (f.length) f[e.shiftKey ? f.length - 1 : 0].focus(); }
}
function closeSheet() {
  $('#sheet').hidden = true; const f = sheetClose; sheetClose = null; if (f) f();
  // 關掉後還在同一層（沒有接著開練習畫面、沒有換頁）才把焦點還給原本的按鈕
  const b = sheetFrom, ov = sheetOV; sheetFrom = null;
  setTimeout(() => { if (b && b.isConnected && $('#sheet').hidden && OV === ov) b.focus({ preventScroll: true }); }, 0);
}
// 答題結果念給螢幕閱讀器聽（畫面上的回饋區不會自動被念出來）
function srSay(t) { const r = $('#srLive'); if (!r || !t) return; r.textContent = ''; setTimeout(() => { r.textContent = t; }, 60); }
const sayBtn = (text, cls = 'say') => S.set.sound && TTS.ok ? `<button class="${cls}" type="button" data-act="say" data-text="${esc(text)}" aria-label="念出 ${esc(text)}">${ICON.speak}</button>` : '';
const starBtn = w => `<button class="icon-btn ${isFav(w) ? 'on' : ''}" type="button" data-act="star" data-wi="${w.i}" aria-pressed="${isFav(w)}" aria-label="收藏 ${esc(w.w)}">${ICON.star}</button>`;
function mbar(L) {
  return `<div class="mbar" role="img" aria-label="精熟 ${L[3]}、熟悉 ${L[2]}、學習中 ${L[1]}、未學 ${L[0]}">${[3, 2, 1, 0].filter(k => L[k]).map(k => `<i class="L${k}" style="flex:${L[k]} 1 0"></i>`).join('')}</div>`;
}
function legend(L) { return `<div class="legend">${[[3, '精熟'], [2, '熟悉'], [1, '學習中'], [0, '未學']].map(([k, n]) => `<span><i class="L${k}"></i>${n} <b>${L[k]}</b></span>`).join('')}</div>`; }
function minibar(L) { return `<span class="minibar">${[3, 2, 1, 0].filter(k => L[k]).map(k => `<i class="L${k}" style="flex:${L[k]} 1 0"></i>`).join('')}</span>`; }
function wordRow(w, meta = '') {
  const L = lvl(w);
  return `<div class="wrow"><span class="dot L${L}" title="${LVN[L]}"></span><button class="main" type="button" data-act="word" data-wi="${w.i}"><b>${esc(w.w)}</b><small><i>${esc(w.p)}</i>${esc(w.zh)}</small></button><span class="side">${meta ? `<span class="meta">${meta}</span>` : ''}${starBtn(w)}</span></div>`;
}
const blankStem = s => esc(s).replace(/\{[^}]+\}/, '<span class="blank">_____</span>');
const fillStem = s => esc(s).replace(/\{([^}]+)\}/, '<mark>$1</mark>');
const pastBlank = p => esc(p.stem).replace('_____', '<span class="blank">_____</span>');
const pastFill = p => esc(p.stem).replace('_____', `<mark>${esc(p.opts[p.ans])}</mark>`);
function exHTML(ex) {
  if (!ex) return '';
  const i = ex.indexOf('：');
  const src = i > 0 ? ex.slice(0, i) : '', txt = i > 0 ? ex.slice(i + 1) : ex;
  return `<p class="ex">${esc(txt).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>')}</p>${src ? `<p class="src">出處：大考中心 ${esc(src)}英文考科（節錄）</p>` : ''}`;
}
function patHTML(a, h) { return a.split('').map((ch, i) => i < h ? `<b>${esc(ch)}</b>` : /[A-Za-z]/.test(ch) ? '_' : esc(ch)).join(' '); }
async function copyText(text, okMsg = '已複製') {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch (e) { showCopyBox(text, '請長按下面的文字，全選後複製。'); }
}
function showCopyBox(text, msg) {
  openSheet(`<h2 id="sheetTitle">複製文字</h2><p class="muted">${esc(msg)}</p><textarea class="copybox" id="copyBox" readonly>${esc(text)}</textarea>`);
  setTimeout(() => { const b = $('#copyBox'); if (b) { b.focus(); b.select(); } }, 60);
}
function download(name, text) {
  if (ENV === 'artifact') { showCopyBox(text, '預覽版不能下載檔案。請把下面的備份碼複製起來，貼到記事本保存。'); return; }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('備份檔已下載');
  } catch (e) { showCopyBox(text, '無法下載檔案，請改用複製備份碼。'); }
}

/* ================= 分頁 ================= */
let view = 'home', cardNo = 1, searchQ = '', listTab = 'wrong', listSort = 'recent';

function vHome() {
  const t = today(), rec = S.days[dkey()] || { q: 0, c: 0, f: 0 };
  const due = W.filter(w => isDue(w, t));
  const wrongN = W.filter(isWrong).length;
  const fresh0 = W.filter(w => lvl(w) === 0);
  const pct = Math.min(100, Math.round(rec.q / S.set.goal * 100));
  const exam = dnum(S.set.exam), left = exam == null ? null : exam - t;
  const L = levelCounts(W), stk = streak();
  const ss = S.sess;
  const bk = bakDue(), canFile = ENV !== 'artifact';
  const bakCard = bk ? `<section class="bak" aria-label="備份提醒"><div><b>備份一下紀錄</b><p>${bk.ago ? `距離上次備份已經 ${bk.ago} 天。` : `已經累積 ${bk.days} 天的練習紀錄，還沒有備份過。`}紀錄只存在這個瀏覽器，清除瀏覽資料或換手機就會不見。</p></div><div class="bak-btns"><button class="btn small ghost" type="button" data-act="bakLater">之後再說</button><button class="btn small primary" type="button" data-act="${canFile ? 'exportFile' : 'exportCode'}">${canFile ? '下載備份檔' : '複製備份碼'}</button></div></section>` : '';
  const resume = ss && ss.i < ss.qs.length ? `<div class="resume"><p>上次的「${esc(ss.title)}」做到第 ${ss.i + 1} / ${ss.qs.length} 題</p><div class="btn-row" style="flex:none"><button class="btn small ghost" type="button" data-act="dropResume">不用了</button><button class="btn small primary" type="button" data-act="resume">繼續</button></div></div>` : '';
  const exRun = exRunning();
  const exBan = exRun ? `<div class="resume"><p>${exRun.g.run}${exRun.name}作答中・剩 ${Math.ceil(exLeft(S.ex[exRun.no]) / 60)} 分鐘</p><div class="btn-row" style="flex:none"><button class="btn small primary" type="button" data-act="exOpen" data-no="${exRun.no}">繼續作答</button></div></div>` : '';
  return `
  <header class="top">
    <div><p class="eyebrow">學測英文復興計劃</p><h1>今天練什麼？</h1></div>
    ${left != null && left >= 0 ? `<div class="countdown" aria-label="距離學測還有 ${left} 天"><span>距學測</span><b>${left}</b><span>天・${md(exam)}（${wk(exam)}）</span></div>` : ''}
  </header>
  ${exBan}${resume}
  <section class="card goal">
    <div class="ring" style="--p:${pct}" role="img" aria-label="今天已答 ${rec.q} 題，目標 ${S.set.goal} 題"><div><b>${rec.q}</b><small>/ ${S.set.goal} 題</small></div></div>
    <div class="goal-txt">
      <h2>${rec.q >= S.set.goal ? '今天的目標達成了' : `今天還差 ${S.set.goal - rec.q} 題`}</h2>
      <p>答對 ${rec.c} 題${rec.f ? `・看了 ${rec.f} 張字卡` : ''}</p>
      ${stk ? `<span class="streak">連續 ${stk} 天</span>` : ''}
    </div>
  </section>
  <section class="hero-actions">
    <button class="big ${due.length ? 'primary' : ''}" type="button" data-act="review"><b>今日複習</b><span>${due.length ? `${due.length} 個字到期，這輪複習 ${Math.min(due.length, S.set.reviewN)} 個` : '目前沒有到期的字'}</span></button>
    <button class="big ${due.length ? '' : 'primary'}" type="button" data-act="learn"><b>學新字</b><span>${fresh0.length ? `從第 ${fresh0[0].g} 組接著學 ${Math.min(S.set.newN, fresh0.length)} 個` : '1800 字都學過了'}</span></button>
  </section>
  ${bakCard}
  ${EX_SETS.map(g => `<button class="ex-home" type="button" data-act="go" data-to="${g.route}"><span class="ex-ico">${ICON.exam}</span><span class="ex-home-t"><b>${g.title}</b><span>${g.line(g.list.length)}</span>${exDoneN(g.list) ? `<span>已交卷 ${exDoneN(g.list)} / ${g.list.length} 回</span>` : ''}</span>${ICON.right}</button>`).join('')}
  <section class="card">
    <div class="sec-h"><h2>${MAIN_N}種練習模式</h2><span class="muted num">${esc(rangeLabel(S.setup).split('：')[0])}・每次 ${S.setup.count} 題</span></div>
    <div class="modes3 home">${MAIN_MODES.map((id, k) => `<button class="mode main" type="button" data-act="quickMode" data-m="${id}"><span class="mnum">${k + 1}</span><b>${TYPES[id].name}</b><span>${TYPES[id].desc}</span></button>`).join('')}${SETS.map(x => `<button class="mode main" type="button" data-act="${x.next}"><span class="mnum">${MODE_NO[x.id]}</span><b>${x.m.name}</b><span>${x.m.desc}</span></button>`).join('')}</div>
  </section>
  <section class="quick">
    <button type="button" data-act="goWrong"><b class="num">${wrongN}</b>錯題本</button>
    <button type="button" data-act="mockNow"><b class="num">10 題</b>詞彙<wbr>限時測驗</button>
    <button type="button" data-act="goFav"><b class="num">${Object.keys(S.fav).length}</b>收藏</button>
  </section>
  <section class="card">
    <div class="sec-h"><h2>1800 字掌握度</h2><span class="muted num">熟悉以上 ${L[2] + L[3]} 字</span></div>
    ${mbar(L)}${legend(L)}
  </section>
  ${!storeOK ? '<p class="empty">這個瀏覽器目前無法儲存進度，關掉網頁後紀錄會消失。</p>' : ''}`;
}

// 題組型模式的進度：d 的每一筆是 [對答案那天, 答對數]
const dSum = d => Object.values(d).reduce((n, v) => n + (v[1] || 0), 0);
function setNote(id) {
  const n = k => Object.keys(S[k].d).length;
  return id === 'cloze' ? `已做 ${n('cz')} / ${CZ_N} 篇・點了看全部 ${CZ.length} 回`
    : id === 'read' ? `已做 ${n('rd')} / ${RD_N} 篇・點了看全部 ${RD.length} 回`
    : id === 'bank' ? `已做 ${n('bk')} / ${BK.length} 回・點了看全部題目`
    : id === 'struct' ? `已做 ${n('ps')} / ${PS.length} 回・點了看全部題目`
    : id === 'mixed' ? `已做 ${n('mx')} / ${MX.length} 回・點了看全部題目`
    : id === 'sprint' ? `中選英 ${spDoneN('c2e')}・英選中 ${spDoneN('e2c')}・字卡 ${spDoneN('card')} / ${SP.length} 組`
    : `已練 ${trDoneN()} / ${TR.length} 組・點了看全部題目`;
}
function vPractice() {
  const st = S.setup, range = rangeWords(st), inR = new Set(range.map(w => w.i));
  const cnt = m => m === 'past' ? PAST.filter(p => inR.has(p.wi)).length : range.filter(w => modeHas(m, w)).length;
  const chip = (k, v, on, label) => `<button class="chip" type="button" data-act="opt" data-k="${k}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  const isMock = st.mode === 'mock';
  const avail = cnt(st.mode);
  const n = isMock ? Math.min(st.mockN, avail) : st.mode === 'past' ? Math.min(st.count, avail) : Math.min(st.count, avail);
  return `
  <header class="top"><div><p class="eyebrow">自訂練習</p><h1>選題型和範圍</h1></div></header>
  ${EX_SETS.map(exEntryHTML).join('')}
  <section class="opt-group"><span class="opt-label">${MAIN_N}種主要模式</span>
    <div class="modes3">${MODES.filter(m => MAIN_MODES.includes(m.id)).map((m, k) => modeBtn(m, cnt(m.id), st.mode, k + 1)).join('')}${SETS.map(x => `<button class="mode main" type="button" data-act="go" data-to="${x.id}"><span class="mnum">${MODE_NO[x.id]}</span><b>${x.m.name}</b><span>${x.m.desc}</span><em>${setNote(x.id)}</em></button>`).join('')}</div>
  </section>
  <section class="opt-group"><span class="opt-label">更多練習</span>
    <div class="modes">${MODES.filter(m => !MAIN_MODES.includes(m.id)).map(m => modeBtn(m, cnt(m.id), st.mode)).join('')}</div>
  </section>
  <section class="card opt-group">
    <div class="range-sum"><div style="min-width:0"><span class="opt-label">範圍</span><p>${esc(rangeLabel(st))}</p></div><button class="btn small" type="button" data-act="pickCards">選組別</button></div>
    <div class="opt-group"><span class="opt-label">級別（大考中心詞彙表）</span><div class="chips">${[3, 4, 5].map(l => chip('lv', l, st.levels.includes(l), `第 ${l} 級`)).join('')}</div></div>
    <div class="opt-group"><span class="opt-label">篩選</span><div class="chips">${FILTERS.map(([k, nm]) => chip('filter', k, st.filter === k, nm)).join('')}</div></div>
    ${isMock ? `
    <div class="opt-group"><span class="opt-label">題數</span><div class="chips">${[10, 20, 30].map(v => chip('mockN', v, st.mockN === v, `${v} 題`)).join('')}</div></div>
    <div class="opt-group"><span class="opt-label">題目來源</span><div class="chips">${[['mix', '原創＋歷屆'], ['orig', '只出原創題'], ['past', '只出歷屆題']].map(([k, nm]) => chip('mockSrc', k, st.mockSrc === k, nm)).join('')}</div></div>
    <div class="opt-group"><span class="opt-label">時間</span><div class="chips">${chip('mockTimed', 1, st.mockTimed, '每題 1 分鐘')}${chip('mockTimed', 0, !st.mockTimed, '不限時')}</div></div>` : `
    <div class="opt-group"><span class="opt-label">${st.mode === 'cards' ? '張數' : '題數'}</span><div class="chips">${[10, 20, 30, 50, 100].map(v => chip('count', v, st.count === v, String(v))).join('')}</div></div>
    <div class="opt-group"><span class="opt-label">出題順序</span><div class="chips">${[['random', '隨機'], ['seq', '依組別順序'], ['weak', '弱點優先']].map(([k, nm]) => chip('order', k, st.order === k, nm)).join('')}</div></div>`}
    <p class="muted" style="font-size:.85rem">符合範圍的字：${range.length} 個${st.mode !== 'mix' && st.mode !== 'cards' ? `，${modeName(st.mode)}可出 ${avail} ${st.mode === 'past' || isMock ? '題' : '字'}` : ''}</p>
  </section>
  <div class="start-bar"><button class="btn primary" type="button" data-act="startSetup" ${n ? '' : 'disabled'}>${n ? `開始${modeName(st.mode)}・${n} ${st.mode === 'cards' ? '張' : '題'}` : '這個範圍沒有題目'}</button></div>`;
}

function modeBtn(m, c, cur, num) {
  // 聽音辨義要用到發音：發音關著（預設）時點一下就幫忙開啟；瀏覽器沒有語音功能才鎖住
  const off = m.id === 'listen' && !canListen(), dis = off && !TTS.ok;
  const unit = m.id === 'past' || m.id === 'mock' ? '題' : '字';
  return `<button class="mode ${num ? 'main' : ''}" type="button" data-act="setMode" data-m="${m.id}" aria-pressed="${cur === m.id && !off}" ${dis ? 'disabled' : ''}>${num ? `<span class="mnum">${num}</span>` : ''}<b>${m.name}</b><span>${dis ? '這個瀏覽器沒有語音功能，無法使用' : m.desc}</span><em>${off ? (dis ? '' : '要先開啟發音，點一下就開啟') : `${c} ${unit}可出`}</em></button>`;
}

function cardPickHTML() {
  const sel = new Set(S.setup.cards);
  return `<h2 id="sheetTitle">選擇組別</h2>
  <div class="btn-row"><button class="btn small" type="button" data-act="cardsAll" data-v="1">全選</button><button class="btn small" type="button" data-act="cardsAll" data-v="0">全不選</button><button class="btn small primary" type="button" data-act="closeSheet">完成（${sel.size} 組）</button></div>
  <div class="pickcards">${SECS.map(sec => `<div class="sec"><div class="sec-h"><h2>${sec.key} ${esc(sec.name)}</h2><button class="btn small ghost" type="button" data-act="secToggle" data-s="${sec.key}">${sec.cards.every(n => sel.has(n)) ? '取消這類' : '整類選取'}</button></div>
    <div class="cgrid">${sec.cards.map(no => `<button class="cpick" type="button" data-act="cardToggle" data-no="${no}" aria-pressed="${sel.has(no)}"><b>${pad2(no)}</b>${esc(CARDS[no - 1].topic)}</button>`).join('')}</div></div>`).join('')}</div>`;
}

function sectionsHTML() {
  return SECS.map(sec => `<section class="sec-block"><h2>${sec.key} ${esc(sec.name)}<span>第 ${sec.cards[0]}–${sec.cards[sec.cards.length - 1]} 組</span></h2>
    <div class="clist">${sec.cards.map(no => { const c = CARDS[no - 1], L = levelCounts(c.words); return `<a class="crow" href="#card-${no}"><span class="no">${pad2(no)}</span><span class="t"><b>${esc(c.topic)}</b><small>${esc(c.en)}</small>${minibar(L)}</span><span class="pc">${L[2] + L[3]}/${c.words.length}<br>熟悉</span></a>`; }).join('')}</div></section>`).join('');
}
function searchWords(q) {
  q = norm(q); if (!q) return [];
  const zh = /[㐀-鿿]/.test(q), res = [];
  for (const w of W) {
    let sc = -1;
    if (zh) { if (w.zh.includes(q)) sc = w.zh.startsWith(q) ? 1 : 2; else if (w.cat.includes(q) || w.card.topic.includes(q)) sc = 4; }
    else {
      const head = w.w.toLowerCase();
      if (w.forms.includes(q)) sc = 0;
      else if (w.forms.some(f => f.startsWith(q))) sc = 1;
      else if (q.length >= 4 && w.forms.some(f => f.length >= 3 && q.startsWith(f) && q.length - f.length <= 3)) sc = 1.5;
      else if (head.includes(q)) sc = 2;
      else if (w.k.some(k => k.toLowerCase().replace(/[{}]/g, '').includes(q))) sc = 3;
    }
    if (sc >= 0) res.push([sc, w]);
  }
  return res.sort((a, b) => a[0] - b[0] || a[1].i - b[1].i).slice(0, 80).map(x => x[1]);
}
function resultsHTML() {
  const list = searchWords(searchQ);
  if (!list.length) return `<p class="empty">找不到「${esc(searchQ)}」。可以輸入英文、中文意思或搭配詞。</p>`;
  return `<p class="muted" style="font-size:.85rem">${list.length >= 80 ? '前 80' : list.length} 個結果</p><div class="wlist">${list.map(w => wordRow(w, `第 ${w.g} 組`)).join('')}</div>`;
}
function vWords() {
  return `<header class="top"><div><p class="eyebrow">單字庫</p><h1>60 組・1800 字</h1></div></header>
  <div class="search">${ICON.search}<input id="q" type="search" placeholder="搜尋英文、中文或搭配詞" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(searchQ)}" aria-label="搜尋單字"></div>
  <div id="results" class="view">${searchQ.trim() ? resultsHTML() : sectionsHTML()}</div>`;
}
function vCard(no) {
  const c = CARDS[no - 1], L = levelCounts(c.words);
  let last = '';
  const rows = c.words.map(w => { const h = w.cat !== last ? `<div class="cat-h">${esc(w.cat)}</div>` : ''; last = w.cat; return h + wordRow(w); }).join('');
  return `<div><a class="back" href="#words">${ICON.left}單字庫</a>
  <header class="top"><div><p class="eyebrow">${esc(c.sec)} ${esc(c.secName)}・第 ${no} 組</p><h1>${esc(c.topic)}</h1><p class="muted en">${esc(c.en)}</p></div></header></div>
  <section class="card">${mbar(L)}${legend(L)}</section>
  <div class="btn-row"><button class="btn primary" type="button" data-act="cardQuiz" data-no="${no}">練習這組 30 字</button><button class="btn" type="button" data-act="cardFlash" data-no="${no}">看字卡</button></div>
  <div class="wlist">${rows}</div>
  <div class="btn-row">${no > 1 ? `<a class="btn" href="#card-${no - 1}">${ICON.left}第 ${no - 1} 組</a>` : ''}${no < CARDS.length ? `<a class="btn" href="#card-${no + 1}">第 ${no + 1} 組${ICON.right}</a>` : ''}</div>`;
}

function listWords(tab) {
  if (tab === 'fav') return W.filter(isFav);
  if (tab === 'grad') return W.filter(w => { const s = S.w[w.w]; return s && !s.wb && s.x > 0; });
  return W.filter(isWrong);
}
function vWrong() {
  const tabs = [['wrong', '錯題'], ['fav', '收藏'], ['grad', '已畢業'], ['sets', '題組']];
  const tabN = k => k === 'sets' ? wkWrong().length : listWords(k).length;
  const head = `<header class="top"><div><p class="eyebrow">我的清單</p><h1>錯題本與收藏</h1></div></header>
  <div class="chips" role="tablist">${tabs.map(([k, n]) => `<button class="chip" type="button" role="tab" data-act="listTab" data-v="${k}" aria-pressed="${listTab === k}" aria-selected="${listTab === k}">${n} ${tabN(k)}</button>`).join('')}</div>`;
  if (listTab === 'sets') return head + wkListHTML();   // 題組的答錯題目另外列（前三個分頁是單字）
  let list = listWords(listTab);
  if (listTab !== 'fav') list = list.slice().sort((a, b) => { const x = S.w[a.w], y = S.w[b.w]; return listSort === 'often' ? (y.x - x.x) || (y.lw - x.lw) : (y.lw - x.lw) || (y.x - x.x); });
  const meta = w => { const s = S.w[w.w]; return listTab === 'fav' ? `第 ${w.g} 組` : `錯 ${s.x} 次・${md(s.lw)}`; };
  const emptyMsg = {
    wrong: `還沒有錯題。練習時答錯的字會自動收進來；之後在 ${S.set.grad || '數'} 個不同的日子答對，就會自動移出。`,
    fav: '還沒有收藏。看到想加強的字，點星號就會收進這裡。',
    grad: '答錯後又練會的字會移到這裡。',
  }[listTab];
  return `${head}
  ${list.length ? `
  <div class="btn-row"><button class="btn primary" type="button" data-act="listQuiz">練習這 ${list.length} 個字</button><button class="btn" type="button" data-act="listCards">看字卡</button><button class="btn" type="button" data-act="copyList">複製清單</button></div>
  ${listTab !== 'fav' ? `<div class="chips">${[['recent', '最近答錯'], ['often', '最常答錯']].map(([k, n]) => `<button class="chip" type="button" data-act="listSort" data-v="${k}" aria-pressed="${listSort === k}">${n}</button>`).join('')}</div>` : ''}
  <div class="wlist">${list.map(w => wordRow(w, meta(w))).join('')}</div>` : `<p class="empty">${emptyMsg}</p>`}`;
}

function vMe() {
  const t = today();
  let tq = 0, tc = 0, days = 0;
  for (const k in S.days) { const r = S.days[k]; tq += r.q || 0; tc += r.c || 0; if (r.q || r.f || r.t) days++; }
  const L = levelCounts(W);
  const bars = []; let mx = 1;
  for (let k = 13; k >= 0; k--) { const r = S.days[dkey(t - k)] || {}; bars.push({ n: t - k, q: r.q || 0 }); mx = Math.max(mx, r.q || 0); }
  const maxI = bars.reduce((b, x, i) => x.q > bars[b].q ? i : b, 0);
  const chart = `<div class="bars" role="img" aria-label="近 14 天每日答題數">${bars.map((b, i) => { const h = Math.round(b.q / mx * 100); return `<div class="b ${b.q ? '' : 'zero'} ${(i === 13 || (i === maxI && b.q)) && b.q ? 'lab' : ''}" style="--h:${h}%" tabindex="0" title="${md(b.n)}：${b.q} 題"><em>${b.q}</em><i style="height:${h}%"></i></div>`; }).join('')}</div>
    <div class="bars-x">${bars.map((b, i) => `<span>${i % 2 === 1 ? md(b.n) : ''}</span>`).join('')}</div>`;
  const heat = SECS.map(sec => `<div class="heat-row"><span>${sec.key} ${esc(sec.name)}</span><div class="heat-cells">${sec.cards.map(no => { const c = CARDS[no - 1], f = c.words.filter(w => lvl(w) >= 2).length / c.words.length; const h = f === 0 ? 0 : f < .25 ? 1 : f < .5 ? 2 : f < .75 ? 3 : 4; return `<a class="H${h} ${h >= 3 ? 'hi' : ''}" href="#card-${no}" title="第 ${no} 組 ${esc(c.topic)}：熟悉以上 ${Math.round(f * 100)}%">${no}</a>`; }).join('')}</div></div>`).join('');
  const trN = trDoneN();
  const setRec = (name, d, total, unit, per, pu) => { const n = Object.keys(d).length; return n ? `<div><span>${name}</span><b>已做 ${n} / ${total} ${unit}<span class="muted">（答對 ${dSum(d)} / ${n * per} ${pu}）</span></b></div>` : ''; };
  const modes = Object.keys(TYPES).filter(k => S.modes[k] && S.modes[k].q).map(k => `<div><span>${TYPES[k].name}</span><b>${Math.round(S.modes[k].c / S.modes[k].q * 100)}%<span class="muted">（${S.modes[k].c}/${S.modes[k].q}）</span></b></div>`).join('')
    + setRec(CZ_MODE.name, S.cz.d, CZ_N, '篇', 5, '題') + setRec(BK_MODE.name, S.bk.d, BK.length, '回', 10, '格') + setRec(PS_MODE.name, S.ps.d, PS.length, '回', 4, '格')
    + setRec(RD_MODE.name, S.rd.d, RD_N, '篇', 4, '題') + setRec(MX_MODE.name, S.mx.d, MX.length, '回', 4, '題')
    + (trN ? `<div><span>${TR_MODE.name}</span><b>已練 ${trN} / ${TR.length} 組</b></div>` : '')
    + (exDoneN() ? `<div><span>模擬考</span><b>已交卷 ${exDoneN()} / ${EXM.length} 回</b></div>` : '');
  const often = W.filter(w => S.w[w.w] && S.w[w.w].x > 0).sort((a, b) => S.w[b.w].x - S.w[a.w].x).slice(0, 8);
  const sel = (k, opts) => `<select data-set="${k}" id="set-${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(S.set[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const sw = (k, label) => `<label class="switch"><input type="checkbox" data-set="${k}" id="set-${k}" ${S.set[k] ? 'checked' : ''} aria-label="${label}"><span></span></label>`;
  const row = (b, s, ctl) => `<div class="set-row"><div><b>${b}</b>${s ? `<small>${s}</small>` : ''}</div>${ctl}</div>`;
  return `<header class="top"><div><p class="eyebrow">學習紀錄</p><h1>我的進度</h1></div></header>
  <section class="tiles">
    <div class="tile"><b>${streak()}</b><span>連續學習天數</span></div>
    <div class="tile"><b>${tq}</b><span>累計答題</span></div>
    <div class="tile"><b>${tq ? Math.round(tc / tq * 100) + '%' : '—'}</b><span>整體正確率</span></div>
    <div class="tile"><b>${L[2] + L[3]}</b><span>熟悉以上的字</span></div>
  </section>
  <section class="card"><div class="sec-h"><h2>近 14 天答題數</h2><span class="muted">學習 ${days} 天</span></div>${chart}</section>
  <section class="card"><div class="sec-h"><h2>60 組熟悉度</h2><span class="muted">顏色越深，熟悉的字越多</span></div><div class="heat">${heat}</div>
    <div class="legend"><span><i class="H0"></i>0%</span><span><i class="H1"></i>未滿 25%</span><span><i class="H2"></i>25–49%</span><span><i class="H3"></i>50–74%</span><span><i class="H4"></i>75% 以上</span></div></section>
  <section class="card"><div class="sec-h"><h2>1800 字掌握度</h2></div>${mbar(L)}${legend(L)}
    <p class="muted" style="font-size:.8rem;margin-top:10px">答對一次升一級，同一天只升一次；間隔 1、2、4、7、15、30 天再考。答錯回到「學習中」，並收進錯題本。</p></section>
  ${modes ? `<section class="card"><div class="sec-h"><h2>各題型紀錄</h2></div><div class="kv">${modes}</div></section>` : ''}
  ${wkCard()}
  ${often.length ? `<section class="card"><div class="sec-h"><h2>最常答錯</h2></div><div class="wlist">${often.map(w => wordRow(w, `錯 ${S.w[w.w].x} 次`)).join('')}</div></section>` : ''}
  <section class="card"><div class="sec-h"><h2>設定</h2></div><div class="set-list">
    ${row('每日目標', '首頁圓環的題數', sel('goal', [10, 20, 30, 50, 80, 100].map(v => [v, `${v} 題`])))}
    ${row('每次學新字', '「學新字」一次幾個', sel('newN', [5, 10, 15, 20, 30].map(v => [v, `${v} 個`])))}
    ${row('每輪複習上限', '「今日複習」一次最多幾個字', sel('reviewN', [20, 30, 50, 100].map(v => [v, `${v} 個`])))}
    ${row('錯題本自動移出', '答錯後，在幾個不同的日子答對就移出', sel('grad', [[1, '答對 1 天'], [2, '答對 2 天'], [3, '答對 3 天'], [0, '不自動移出']]))}
    ${TTS.ok ? row('發音', '單字旁顯示喇叭按鈕，點了才念（用裝置內建的英文語音）', sw('sound', '發音')) + row('答題後自動念出單字', '', sw('autoSay', '答題後自動念出單字')) + row('綜合練習加入聽音題', '今日複習、綜合練習會混入「聽發音選意思」的題目', sw('mixListen', '綜合練習加入聽音題')) + row('口音', '', sel('accent', [['en-US', '美式'], ['en-GB', '英式']])) + row('語速', '', sel('rate', [[0.7, '慢'], [0.9, '稍慢'], [1, '正常']])) : row('發音', '這個瀏覽器不支援語音，聽音題型無法使用', '')}
    ${row('答對自動下一題', '答對後 1 秒自動換題', sw('autoNext', '答對自動下一題'))}
    ${row('綜合練習加入拼寫題', '混入拼字和搭配詞填空', sw('mixTyping', '綜合練習加入拼寫題'))}
    ${row('字卡先看中文', '正面顯示中文，翻面看英文', sw('zhFirst', '字卡先看中文'))}
    ${ENV !== 'artifact' ? row('外觀', '', sel('theme', [['light', '淺色'], ['dark', '深色'], ['auto', '跟隨系統']])) : ''}
    ${row('字體大小', '', sel('fs', [['m', '標準'], ['l', '大'], ['xl', '特大']]))}
    ${row('學測日期', '首頁倒數用', `<input type="date" data-set="exam" id="set-exam" value="${esc(S.set.exam)}">`)}
  </div></section>
  <section class="card"><div class="sec-h"><h2>備份與換裝置</h2></div>
    <p class="muted" style="font-size:.85rem;margin-bottom:12px">紀錄只存在這個瀏覽器。換手機、換瀏覽器或清除瀏覽資料前，先備份；到新裝置打開網站後匯入。</p>
    <p class="bak-last">上次備份：${S.bak.d ? `${md(S.bak.d)}（${t - S.bak.d > 0 ? `${t - S.bak.d} 天前` : '今天'}）` : '還沒有備份過'}</p>
    <div class="btn-row">${ENV !== 'artifact' ? '<button class="btn" type="button" data-act="exportFile">下載備份檔</button>' : ''}<button class="btn" type="button" data-act="exportCode">複製備份碼</button></div>
    <div class="btn-row" style="margin-top:10px"><label class="btn" for="importFile">匯入備份檔<input type="file" id="importFile" accept=".json,.txt,application/json,text/plain" class="sr"></label><button class="btn" type="button" data-act="importCode">貼上備份碼</button></div>
    <div class="btn-row" style="margin-top:10px"><button class="btn danger" type="button" data-act="reset">清除所有紀錄</button></div>
  </section>
  <section class="card about"><div class="sec-h"><h2 style="color:var(--ink)">關於</h2><span class="num">版本 ${esc(window.APP_VER || '')}</span></div>
    <p>單字：大學入學考試中心《高中英文參考詞彙表》第 3–5 級，依 83–115 年學測與 91–110 年指考的出現情形挑出 1800 字，分 60 組。</p>
    <p>歷屆詞彙題與考題例句：大學入學考試中心 92–115 學年度學測、93–110 學年度指考英文考科，著作權屬大考中心，僅供非營利學習使用。原創題為本站自編。</p>
    ${CZ.length ? `<p>綜合測驗：本站自編 ${CZ.length} 回、${CZ_N} 篇短文，題目、詳解與中譯皆由本站撰寫。</p>` : ''}
    ${BK.length || PS.length ? `<p>文意選填 ${BK.length} 回（每回 10 格）、篇章結構 ${PS.length} 回（每回 4 格）：本站自編，文章、解析與中譯皆由本站撰寫。</p>` : ''}
    ${RD.length ? `<p>閱讀測驗：本站自編 ${RD.length} 回、${RD_N} 篇文章，題目、詳解與中譯皆由本站撰寫。</p>` : ''}
    ${MX.length ? `<p>混合題：本站自編 ${MX.length} 回，題組形式參考 111–115 學年度學測，文章、題目、解析與中譯皆由本站撰寫。</p>` : ''}
    ${TR.length ? '<p>中譯英：本站自編 50 組、100 句，參考解答由本站撰寫；評分方式依大考中心公布的學測英文非選擇題評分原則整理。</p>' : ''}
    ${EXM.length ? `<p>模擬考：本站自編 ${EXM.length} 回整份試卷，題型、題數與配分依 115 學年度學測英文考科，題目、詳解、中譯與範文皆由本站撰寫；混合題、中譯英、作文的計分依大考中心公布的評分原則。${EX_SET_BY.exnews ? '其中「衝刺模擬考」的閱讀測驗取材自 2025–2026 年的新聞事件，文章由本站依公開報導撰寫。' : ''}</p>` : ''}
    ${SP.length ? `<p>${SP_MODE.name}：本站整理 ${SP.length} 組 ${SP_N} 字，詞義、搭配與常見陷阱皆由本站撰寫；級別依大考中心高中英文參考詞彙表，「考過」依歷屆試題比對（8 年以前出過題的字）。</p>` : ''}
    <p>作答紀錄只存在你的裝置，不會上傳。只有按下「AI 批改」時，題目和你寫的答案才會送到你選的 ChatGPT 或 Gemini；AI 給的分數是估計，只供參考。</p>
  </section>`;
}

/* ================= 中譯英 ================= */
const trDoneN = () => TR.filter(t => S.tr.d[t.id]).length;
function trNextId() {
  // 先找還沒練過的；全部練過就回到最久沒練的那組
  const un = TR.find(t => !S.tr.d[t.id]);
  if (un) return un.id;
  return TR.slice().sort((a, b) => S.tr.d[a.id] - S.tr.d[b.id] || a.id - b.id)[0].id;
}
function vTrans() {
  const done = trDoneN(), nx = trNextId();
  const ths = Object.keys(TR_TH).filter(k => TR.some(t => t.th === k));
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO.trans} 種模式・${TR.length} 組 ${TR.length * 2} 句</p><h1>${TR_MODE.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${TR.length} 組已練</span></div></header></div>
  <section class="card tr-intro">
    <p>照學測的形式，每組 2 句、前後主題相連。先自己寫，再看參考解答；可以打在格子裡，也可以寫在紙上。</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="trOpen" data-id="${nx}">${done ? `${done === TR.length ? '複習' : '繼續'}：第 ${nx} 組` : '從第 1 組開始'}</button></div>
  </section>
  <section class="card"><div class="sec-h"><h2>學測中譯英怎麼評分</h2></div>
    <ul class="tr-rules"><li>共 2 題，每題 4 分，合計 8 分。</li><li>每個錯誤扣 0.5 分，扣完為止；相同的拼字或文法錯誤只扣一次。</li><li>句首沒有大寫、標點符號不妥，各扣 0.5 分，只扣一次。</li><li>用錯字、拼錯字、時態錯誤、漏譯都會被扣分。</li></ul>
    <p class="src" style="margin-top:8px">依據：大考中心 115 學年度學測英文考科非選擇題評分原則</p></section>
  ${ths.map(k => { const list = TR.filter(t => t.th === k); return `<section class="sec-block"><h2>${k} ${esc(TR_TH[k])}<span>第 ${list[0].id}–${list[list.length - 1].id} 組</span></h2>
    <div class="clist">${list.map(t => `<button class="crow" type="button" data-act="trOpen" data-id="${t.id}"><span class="no">${pad2(t.id)}</span><span class="t"><b>${esc(t.title)}</b><small>${esc(t.s[0].zh)}</small></span><span class="pc">${S.tr.d[t.id] ? '<span class="tr-done">已練</span>' : ''}</span></button>`).join('')}</div></section>`; }).join('')}`;
}

let TRS = null, trSaveT = 0;
function openTrans(id) {
  if (!TR.length) return;
  TRS = { id: TR_BY.has(+id) ? +id : TR[0].id, shown: false };
  openOverlay('trans'); renderTr();
}
function renderTr() {
  const t = TR_BY.get(TRS.id);
  $('#qmode').textContent = TR_MODE.name;
  $('#qprog').textContent = `第 ${t.id} 組 / ${TR.length}`;
  $('#qscore').innerHTML = '';
  $('#qfill').style.width = `${trDoneN() / TR.length * 100}%`;
  let h = `<p class="kicker">第 ${t.id} 組・${esc(TR_TH[t.th] || '')}・${esc(t.title)}</p>
    <p class="tr-ins">請將以下中文句子譯成正確、通順、達意的英文。每題 4 分，共 8 分。</p>
    ${t.s.map((s, k) => `<div class="trq"><p class="trzh"><span class="trn">${k + 1}.</span>${esc(s.zh)}</p>
      <textarea class="trin" id="trin${k + 1}" data-tr="${t.id}-${k + 1}" rows="3" placeholder="在這裡寫英文（也可以寫在紙上）" autocapitalize="sentences" autocorrect="off" spellcheck="false" aria-label="第 ${k + 1} 題的英文翻譯">${esc(S.tr.a[`${t.id}-${k + 1}`] || '')}</textarea></div>`).join('')}`;
  if (!TRS.shown) h += `<div class="btn-row"><button class="btn primary" type="button" data-act="trShow">參考解答</button></div>`;
  else h += t.s.map((s, k) => trAnsHTML(t, s, k)).join('') + '<p class="tr-tip">對照參考答案自己檢查：每個錯誤扣 0.5 分，相同的錯誤只扣一次；句首大寫和句尾標點也要檢查。和參考答案寫法不同，只要文法正確、意思完整也可以得分。</p>'
    + aiBox('tr', true, '中譯英');
  h += `<div class="fnav"><button class="btn small" type="button" data-act="trGo" data-id="${t.id - 1}" ${t.id > 1 ? '' : 'disabled'}>${ICON.left}上一組</button><button class="btn small ghost" type="button" data-act="trList">全部題目</button><button class="btn small ${TRS.shown ? 'primary' : ''}" type="button" data-act="trGo" data-id="${t.id + 1}" ${t.id < TR.length ? '' : 'disabled'}>下一組${ICON.right}</button></div>`;
  $('#qbody').innerHTML = h;
  $('#quiz').scrollTop = 0;
}
function trAnsHTML(t, s, k) {
  const mine = S.tr.a[`${t.id}-${k + 1}`] || '';
  const ws = s.wis.map(i => W[i]).filter(Boolean);
  return `<section class="fb tr-ans">
    <div class="fb-h"><b>第 ${k + 1} 題</b></div>
    <p class="tr-q">${esc(s.zh)}</p>
    <div class="tr-mine" id="trmine${k + 1}" ${mine.trim() ? '' : 'hidden'}><span class="lab">你的答案</span><p class="en">${esc(mine)}</p></div>
    <div class="tr-ref"><div class="lab-row"><span class="lab">參考答案</span>${sayBtn(s.ref, 'say sm')}</div><p class="en">${esc(s.ref)}</p></div>
    <div><span class="lab">其他寫法</span>${s.alt.map(a => `<p class="en">${esc(a)}</p>`).join('')}</div>
    <div><span class="lab">句型重點</span><ul class="tr-list">${s.pat.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div><span class="lab">關鍵字詞</span><div class="colls tr-keys">${s.key.map(([z, e]) => `<span><i>${esc(z)}</i>${esc(e)}</span>`).join('')}</div></div>
    <div><span class="lab">易錯提醒</span><ul class="tr-list warn">${s.warn.flatMap(x => x.split('；')).map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    ${ws.length ? `<div><span class="lab">句中的 1800 單字（點了看字卡）</span><div class="tr-words">${ws.map(w => `<button type="button" class="tr-w" data-act="word" data-wi="${w.i}">${esc(w.w)}</button>`).join('')}</div></div>` : ''}
  </section>`;
}
function trFlush() { if (trSaveT) { clearTimeout(trSaveT); trSaveT = 0; save(); } }
function trInput(el) {
  const k = el.dataset.tr, v = el.value;
  if (v.trim()) S.tr.a[k] = v.slice(0, 2000); else delete S.tr.a[k];
  const m = $('#trmine' + k.split('-')[1]);
  if (m) { m.hidden = !v.trim(); const p = m.querySelector('p'); if (p) p.textContent = v; }
  clearTimeout(trSaveT); trSaveT = setTimeout(() => { trSaveT = 0; save(); }, 400);
}
function trShow() {
  if (OV !== 'trans' || !TRS || TRS.shown) return;
  trFlush();
  const t = today(), id = TRS.id;
  if (S.tr.d[id] !== t) { const r = dayRec(); r.t = (r.t || 0) + 1; }
  S.tr.d[id] = t; save();
  TRS.shown = true; renderTr();
  setTimeout(() => { const a = $('#qbody .tr-ans'); if (a) a.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 40);
}

/* ================= AI 批改 ================= */
// 指令來自 ~/Downloads/學測英文AI批改指令 的 01、02（build.py 轉成 DATA.AI.tr、DATA.AI.es 兩個模板）。
// 「用 ChatGPT 批改」：chatgpt.com/?q= 會開新對話並自動送出（2026-11 實測，網址 1.5 萬字元可以用）；太長就改用複製。
// 「複製指令，用 Gemini 批改」：Gemini 沒有這種網址，所以先複製，再開 Gemini 讓學生貼上。
// kind：tr = 中譯英模式目前這組；xt = 模擬考中譯英；xe = 模擬考作文（都是看目前開著的那一組或那一回）。
const AI = DATA.AI || null;
const AI_GPT = 'https://chatgpt.com/', AI_GEM = 'https://gemini.google.com/app', AI_MAX = 30000;
const htmlText = h => new DOMParser().parseFromString(`<body>${h}</body>`, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
const fillIn = (tpl, map) => Object.keys(map).reduce((t, k) => t.split(`{{${k}}}`).join(map[k]), tpl);   // 不用 replace，答案裡有 $ 也不會出錯
function aiTr(items) {
  const qa = items.map(x => `第 ${x.n} 句\n中文：${x.zh}\n參考答案：${x.ref}\n其他寫法：${x.alt || '（無）'}\n學生答案：${x.mine}`).join('\n\n');
  return fillIn(AI.tr, { '題目與學生答案': qa, '滿分': String(items.length * 4) });
}
function aiPrompt(kind) {
  if (!AI) return '';
  if (kind === 'tr') {
    const t = TRS && TR_BY.get(TRS.id); if (!t) return '';
    const items = t.s.map((s, k) => ({ n: k + 1, zh: s.zh, ref: s.ref, alt: s.alt.join('；'), mine: (S.tr.a[`${t.id}-${k + 1}`] || '').trim() })).filter(x => x.mine);
    return items.length ? aiTr(items) : '';
  }
  const e = EXS && EXM_BY.get(EXS.no), r = e && S.ex[e.no]; if (!r || !r.t1) return '';
  if (kind === 'xt') {
    const items = e.t.map((x, k) => ({ n: k + 1, zh: htmlText(x.zh), ref: htmlText(x.ref), alt: '參考答案裡斜線兩邊的寫法都可以；括號裡是可以省略的字或另一種寫法', mine: (r.tr[k] || '').trim() })).filter(x => x.mine);
    return items.length ? aiTr(items) : '';
  }
  if (kind === 'xe') {
    const es = (r.es || '').trim(); if (!es) return '';
    return fillIn(AI.es, { '題目': htmlText(e.es.prompt), '圖片內容': e.es.ft || '（見題目）', '字數': `${exWords(es)} 個單詞`, '作文': es });
  }
  return '';
}
// ready = 有打字的答案（模擬考交卷後不能再改，沒打字就只顯示說明）
function aiBox(kind, ready, what, none) {
  if (!AI) return '';
  return `<div class="ai-box"><div class="ai-h"><b>AI 批改・${what}</b><span>估計分數和修改建議</span></div>
    ${ready ? `<div class="ai-btns"><a class="btn primary small" href="${AI_GPT}" target="_blank" rel="noopener" data-ai="${kind}">用 ChatGPT 批改</a><button class="btn small" type="button" data-act="aiCopy" data-ai="${kind}">複製指令，用 Gemini 批改</button></div>
    <p class="ai-note">會把題目和你的答案送到 ChatGPT 或 Gemini。分數是 AI 依大考中心評分原則估計的，只供參考。</p>`
    : `<p class="ai-note">${none || '要先把答案打在格子裡，才能交給 AI 批改。'}</p>`}</div>`;
}
async function aiCopy(kind, lead) {
  const p = aiPrompt(kind);
  if (!p) { toast(kind === 'tr' ? '先在上面的格子寫英文，再交給 AI 批改' : '沒有打字的答案，無法交給 AI 批改'); return; }
  let ok = true;
  // 有些瀏覽器會一直等權限、不回應，等 1.5 秒沒好就改成讓學生自己複製
  try { await Promise.race([navigator.clipboard.writeText(p), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 1500))]); } catch (err) { ok = false; }
  openSheet(`<h2 id="sheetTitle">${ok ? '已複製批改指令' : '複製批改指令'}</h2>
    <p class="muted">${lead ? esc(lead) : ''}${ok ? '打開 Gemini，在輸入框貼上後送出，就會看到批改結果。' : '請長按下面的文字，全選後複製；再打開 Gemini，貼上後送出。'}</p>
    ${ok ? '' : `<textarea class="copybox" id="copyBox" readonly>${esc(p)}</textarea>`}
    <div class="btn-row"><a class="btn primary" href="${AI_GEM}" target="_blank" rel="noopener">開啟 Gemini</a></div>
    <p class="ai-note">也可以貼到 ChatGPT 或其他 AI。分數是估計，只供參考。</p>`);
  if (!ok) setTimeout(() => { const b = $('#copyBox'); if (b) { b.focus(); b.select(); } }, 60);
}
// 「用 ChatGPT 批改」是真的連結（在新分頁打開），按下的那一刻才把指令放進網址
function aiLink(e) {
  const a = e.target.closest && e.target.closest('a[data-ai]'); if (!a) return;
  const p = aiPrompt(a.dataset.ai);
  if (!p) { e.preventDefault(); toast(a.dataset.ai === 'tr' ? '先在上面的格子寫英文，再交給 AI 批改' : '沒有打字的答案，無法交給 AI 批改'); return; }
  const url = `${AI_GPT}?q=${encodeURIComponent(p)}`;
  if (url.length > AI_MAX) { e.preventDefault(); aiCopy(a.dataset.ai, '內容太長，ChatGPT 的網址放不下，改用複製。'); return; }
  a.href = url;
}
document.addEventListener('click', aiLink);
document.addEventListener('auxclick', aiLink);

/* ================= 綜合測驗 ================= */
// S.cz.a["回-篇"] = 五個空格的作答（0–3，沒選是 -1）；S.cz.d["回-篇"] = [對答案那天, 答對題數]
const czKey = (no, pi) => `${no}-${pi}`;
const czDoneN = () => Object.keys(S.cz.d).length;
const czSetDone = r => r.p.filter((_, k) => S.cz.d[czKey(r.no, k + 1)]).length;
const czSetScore = r => r.p.reduce((n, _, k) => n + ((S.cz.d[czKey(r.no, k + 1)] || [])[1] || 0), 0);
function czNext() {
  for (const r of CZ) for (let k = 1; k <= r.p.length; k++) if (!S.cz.d[czKey(r.no, k)]) return [r.no, k];
  return [CZ[0].no, 1];
}
function vCloze() {
  const done = czDoneN(), [nn, nk] = czNext();
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO.cloze} 種模式・${CZ.length} 回 ${CZ_N} 篇</p><h1>${CZ_MODE.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${CZ_N} 篇已做</span></div></header></div>
  <section class="card tr-intro">
    <p>照學測綜合測驗的形式，每回 2 篇短文、每篇 5 個空格，每題 1 分，一回共 10 分。選好之後對答案，每題都有詳解和選項中譯，文法題會說明句子結構和其他選項錯在哪裡。</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="czOpen" data-no="${nn}" data-pi="${nk}">${done ? `${done === CZ_N ? '複習' : '繼續'}：第 ${nn} 回第 ${nk} 篇` : '從第 1 回開始'}</button></div>
  </section>
  ${wkModeCard('cloze')}
  ${CZ.map(r => { const dn = czSetDone(r); return `<section class="sec-block"><h2>第 ${pad2(r.no)} 回<span>${dn ? `已做 ${dn} / ${r.p.length} 篇・答對 ${czSetScore(r)} / ${dn * 5} 題` : `${r.p.length} 篇 ${r.p.length * 5} 題`}</span></h2>
    <div class="clist">${r.p.map((p, k) => { const d = S.cz.d[czKey(r.no, k + 1)];
      return `<button class="crow" type="button" data-act="czOpen" data-no="${r.no}" data-pi="${k + 1}"><span class="no">${k + 1}</span><span class="t"><b>第 ${k + 1} 篇</b><small>第 ${k * 5 + 1}–${k * 5 + 5} 題・約 ${Math.round(p.wc / 10) * 10} 字</small></span><span class="pc">${d ? `<span class="tr-done">${d[1]} / 5</span>` : ''}</span></button>`; }).join('')}</div></section>`; }).join('')}`;
}

let CZS = null;
function openCloze(no, pi) {
  if (!CZ.length) return;
  const r = CZ_BY.get(+no) || CZ[0];
  CZS = { no: r.no, pi: Math.min(r.p.length, Math.max(1, +pi || 1)) };
  openOverlay('cloze'); renderCz(true);
}
function czCur() { const r = CZ_BY.get(CZS.no), p = r.p[CZS.pi - 1], key = czKey(r.no, CZS.pi); return { r, p, key, base: (CZS.pi - 1) * 5, done: S.cz.d[key], ans: S.cz.a[key] || [-1, -1, -1, -1, -1] }; }
// 文章中的空格：作答前顯示已選的字（點一下跳到那一題），對答案後顯示正確答案
function czBlank(p, i, base, done, ans) {
  const q = p.q[i], n = base + i + 1;
  if (done) return `<span class="cz-b ${ans[i] === q.a ? 'ok' : 'no'}" id="czb${i}"><b>${n}</b><span>${esc(q.o[q.a])}</span></span>`;
  return `<button type="button" class="cz-b${ans[i] >= 0 ? ' sel' : ''}" id="czb${i}" data-act="czJump" data-q="${i}" aria-label="第 ${n} 格${ans[i] >= 0 ? `，已選 ${q.o[ans[i]]}` : '，尚未作答'}"><b>${n}</b><span>${ans[i] >= 0 ? esc(q.o[ans[i]]) : '＿＿＿'}</span></button>`;
}
function renderCz(top) {
  const { r, p, base, done, ans } = czCur();
  const flat = []; CZ.forEach(x => x.p.forEach((_, k) => flat.push([x.no, k + 1])));
  const idx = flat.findIndex(x => x[0] === r.no && x[1] === CZS.pi) + 1;
  $('#qmode').textContent = CZ_MODE.name;
  $('#qprog').textContent = `第 ${r.no} 回・第 ${CZS.pi} 篇`;
  $('#qscore').innerHTML = done ? `<span class="${done[1] === 5 ? 'ok' : ''}">${done[1]} / 5</span>` : '';
  $('#qfill').style.width = `${czDoneN() / CZ_N * 100}%`;
  let h = `<p class="kicker">第 ${r.no} 回・第 ${CZS.pi} 篇（第 ${base + 1}–${base + 5} 題）</p>
    ${done ? '' : '<p class="tr-ins">依文意選出最適當的答案。選好的字會填進文章的空格裡；點空格可以跳到那一題。</p>'}
    <article class="rd-text cz-text">${p.text.map(x => `<p>${esc(x).replace(/\[(\d+)\]/g, (_, n) => czBlank(p, +n - base - 1, base, done, ans))}</p>`).join('')}</article>`;
  h += p.q.map((q, i) => { const wide = Math.max(...q.o.map(o => o.length)) > 14;
    return `<section class="czq" id="czq${i}">
      <div class="czq-h"><span class="trn">${base + i + 1}.</span>${done ? `<b class="${ans[i] === q.a ? 'ok' : 'no'}">${ans[i] === q.a ? '答對' : `答錯・正解 (${'ABCD'[q.a]})`}</b><span class="rd-tag">${esc(q.t)}</span>` : ''}</div>
      <div class="cz-opts${wide ? ' one' : ''}">${q.o.map((o, j) => `<button class="opt en${rdOptCls(done, q, ans[i], j)}" type="button" data-act="czPick" data-q="${i}" data-j="${j}" ${done ? 'disabled' : ''} aria-pressed="${ans[i] === j}"><span class="key">${'ABCD'[j]}</span><span class="t">${esc(o)}</span></button>`).join('')}</div>
      ${done ? `<div class="rd-exp"><p>${q.e}</p>${q.z ? `<p class="rd-z">${esc(q.z)}</p>` : ''}</div>` : ''}
    </section>`; }).join('');
  if (!done) h += `<div class="btn-row"><button class="btn primary" type="button" data-act="czSubmit">對答案</button></div>`;
  else h += `<section class="fb rd-res" id="czres"><div class="fb-h"><b>這篇答對 ${done[1]} / 5 題</b><button class="btn small" type="button" data-act="czRedo">重做這篇</button></div></section>
    <details class="rd-more"><summary>全文中譯</summary><div class="rd-zh">${p.zh.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>`;
  h += `<div class="fnav"><button class="btn small" type="button" data-act="czGo" data-d="-1" ${idx > 1 ? '' : 'disabled'}>${ICON.left}上一篇</button><button class="btn small ghost" type="button" data-act="czList">全部題目</button><button class="btn small ${done ? 'primary' : ''}" type="button" data-act="czGo" data-d="1" ${idx < flat.length ? '' : 'disabled'}>下一篇${ICON.right}</button></div>`;
  $('#qbody').innerHTML = h;
  if (top) $('#quiz').scrollTop = 0;
}
function czPick(i, j) {
  if (OV !== 'cloze' || !CZS) return;
  const { p, key, base, done, ans } = czCur();
  if (done) return;
  const a = ans.slice(); a[i] = a[i] === j ? -1 : j;
  if (a.some(x => x >= 0)) S.cz.a[key] = a; else delete S.cz.a[key];
  save();
  $$(`#czq${i} [data-act="czPick"]`).forEach(b => { const on = +b.dataset.j === a[i]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
  const el = $('#czb' + i); if (el) el.outerHTML = czBlank(p, i, base, false, a);
}
function czJump(i) { const el = $('#czq' + i); if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
function czSubmit() {
  if (OV !== 'cloze' || !CZS) return;
  const { p, key, base, done, ans } = czCur();
  if (done) return;
  const miss = ans.findIndex(x => x < 0);
  if (miss >= 0) { toast(`第 ${base + miss + 1} 題還沒作答`); czJump(miss); return; }
  const c = p.q.filter((q, i) => ans[i] === q.a).length;
  S.cz.a[key] = ans.slice(); S.cz.d[key] = [today(), c];
  const rec = dayRec(); rec.q += p.q.length; rec.c += c;
  save(); renderCz(true); srSay(`這篇答對 ${c} / ${p.q.length} 題`);
}
function czRedo() { if (!CZS) return; const { key } = czCur(); delete S.cz.a[key]; delete S.cz.d[key]; save(); TTS.stop(); renderCz(true); }
function czGo(d) {
  if (!CZS) return;
  const flat = []; CZ.forEach(r => r.p.forEach((_, k) => flat.push([r.no, k + 1])));
  const i = flat.findIndex(x => x[0] === CZS.no && x[1] === CZS.pi) + d;
  if (i < 0 || i >= flat.length) return;
  TTS.stop(); CZS = { no: flat[i][0], pi: flat[i][1] }; renderCz(true);
}

/* ================= 閱讀測驗 ================= */
// S.rd.a["回-篇"] = 四題的作答（0–3，沒選是 -1）；S.rd.d["回-篇"] = [對答案那天, 答對題數]
const rdKey = (no, pi) => `${no}-${pi}`;
const rdDoneN = () => Object.keys(S.rd.d).length;
const rdSetDone = r => r.p.filter((_, k) => S.rd.d[rdKey(r.no, k + 1)]).length;
const rdSetScore = r => r.p.reduce((n, _, k) => n + ((S.rd.d[rdKey(r.no, k + 1)] || [])[1] || 0), 0);
function rdNext() {
  for (const r of RD) for (let k = 1; k <= r.p.length; k++) if (!S.rd.d[rdKey(r.no, k)]) return [r.no, k];
  return [RD[0].no, 1];
}
const rdTopic = t => { const m = /^(.*?)（(.*)）$/.exec(t); return m ? [m[1], m[2]] : [t, '']; };
function vRead() {
  const done = rdDoneN(), [nn, nk] = rdNext();
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO.read} 種模式・${RD.length} 回 ${RD_N} 篇</p><h1>${RD_MODE.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${RD_N} 篇已做</span></div></header></div>
  <section class="card tr-intro">
    <p>照學測閱讀測驗的形式，每回 3 篇文章、每篇 4 題，每題 2 分，一回共 24 分。先讀文章作答，再對答案看詳解、全文中譯和重要字詞。</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="rdOpen" data-no="${nn}" data-pi="${nk}">${done ? `${done === RD_N ? '複習' : '繼續'}：第 ${nn} 回第 ${nk} 篇` : '從第 1 回開始'}</button></div>
  </section>
  ${wkModeCard('read')}
  ${RD.map(r => { const dn = rdSetDone(r); return `<section class="sec-block"><h2>第 ${pad2(r.no)} 回<span>${dn ? `已做 ${dn} / ${r.p.length} 篇・答對 ${rdSetScore(r)} / ${dn * 4} 題` : `${r.p.length} 篇 ${r.p.length * 4} 題`}</span></h2>
    <div class="clist">${r.p.map((p, k) => { const d = S.rd.d[rdKey(r.no, k + 1)], [t1, t2] = rdTopic(p.topic);
      return `<button class="crow" type="button" data-act="rdOpen" data-no="${r.no}" data-pi="${k + 1}"><span class="no">${k + 1}</span><span class="t"><b>${d ? esc(t1) : `第 ${k + 1} 篇`}</b><small>${d ? esc(t2 || `${p.wc} 字`) : `4 題・約 ${Math.round(p.wc / 10) * 10} 字`}</small></span><span class="pc">${d ? `<span class="tr-done">${d[1]} / 4</span>` : ''}</span></button>`; }).join('')}</div></section>`; }).join('')}`;
}

let RDS = null;
function openRead(no, pi) {
  if (!RD.length) return;
  const r = RD_BY.get(+no) || RD[0];
  RDS = { no: r.no, pi: Math.min(r.p.length, Math.max(1, +pi || 1)) };
  openOverlay('read'); renderRd(true);
}
function rdCur() { const r = RD_BY.get(RDS.no), p = r.p[RDS.pi - 1], key = rdKey(r.no, RDS.pi); return { r, p, key, done: S.rd.d[key], ans: S.rd.a[key] || [-1, -1, -1, -1] }; }
function rdOptCls(done, q, pickd, j) { return !done ? (pickd === j ? ' sel' : '') : j === q.a ? ' ok' : pickd === j ? ' no' : ' dim'; }
function renderRd(top) {
  const { r, p, done, ans } = rdCur();
  const idx = RD.indexOf(r) * 3 + RDS.pi, [t1, t2] = rdTopic(p.topic);
  $('#qmode').textContent = RD_MODE.name;
  $('#qprog').textContent = `第 ${r.no} 回・第 ${RDS.pi} 篇`;
  $('#qscore').innerHTML = done ? `<span class="${done[1] === 4 ? 'ok' : ''}">${done[1]} / 4</span>` : '';
  $('#qfill').style.width = `${rdDoneN() / RD_N * 100}%`;
  let h = `<p class="kicker">第 ${r.no} 回・第 ${RDS.pi} 篇（共 ${r.p.length} 篇）${done ? `・${esc(t1)}` : ''}</p>
    <article class="rd-text">${p.text.map(x => `<p>${esc(x)}</p>`).join('')}</article>`;
  h += p.q.map((q, i) => `<section class="rdq" id="rdq${i}">
      <p class="rd-stem"><span class="trn">${i + 1}.</span><span>${q.s}</span></p>
      ${q.fig.length ? `<div class="rd-figs">${q.fig.map((f, j) => `<button class="rd-fig${rdOptCls(done, q, ans[i], j)}" type="button" data-act="rdPick" data-q="${i}" data-j="${j}" ${done ? 'disabled' : ''} aria-pressed="${ans[i] === j}" aria-label="選項 ${'ABCD'[j]}"><span class="key">${'ABCD'[j]}</span>${f}</button>`).join('')}</div>`
        : `<div class="opts">${q.o.map((o, j) => `<button class="opt en${rdOptCls(done, q, ans[i], j)}" type="button" data-act="rdPick" data-q="${i}" data-j="${j}" ${done ? 'disabled' : ''} aria-pressed="${ans[i] === j}"><span class="key">${'ABCD'[j]}</span><span class="t">${esc(o)}</span></button>`).join('')}</div>`}
      ${done ? `<div class="rd-exp"><div class="rd-exp-h"><b class="${ans[i] === q.a ? 'ok' : 'no'}">${ans[i] === q.a ? '答對' : `答錯・正解 (${'ABCD'[q.a]})`}</b><span class="rd-tag">${esc(q.t)}</span></div><p>${q.e}</p>${q.z ? `<p class="rd-z">${esc(q.z)}</p>` : ''}</div>` : ''}
    </section>`).join('');
  if (!done) h += `<div class="btn-row"><button class="btn primary" type="button" data-act="rdSubmit">對答案</button></div>`;
  else h += `<section class="fb rd-res" id="rdres"><div class="fb-h"><b>這篇答對 ${done[1]} / 4 題</b><button class="btn small" type="button" data-act="rdRedo">重做這篇</button></div>
      <p class="rd-src"><span class="lab">題材</span>${esc(t1)}${t2 ? `（${esc(t2)}）` : ''}</p></section>
    <details class="rd-more"><summary>全文中譯</summary><div class="rd-zh">${p.zh.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>
    <details class="rd-more" open><summary>重要字詞</summary><table class="rd-voc"><tbody>${p.v.map(v => `<tr><td class="en">${esc(v[0])}${sayBtn(v[0], 'say sm')}</td><td class="ps">${esc(v[1])}</td><td>${esc(v[2])}</td></tr>`).join('')}</tbody></table></details>`;
  h += `<div class="fnav"><button class="btn small" type="button" data-act="rdGo" data-d="-1" ${idx > 1 ? '' : 'disabled'}>${ICON.left}上一篇</button><button class="btn small ghost" type="button" data-act="rdList">全部題目</button><button class="btn small ${done ? 'primary' : ''}" type="button" data-act="rdGo" data-d="1" ${idx < RD_N ? '' : 'disabled'}>下一篇${ICON.right}</button></div>`;
  $('#qbody').innerHTML = h;
  if (top) $('#quiz').scrollTop = 0;
}
function rdPick(i, j) {
  if (OV !== 'read' || !RDS) return;
  const { key, done, ans } = rdCur();
  if (done) return;
  const a = ans.slice(); a[i] = a[i] === j ? -1 : j;
  if (a.some(x => x >= 0)) S.rd.a[key] = a; else delete S.rd.a[key];
  save();
  $$(`#rdq${i} [data-act="rdPick"]`).forEach(b => { const on = +b.dataset.j === a[i]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
}
function rdSubmit() {
  if (OV !== 'read' || !RDS) return;
  const { p, key, done, ans } = rdCur();
  if (done) return;
  const miss = ans.findIndex(x => x < 0);
  if (miss >= 0) { toast(`第 ${miss + 1} 題還沒作答`); const el = $('#rdq' + miss); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const c = p.q.filter((q, i) => ans[i] === q.a).length;
  S.rd.a[key] = ans.slice(); S.rd.d[key] = [today(), c];
  const rec = dayRec(); rec.q += p.q.length; rec.c += c;
  save(); renderRd(false); srSay(`這篇答對 ${c} / ${p.q.length} 題`);
  setTimeout(() => { const el = $('#rdq0'); if (el) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 40);
}
function rdRedo() { if (!RDS) return; const { key } = rdCur(); delete S.rd.a[key]; delete S.rd.d[key]; save(); TTS.stop(); renderRd(true); }
function rdGo(d) {
  if (!RDS) return;
  const flat = []; RD.forEach(r => r.p.forEach((_, k) => flat.push([r.no, k + 1])));
  const i = flat.findIndex(x => x[0] === RDS.no && x[1] === RDS.pi) + d;
  if (i < 0 || i >= flat.length) return;
  TTS.stop(); RDS = { no: flat[i][0], pi: flat[i][1] }; renderRd(true);
}

/* ================= 文意選填、篇章結構 ================= */
// 兩種題型的作答方式相同：點文章裡的空格，從選項裡挑一個；每個選項只能用在一格。
// S.bk.a[回] = 10 格各選了第幾個選項（0–9，沒填 -1），S.bk.d[回] = [對答案那天, 答對格數]；S.ps 一樣（4 格、選項 0–4）
const PK = {
  bank: { kind: 'bank', mode: BK_MODE, get list() { return BK; }, get by() { return BK_BY; }, key: 'bk', n: 10, L: 'ABCDEFGHIJ',
    intro: '照學測文意選填的形式，每回 1 篇文章、10 個空格配 10 個選項，每個選項只用一次，每題 1 分。對答案之後，每一格都有詞性和解析，並附全文中譯。',
    ins: '從 (A) 到 (J) 選出最適當的字詞填進空格，每個選項只用一次。點文章裡的空格選答案。' },
  struct: { kind: 'struct', mode: PS_MODE, get list() { return PS; }, get by() { return PS_BY; }, key: 'ps', n: 4, L: 'ABCDE',
    intro: '照 115 學年度學測篇章結構的形式，每回 1 篇文章、4 個空格配 5 個句子，其中 1 個句子用不到，每題 2 分。對答案之後，每一格都有解析，也會說明多出來的句子為什麼放不進去，並附全文中譯。',
    ins: '從 (A) 到 (E) 選出最適當的句子填進空格，其中 1 個句子用不到。點文章裡的空格選答案。' },
};
const pkKey = (c, r) => c.kind === 'bank' ? r.q.map(q => q.a) : r.a;
function pkNext(kind) { const c = PK[kind], st = S[c.key]; return (c.list.find(r => !st.d[r.no]) || c.list[0]).no; }
function vPick(kind) {
  const c = PK[kind], st = S[c.key], done = Object.keys(st.d).length, nx = pkNext(kind);
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO[kind]} 種模式・${c.list.length} 回</p><h1>${c.mode.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${c.list.length} 回已做</span></div></header></div>
  <section class="card tr-intro">
    <p>${c.intro}</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="pkOpen" data-kind="${kind}" data-no="${nx}">${done ? `${done === c.list.length ? '複習' : '繼續'}：第 ${nx} 回` : '從第 1 回開始'}</button></div>
  </section>
  ${kind === 'bank' ? wkModeCard('bank') : ''}
  <section class="sec-block"><h2>全部 ${c.list.length} 回<span>${done ? `已做 ${done} 回・答對 ${dSum(st.d)} / ${done * c.n} 格` : `每回 ${c.n} 格`}</span></h2>
    <div class="clist">${c.list.map(r => { const d = st.d[r.no];
      return `<button class="crow" type="button" data-act="pkOpen" data-kind="${kind}" data-no="${r.no}"><span class="no">${pad2(r.no)}</span><span class="t"><b>${d ? esc(r.topic) : `第 ${r.no} 回`}</b><small>${c.n} 格・約 ${Math.round(r.wc / 10) * 10} 字</small></span><span class="pc">${d ? `<span class="tr-done">${d[1]} / ${c.n}</span>` : ''}</span></button>`; }).join('')}</div></section>`;
}

let PKS = null;
function openPick(kind, no) {
  const c = PK[kind]; if (!c || !c.list.length) return;
  PKS = { kind, no: c.by.has(+no) ? +no : c.list[0].no, q: -1 };
  openOverlay(kind); renderPk(true);
}
function pkCur() { const c = PK[PKS.kind], r = c.by.get(PKS.no), st = S[c.key]; return { c, r, st, done: st.d[r.no], ans: st.a[r.no] || Array(c.n).fill(-1), key: pkKey(c, r) }; }
// 把一段文字切成句子（不用 lookbehind，舊版 Safari 才不會整支程式壞掉）
function pkSents(t) {
  const out = [], re = /[.!?]["”’)]*\s+/g; let last = 0, m;
  while ((m = re.exec(t))) { out.push(t.slice(last, m.index + m[0].length).trim()); last = m.index + m[0].length; }
  if (last < t.length) out.push(t.slice(last).trim());
  return out.filter(Boolean);
}
// 文章中的空格。文意選填是一個字詞，用小方塊；篇章結構是一整句，填進去之後要能跟著文章換行
function pkBlank(c, r, i, done, ans, key) {
  const n = i + 1, pick = ans[i], shown = done ? key[i] : pick, bank = c.kind === 'bank';
  const cls = done ? (pick === key[i] ? ' ok' : ' no') : pick >= 0 ? ' sel' : '';
  const txt = shown >= 0 ? esc(r.o[shown]) : bank ? '＿＿＿' : '＿＿＿＿＿＿＿＿';
  const lab = `第 ${n} 格${pick >= 0 ? `，已填 (${c.L[pick]}) ${esc(r.o[pick])}` : '，尚未作答'}`;
  if (bank) return done ? `<span class="cz-b${cls}" id="pkb${i}"><b>${n}</b><span>${txt}</span></span>`
    : `<button type="button" class="cz-b${cls}" id="pkb${i}" data-act="pkAsk" data-q="${i}" aria-label="${lab}"><b>${n}</b><span>${txt}</span></button>`;
  return done ? `<span class="ps-b${cls}" id="pkb${i}"><b>${n}</b>${txt}</span>`
    : `<span class="ps-b${cls}${pick < 0 ? ' empty' : ''}" id="pkb${i}" role="button" tabindex="0" data-act="pkAsk" data-q="${i}" aria-label="${lab}"><b>${n}</b>${txt}</span>`;
}
function pkBankHTML(c, r, ans) {
  const at = j => ans.indexOf(j);
  if (c.kind === 'bank') return `<div class="bk-bank" role="list" aria-label="選項">${r.o.map((o, j) => `<span role="listitem" class="${at(j) >= 0 ? 'used' : ''}"><b>(${c.L[j]})</b><i>${esc(o)}</i>${at(j) >= 0 ? `<em>第 ${at(j) + 1} 格</em>` : ''}</span>`).join('')}</div>`;
  return `<div class="ps-opts" role="list" aria-label="選項">${r.o.map((o, j) => `<div role="listitem" class="ps-opt${at(j) >= 0 ? ' used' : ''}"><span class="key">${c.L[j]}</span><p>${esc(o)}${at(j) >= 0 ? `<em>已填在第 ${at(j) + 1} 格</em>` : ''}</p></div>`).join('')}</div>`;
}
function renderPk(top) {
  const { c, r, st, done, ans, key } = pkCur();
  const idx = c.list.indexOf(r) + 1, L = c.L, bank = c.kind === 'bank';
  $('#qmode').textContent = c.mode.name;
  $('#qprog').textContent = `第 ${r.no} 回 / ${c.list.length}`;
  $('#qscore').innerHTML = done ? `<span class="${done[1] === c.n ? 'ok' : ''}">${done[1]} / ${c.n}</span>` : '';
  $('#qfill').style.width = `${Object.keys(st.d).length / c.list.length * 100}%`;
  let h = `<p class="kicker">第 ${r.no} 回（共 ${c.list.length} 回）${done ? `・${esc(r.topic)}` : ''}</p>`;
  if (!done) h += `<p class="tr-ins">${c.ins}</p>${pkBankHTML(c, r, ans)}`;
  h += `<article class="rd-text ${bank ? 'cz-text' : 'ps-text'}">${r.text.map(x => `<p>${esc(x).replace(/\[\[(\d+)\]\]/g, (_, n) => pkBlank(c, r, +n - 1, done, ans, key))}</p>`).join('')}</article>`;
  if (!done) h += `<div class="btn-row"><button class="btn primary" type="button" data-act="pkSubmit">對答案</button></div>`;
  else {
    const res = i => `<b class="${ans[i] === key[i] ? 'ok' : 'no'}">${ans[i] === key[i] ? '答對' : `答錯・你填的是 (${L[ans[i]]})${bank ? ' ' + esc(r.o[ans[i]]) : ''}`}</b>`;
    h += key.map((k, i) => `<section class="czq pkq" id="pkq${i}">
      <div class="czq-h"><span class="trn">${i + 1}.</span><b class="pk-w">(${L[k]})${bank ? ' ' + esc(r.o[k]) : ''}</b>${bank ? `<span class="rd-tag">${esc(r.q[i].pos)}</span>` : ''}</div>
      ${bank ? '' : `<p class="ps-sent">${esc(r.o[k])}</p>`}
      <div class="rd-exp"><div class="rd-exp-h">${res(i)}</div><p>${esc(bank ? r.q[i].e : r.e[i])}</p></div></section>`).join('');
    if (!bank) h += `<section class="czq pkq" id="pkqx"><div class="czq-h"><b class="pk-w">(${L[r.x[0]]})</b><span class="rd-tag">用不到的句子</span></div><p class="ps-sent">${esc(r.o[r.x[0]])}</p><div class="rd-exp"><p>${esc(r.x[1])}</p></div></section>`;
    h += `<section class="fb rd-res" id="pkres"><div class="fb-h"><b>這回答對 ${done[1]} / ${c.n} 格</b><button class="btn small" type="button" data-act="pkRedo">重做這回</button></div>
      <p class="rd-src"><span class="lab">題材</span>${esc(r.topic)}</p></section>
    <details class="rd-more"><summary>全文中譯</summary><div class="rd-zh">${r.zh.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>`;
  }
  h += `<div class="fnav"><button class="btn small" type="button" data-act="pkGo" data-d="-1" ${idx > 1 ? '' : 'disabled'}>${ICON.left}上一回</button><button class="btn small ghost" type="button" data-act="pkList">全部題目</button><button class="btn small ${done ? 'primary' : ''}" type="button" data-act="pkGo" data-d="1" ${idx < c.list.length ? '' : 'disabled'}>下一回${ICON.right}</button></div>`;
  $('#qbody').innerHTML = h;
  if (top) $('#quiz').scrollTop = 0;
}
// 點空格：從底部面板選答案。面板會蓋住文章，所以把空格前後的句子一起帶上去
function pkAsk(i) {
  if (!PKS || OV !== PKS.kind) return;
  const { c, r, done, ans } = pkCur(); if (done || !(i >= 0 && i < c.n)) return;
  PKS.q = i;
  const L = c.L, tag = `[[${i + 1}]]`, par = r.text.find(x => x.includes(tag)) || '';
  const fillIn = s => esc(s).replace(/\[\[(\d+)\]\]/g, (_, n) => +n === i + 1 ? `<mark>（${n}）＿＿＿</mark>` : ans[n - 1] >= 0 ? `<u>${esc(r.o[ans[n - 1]])}</u>` : `（${n}）＿＿＿`);
  let ctx;
  if (c.kind === 'bank') ctx = `<p class="bk-ctx">${fillIn(pkSents(par).find(s => s.includes(tag)) || par)}</p>`;
  else {
    const at = par.indexOf(tag), a = pkSents(par.slice(0, at)).pop(), b = pkSents(par.slice(at + tag.length))[0];
    ctx = `<div class="bk-ctx ps-ctx"><p><span class="lab">前一句</span>${a ? fillIn(a) : '（這一格在段落開頭）'}</p><p><mark>（${i + 1}）＿＿＿＿＿＿</mark></p><p><span class="lab">後一句</span>${b ? fillIn(b) : '（這一格在段落結尾）'}</p></div>`;
  }
  const opts = r.o.map((o, j) => { const at = ans.indexOf(j);
    return `<button class="opt en${ans[i] === j ? ' sel' : at >= 0 ? ' used' : ''}" type="button" data-act="pkChoose" data-j="${j}" aria-pressed="${ans[i] === j}"><span class="key">${L[j]}</span><span class="t">${esc(o)}${at >= 0 && at !== i ? `<small>已填在第 ${at + 1} 格</small>` : ''}</span></button>`; }).join('');
  openSheet(`<h2 id="sheetTitle">第 ${i + 1} 格</h2>${ctx}<div class="${c.kind === 'bank' ? 'bk-pick' : 'ps-pick'}">${opts}</div>${ans[i] >= 0 ? '<div class="btn-row"><button class="btn small" type="button" data-act="pkClear">清除這一格</button></div>' : ''}`);
}
function pkChoose(j) {
  if (!PKS || OV !== PKS.kind || PKS.q < 0) return;
  const { c, r, st, done, ans } = pkCur(); if (done) return;
  const a = ans.slice(), i = PKS.q;
  if (!(j >= 0 && j < r.o.length) || a[i] === j) a[i] = -1;
  else { const at = a.indexOf(j); if (at >= 0) a[at] = -1; a[i] = j; }   // 每個選項只能用在一格
  if (a.some(x => x >= 0)) st.a[r.no] = a; else delete st.a[r.no];
  save(); closeSheet(); renderPk(false);
  const el = $('#pkb' + i); if (el) el.scrollIntoView({ block: 'nearest' });
}
function pkSubmit() {
  if (!PKS || OV !== PKS.kind) return;
  const { c, r, st, done, ans, key } = pkCur(); if (done) return;
  const miss = ans.findIndex(x => x < 0);
  if (miss >= 0) { toast(`第 ${miss + 1} 格還沒填`); const el = $('#pkb' + miss); if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  const n = ans.filter((x, i) => x === key[i]).length;
  st.a[r.no] = ans.slice(); st.d[r.no] = [today(), n];
  const rec = dayRec(); rec.q += c.n; rec.c += n;
  save(); renderPk(true); srSay(`這回答對 ${n} / ${c.n} 格`);
}
function pkRedo() { if (!PKS) return; const { r, st } = pkCur(); delete st.a[r.no]; delete st.d[r.no]; save(); renderPk(true); }
function pkGo(d) {
  if (!PKS) return;
  const c = PK[PKS.kind], i = c.list.findIndex(x => x.no === PKS.no) + d;
  if (i < 0 || i >= c.list.length) return;
  PKS = { kind: PKS.kind, no: c.list[i].no, q: -1 }; renderPk(true);
}

/* ================= 混合題 ================= */
// S.mx.a[回] = { f: [第 47 格, 第 48 格], m: 多選選的代號（例如 "ACF"）, s: 簡答 }
// S.mx.d[回] = [對答案那天, 答對題數 0–4（47、48、49、50 各算一題）, 簡答自己判定算對 0/1]
const MX_TYPE = { F: '論壇留言', P: '兩篇短文', L: '列舉資訊' };
const mxTopic = r => r.topic.replace(/（[^（）]*）$/, '');
function mxNext() { return (MX.find(r => !S.mx.d[r.no]) || MX[0]).no; }
function vMixed() {
  const done = Object.keys(S.mx.d).length, nx = mxNext();
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO.mixed} 種模式・${MX.length} 回</p><h1>${MX_MODE.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${MX.length} 回已做</span></div></header></div>
  <section class="card tr-intro">
    <p>照學測混合題的形式，每回 1 個題組，有三種：論壇留言、兩篇短文對照、列舉資訊。題目是填充 2 格、多選 1 題、簡答 1 題。填充要從文章裡找字，並依句子改變字形。對答案之後有解析和全文中譯。</p>
    <p class="muted" style="font-size:.85rem">這裡以「題」為單位算對錯，全對才算答對。學測實際計分會部分給分：填充、簡答每題 2 分，字形或拼字錯誤得 1 分；多選 4 分，答錯 k 個選項得 (n−2k)/n 的分數（模擬考區照這個方式計分）。</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="mxOpen" data-no="${nx}">${done ? `${done === MX.length ? '複習' : '繼續'}：第 ${nx} 回` : '從第 1 回開始'}</button></div>
  </section>
  ${wkModeCard('mixed')}
  <section class="sec-block"><h2>全部 ${MX.length} 回<span>${done ? `已做 ${done} 回・答對 ${dSum(S.mx.d)} / ${done * 4} 題` : '每回 4 題'}</span></h2>
    <div class="clist">${MX.map(r => { const d = S.mx.d[r.no];
      return `<button class="crow" type="button" data-act="mxOpen" data-no="${r.no}"><span class="no">${pad2(r.no)}</span><span class="t"><b>${d ? esc(mxTopic(r)) : `第 ${r.no} 回`}</b><small>${MX_TYPE[r.type]}・填充、多選、簡答</small></span><span class="pc">${d ? `<span class="tr-done">${d[1]} / 4</span>` : ''}</span></button>`; }).join('')}</div></section>`;
}

let MXS = null;
function openMixed(no) {
  if (!MX.length) return;
  MXS = { no: MX_BY.has(+no) ? +no : MX[0].no };
  openOverlay('mixed'); renderMx(true);
}
function mxCur() { const r = MX_BY.get(MXS.no); return { r, done: S.mx.d[r.no], ans: S.mx.a[r.no] || { f: ['', ''], m: '', s: '' } }; }
function renderMx(top) {
  const { r, done, ans } = mxCur(), g = done ? mxGrade(r, ans) : null, keys = mxKeys(r), idx = MX.indexOf(r) + 1;
  $('#qmode').textContent = MX_MODE.name;
  $('#qprog').textContent = `第 ${r.no} 回 / ${MX.length}`;
  $('#qscore').innerHTML = done ? `<span class="${done[1] === 4 ? 'ok' : ''}">${done[1]} / 4</span>` : '';
  $('#qfill').style.width = `${Object.keys(S.mx.d).length / MX.length * 100}%`;
  const paras = t => t.split('\n').map(x => `<p>${esc(x)}</p>`).join('');
  let h = `<p class="kicker">第 ${r.no} 回（共 ${MX.length} 回）・${MX_TYPE[r.type]}${done ? `・${esc(mxTopic(r))}` : ''}</p>
    <p class="mx-intro">${esc(r.intro)}</p>`;
  h += r.type === 'P' ? r.b.map(b => `<article class="rd-text mx-text"><h3>${esc(b.h)}</h3>${paras(b.t)}</article>`).join('')
    : `<div class="mx-posts">${r.b.map(b => `<div class="mx-post"><span class="key">${b.k}</span><div><h3>${esc(b.h)}</h3>${paras(b.t)}</div></div>`).join('')}</div>`;
  // 47–48 填充
  const fin = i => done ? `<span class="mx-ans ${g.f[i] ? 'ok' : 'no'}"><b>${47 + i}</b>${mxNorm(ans.f[i]) ? esc(ans.f[i]) : '（沒填）'}</span>`
    : `<span class="mx-inw"><b>${47 + i}</b><input class="mx-in" id="mxf${i}" data-mx="f${i}" type="text" value="${esc(ans.f[i])}" maxlength="40" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="第 ${47 + i} 格"></span>`;
  h += `<section class="mxq" id="mxq0"><div class="mxq-h"><b class="trn">47–48</b><span class="rd-tag">填充</span></div>
    ${done ? '' : '<p class="tr-ins">從文章裡找出最適當的單詞（word）填進空格，並依句子結構改變字形。每格只能填一個單詞。</p>'}
    <p class="mx-fill">${esc(r.f.s).replace(/__(47|48)__/g, (_, n) => fin(+n - 47))}</p>
    ${done ? r.f.a.map((x, i) => `<div class="rd-exp"><div class="rd-exp-h"><b class="${g.f[i] ? 'ok' : 'no'}">${47 + i}. ${g.f[i] ? '答對' : '答錯'}・正解 <i>${esc(x.w.join(' / '))}</i></b><span class="rd-tag">原文 ${esc(x.src)}</span></div><p>${esc(x.e)}</p></div>`).join('') : ''}</section>`;
  // 49 多選
  const sel = k => ans.m.includes(k), right = k => r.m.a.includes(k);
  const mcls = k => !done ? (sel(k) ? ' sel' : '') : right(k) ? (sel(k) ? ' ok' : ' miss') : sel(k) ? ' no' : ' dim';
  h += `<section class="mxq" id="mxq1"><div class="mxq-h"><b class="trn">49</b><span class="rd-tag">多選</span></div>
    <p class="rd-stem"><span>${esc(r.m.s)}</span></p>
    ${done ? '' : '<p class="tr-ins">答案不只一個，全部選對才算答對。</p>'}
    ${r.m.o.length ? `<div class="opts">${r.m.o.map((o, j) => `<button class="opt en${mcls(keys[j])}" type="button" data-act="mxPick" data-c="${keys[j]}" ${done ? 'disabled' : ''} aria-pressed="${sel(keys[j])}"><span class="key">${keys[j]}</span><span class="t">${esc(o)}</span></button>`).join('')}</div>`
      : `<div class="mx-letters">${r.b.map(b => `<button class="mx-l${mcls(b.k)}" type="button" data-act="mxPick" data-c="${b.k}" ${done ? 'disabled' : ''} aria-pressed="${sel(b.k)}"><b>${b.k}</b>${esc(b.h)}</button>`).join('')}</div>`}
    ${done ? `<div class="rd-exp"><div class="rd-exp-h"><b class="${g.m ? 'ok' : 'no'}">${g.m ? '答對' : '答錯'}・正解 ${r.m.a.split('').join('、')}</b></div><p>${esc(r.m.e)}</p>${g.m ? '' : '<p class="rd-z">綠色實線是選對的，綠色虛線是漏選的，紅色是選錯的。</p>'}</div>` : ''}</section>`;
  // 50 簡答
  const wrote = !!mxNorm(ans.s);
  h += `<section class="mxq" id="mxq2"><div class="mxq-h"><b class="trn">50</b><span class="rd-tag">簡答</span></div>
    <p class="rd-stem"><span>${esc(r.s.s)}</span></p>
    ${done ? `<div class="tr-mine"><span class="lab">你的答案</span><p class="en">${wrote ? esc(ans.s) : '（沒寫）'}</p></div>
      <div class="rd-exp"><div class="rd-exp-h"><b class="${g.s || done[2] ? 'ok' : 'no'}">${g.s ? '答對' : done[2] ? '自己判定算對' : wrote ? '和參考答案不同' : '沒有作答'}・參考答案 <i>${esc(r.s.a[0])}</i></b></div><p>${esc(r.s.e)}</p>
      ${g.s || !wrote ? '' : `<div class="mx-self"><span>${done[2] ? '已經改成算對。' : '如果意思和參考答案一樣、拼字也正確，可以自己改成算對。'}</span><button class="btn small" type="button" data-act="mxSelf">${done[2] ? '改回算錯' : '我寫對了'}</button></div>`}</div>`
      : `<input class="mx-short" id="mxs" data-mx="s" type="text" value="${esc(ans.s)}" maxlength="200" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="在這裡寫答案" aria-label="第 50 題的答案">`}</section>`;
  if (!done) h += `<div class="btn-row"><button class="btn primary" type="button" data-act="mxSubmit">對答案</button></div>`;
  else h += `<section class="fb rd-res" id="mxres"><div class="fb-h"><b>這回答對 ${done[1]} / 4 題</b><button class="btn small" type="button" data-act="mxRedo">重做這回</button></div>
      <p class="rd-src"><span class="lab">題材</span>${esc(mxTopic(r))}</p></section>
    <details class="rd-more"><summary>全文中譯</summary><div class="rd-zh">${r.zh.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>`;
  h += `<div class="fnav"><button class="btn small" type="button" data-act="mxGo" data-d="-1" ${idx > 1 ? '' : 'disabled'}>${ICON.left}上一回</button><button class="btn small ghost" type="button" data-act="mxList">全部題目</button><button class="btn small ${done ? 'primary' : ''}" type="button" data-act="mxGo" data-d="1" ${idx < MX.length ? '' : 'disabled'}>下一回${ICON.right}</button></div>`;
  $('#qbody').innerHTML = h;
  if (top) $('#quiz').scrollTop = 0;
}
function mxStore(r, a, lazy) {
  if (a.f[0] || a.f[1] || a.m || a.s) S.mx.a[r.no] = a; else delete S.mx.a[r.no];
  if (lazy) { clearTimeout(trSaveT); trSaveT = setTimeout(() => { trSaveT = 0; save(); }, 400); } else save();
}
function mxInput(el) {
  if (OV !== 'mixed' || !MXS) return;
  const { r, done, ans } = mxCur(); if (done) return;
  const a = { f: ans.f.slice(), m: ans.m, s: ans.s }, k = el.dataset.mx;
  if (k === 's') a.s = el.value.slice(0, 200); else if (k === 'f0' || k === 'f1') a.f[+k[1]] = el.value.slice(0, 40); else return;
  mxStore(r, a, true);
}
function mxPick(k) {
  if (OV !== 'mixed' || !MXS) return;
  const { r, done, ans } = mxCur(); if (done || !mxKeys(r).includes(k) || k.length !== 1) return;
  const set = new Set(ans.m.split('')); if (set.has(k)) set.delete(k); else set.add(k);
  const a = { f: ans.f.slice(), m: [...set].sort().join(''), s: ans.s };
  mxStore(r, a);
  $$('#mxq1 [data-act="mxPick"]').forEach(b => { const on = a.m.includes(b.dataset.c); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
}
async function mxSubmit() {
  if (OV !== 'mixed' || !MXS) return;
  trFlush();
  const { r, done, ans } = mxCur(); if (done) return;
  const a = { f: ans.f.map(x => x.trim()), m: ans.m, s: ans.s.trim() };
  const miss = [!a.f[0] && '47', !a.f[1] && '48', !a.m && '49', !a.s && '50'].filter(Boolean);
  if (miss.length === 4) { toast('還沒有作答'); return; }
  if (miss.length && !await ask(`第 ${miss.join('、')} 題還沒作答，要直接對答案嗎？`, '對答案', '繼續作答')) return;
  if (OV !== 'mixed' || !MXS || MXS.no !== r.no || S.mx.d[r.no]) return;   // 對話框開著的時候已經離開這一回
  const g = mxGrade(r, a);
  S.mx.a[r.no] = a; S.mx.d[r.no] = [today(), g.n, 0];
  const rec = dayRec(); rec.q += 4; rec.c += g.n;
  save(); renderMx(true); srSay(`這回答對 ${g.n} / 4 題`);
}
// 簡答題和參考答案不完全一樣時，讓學生自己判定；只在對答案當天同步調整當天的答對數
function mxSelf() {
  if (OV !== 'mixed' || !MXS) return;
  const { r, done, ans } = mxCur(); if (!done) return;
  const g = mxGrade(r, ans); if (g.s || !mxNorm(ans.s)) return;
  const v = done[2] ? 0 : 1;
  if (done[0] === today()) { const rec = dayRec(); rec.c = Math.max(0, rec.c + (v ? 1 : -1)); }
  S.mx.d[r.no] = [done[0], g.n + v, v]; save(); renderMx(false);
}
function mxRedo() { if (!MXS) return; const { r } = mxCur(); delete S.mx.a[r.no]; delete S.mx.d[r.no]; save(); renderMx(true); }
function mxGo(d) {
  if (!MXS) return;
  const i = MX.findIndex(x => x.no === MXS.no) + d;
  if (i < 0 || i >= MX.length) return;
  trFlush(); MXS = { no: MX[i].no }; renderMx(true);
}

/* ================= 300 字衝刺 ================= */
// 考前衝刺的 300 個字，打亂分成 10 組。點進來是三個子頁：中選英（#sp-c2e）、英選中（#sp-e2c）、字卡（#sp-card），點某一組就開始。
// 兩種測驗都是一個字一題，考黃底那一列（一字多義的字容易被忽略的用法；一列的字就考那一列）。
// 和 1800 字的間隔複習、錯題本分開記：S.sp.c／S.sp.e[組] = 中選英／英選中最近一次整組測驗 [那天, 答對, 題數]；S.sp.f[組] = 這一組字卡看完那天；
//   S.sp.x[字] = 答錯那天（之後在任一種測驗答對就拿掉）
const SP_TAG = ['', '學測考過', '指考考過', '考過'];
const SP_SUB = {
  c2e: { k: 'c', name: '中選英', desc: '看中文意思和詞性，選出英文單字' },
  e2c: { k: 'e', name: '英選中', desc: '看英文單字和詞性，選出中文意思' },
  card: { k: 'f', name: '字卡', desc: '一張一個字，翻面看每個詞性的詞義和搭配' },
};
const SP_SUBS = ['c2e', 'e2c', 'card'];
const spDoneN = t => Object.keys(S.sp[SP_SUB[t].k]).length;
const spWrongWs = () => Object.keys(S.sp.x).map(w => SP_W.get(w)).filter(Boolean);
function spNext(t) { const d = S.sp[SP_SUB[t].k]; return (SP.find(g => !d[g.no]) || SP[0]).no; }
const spMark = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function vSprint() {
  const wr = spWrongWs(), old = SP.reduce((n, g) => n + g.w.filter(x => x.tag).length, 0);
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">第 ${MODE_NO.sprint} 種模式・${SP.length} 組 ${SP_N} 字</p><h1>${SP_MODE.name}</h1></div></header></div>
  <section class="card tr-intro"><p>考前最後衝刺的 ${SP_N} 個字：照明年會不會進學測詞彙題選項（答案或誘答）的機率挑，以沒出過題的字為主${old ? `，出過題的只收最有可能再出的 ${old} 個` : ''}；近 7 年學測、指考考過的字不收。打亂分成 ${SP.length} 組，每組 ${SP[0].w.length} 字。</p></section>
  <div class="modes3">${SP_SUBS.map(t => `<button class="mode" type="button" data-act="go" data-to="sp-${t}"><b>${SP_SUB[t].name}</b><span>${SP_SUB[t].desc}</span><em>${t === 'card' ? '看完' : '已測'} ${spDoneN(t)} / ${SP.length} 組</em></button>`).join('')}</div>
  ${wr.length ? `<section class="card tr-intro"><p>答錯、還沒再答對的字有 <b class="num">${wr.length}</b> 個，可以到中選英或英選中再測。</p></section>` : ''}`;
}
function vSpSub(t) {
  const m = SP_SUB[t], d = S.sp[m.k], done = spDoneN(t), nn = spNext(t), wr = t === 'card' ? [] : spWrongWs(), per = SP[0].w.length;
  return `<div><a class="back" href="#sprint">${ICON.left}${SP_MODE.name}</a>
  <header class="top"><div><p class="eyebrow">${SP_MODE.name}・${SP.length} 組 ${SP_N} 字</p><h1>${m.name}</h1></div><div class="chip-count"><b>${done}</b><span>/ ${SP.length} 組${t === 'card' ? '看完' : '已測'}</span></div></header></div>
  <section class="card tr-intro"><p>${m.desc}。${t === 'card' ? '點卡片翻面；黃底那一列是最值得先背的用法。' : `每組 ${per} 題，一個字一題；有兩個以上詞性的字，考黃底那一列（容易被忽略的用法）。`}</p>
    <div class="btn-row"><button class="btn primary" type="button" data-act="spOpen" data-t="${t}" data-no="${nn}">${done ? `${done === SP.length ? '再一輪' : '繼續'}：第 ${nn} 組` : '從第 1 組開始'}</button></div></section>
  ${wr.length ? `<section class="card tr-intro"><p>答錯、還沒再答對的字有 <b class="num">${wr.length}</b> 個。</p><div class="btn-row"><button class="btn" type="button" data-act="spWrong" data-t="${t}">用${m.name}再測這 ${wr.length} 個字</button></div></section>` : ''}
  <section class="sec-block"><h2>${SP.length} 組<span>每組 ${per} 字，打亂排列</span></h2>
    <div class="clist">${SP.map(g => { const v = d[g.no];
      return `<button class="crow" type="button" data-act="spOpen" data-t="${t}" data-no="${g.no}"><span class="no">${g.no}</span><span class="t"><b>第 ${g.no} 組</b><small>${g.w.slice(0, 4).map(x => esc(x.w)).join('、')}…</small></span><span class="pc">${v ? `<span class="tr-done">${t === 'card' ? '看完' : `${v[1]} / ${v[2]}`}</span>` : ''}</span></button>`; }).join('')}</div></section>`;
}
function spCard(x) {
  return `<section class="sp-w"><div class="sp-h"><b class="sp-hw">${esc(x.w)}</b>${sayBtn(x.w, 'icon-btn')}<span class="sp-pills"><span class="sp-lv">Level ${x.lv}</span>${x.tag ? `<span class="sp-tag">${SP_TAG[x.tag]}</span>` : ''}${S.sp.x[x.w] ? '<span class="sp-miss">答錯過</span>' : ''}</span></div>
    ${x.s.map(r => `<div class="sp-r${r.y ? ' y' : ''}"><span class="sp-pos">${esc(r.p)}</span><div><p class="sp-zh">${esc(r.zh)}</p><p class="sp-k">${spMark(r.k)}</p></div></div>`).join('')}
    ${x.t.length ? `<div class="sp-tl"><b>常見陷阱</b>${x.t.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}</section>`;
}

let SPS = null;
// t：c2e／e2c 直接開始這一組的測驗；card 開這一組的字卡
function openSprint(t, no) {
  const g = SP_BY.get(+no) || SP[0];
  if (!g || !SP_SUB[t]) return;
  if (t !== 'card') { spStart(g.w, `第 ${g.no} 組・${SP_SUB[t].name}`, g.no, t, true); return; }
  SPS = { t, no: g.no, v: 'card', i: 0, flip: false, seen: new Set() };
  if (OV !== 'sprint') openOverlay('sprint');
  renderSp();
}
function renderSp() {
  if (!SPS) return;
  if (SPS.v === 'quiz') renderSpQ(); else if (SPS.v === 'card') renderSpCard(); else renderSpEnd();
  $('#quiz').scrollTop = 0;
}
// 這一列的詞義能不能拿來出題：只是標示（（搭配）（片語）（句型）（辨析）（客套））或以英文開頭（副詞列的「temporarily 暫時地」）的不行
const spPlain = r => !/^（(搭配|片語|句型|辨析|客套)/.test(r.zh) && !/^[A-Za-z]/.test(r.zh);
const spRow = x => { const y = x.s.find(r => r.y) || x.s[0]; return spPlain(y) ? y : x.s.find(spPlain); };
// 兩個詞義會不會被當成同一個意思：有相同的兩字詞，或一邊有只有一個字的詞義（「刺」「銅」）出現在另一邊
const spOne = zh => zh.replace(/（[^）]*）|\([^)]*\)/g, '').split(/[；;，,、]/).map(s => s.replace(/[的地得之]/g, '').trim()).filter(s => s.length === 1);
function spClash(a, b) {
  const B = zhBigrams(b);
  for (const g of zhBigrams(a)) if (B.has(g)) return true;
  return spOne(a).some(c => b.includes(c)) || spOne(b).some(c => a.includes(c));
}
function spMakeQ(x, t) {
  const r = spRow(x), ri = x.s.indexOf(r), all = shuffle([...SP_W.values()]);
  if (t === 'c2e') {
    // 中選英：選項是有同一個詞性的其他字（先找同一組的）；任何一列的詞義和題目相近的字不用，免得兩個選項都對
    const ok = o => o !== x && !x.n.has(o.w) && !o.s.some(q => spClash(q.zh, r.zh)), same = o => o.s.some(q => q.p === r.p);
    const pool = [...shuffle(SP_BY.get(x.g).w.filter(o => ok(o) && same(o))), ...all.filter(o => o.g !== x.g && ok(o) && same(o)), ...all.filter(o => ok(o) && !same(o))];
    return { t, w: x.w, r: ri, opts: shuffle([{ t: x.w, ok: 1 }, ...pool.slice(0, 3).map(o => ({ t: o.w, ok: 0 }))]) };
  }
  // 英選中：干擾選項是其他字同詞性那一列的中文；和這個字任何一列的詞義（不只考的那一列）或其他選項相近的不用
  const used = x.s.map(q => q.zh), zs = [];
  const fill = pred => {
    for (const o of all) {
      if (zs.length >= 3) return;
      if (o === x || x.n.has(o.w)) continue;   // 意思相近的字（build.py 的 SP_NEAR）不當錯誤選項
      const q = shuffle(o.s.filter(q => pred(q) && spPlain(q)))[0];
      if (q && !used.some(z => spClash(z, q.zh))) { zs.push(q.zh); used.push(q.zh); }
    }
  };
  fill(q => q.p === r.p);
  fill(() => true);   // 同詞性的不夠（副詞、代名詞列很少）：用其他詞性的補滿
  return { t, w: x.w, r: ri, opts: shuffle([{ t: r.zh, ok: 1 }, ...zs.map(z => ({ t: z, ok: 0 }))]) };
}
// rec：整組測驗才記這一組的成績；「答錯的字再測」不記
function spStart(words, title, no, t, rec) {
  words = words.filter(Boolean);
  if (!words.length) { toast('目前沒有答錯的字'); return; }
  SPS = { no, t, v: 'quiz', title, rec: !!rec, qs: shuffle(words).map(x => spMakeQ(x, t)), i: 0, c: 0, a: null, wrong: [] };
  if (OV !== 'sprint') openOverlay('sprint');
  renderSp();
}
function renderSpQ() {
  const q = SPS.qs[SPS.i], x = SP_W.get(q.w), r = x.s[q.r], a = SPS.a, n = SPS.qs.length;
  $('#qmode').textContent = SPS.title;
  $('#qprog').textContent = `${SPS.i + 1} / ${n}`;
  $('#qscore').innerHTML = `<span class="ok">✓ ${SPS.c}</span>　<span class="no">✗ ${SPS.i + (a ? 1 : 0) - SPS.c}</span>`;
  $('#qfill').style.width = `${(SPS.i + (a ? 1 : 0)) / n * 100}%`;
  let h = q.t === 'c2e'
    ? `<div class="prompt"><p class="kicker">選出正確的英文單字</p><div class="zhq">${esc(r.zh)}</div><p class="pos">${esc(r.p)}</p></div>`
    : `<div class="prompt"><p class="kicker">選出正確的中文意思</p><div class="hw">${esc(x.w)}${sayBtn(x.w)}</div><p class="pos">${esc(r.p)}</p></div>`;
  h += `<div class="opts" role="group" aria-label="選項">${q.opts.map((o, j) => `<button class="opt${q.t === 'c2e' ? ' en' : ''}${a ? (o.ok ? ' ok' : a.j === j ? ' no' : ' dim') : ''}" type="button" data-act="spPick" data-j="${j}" ${a ? 'disabled' : ''}><span class="key">${'ABCD'[j]}</span><span class="t">${esc(o.t)}</span></button>`).join('')}</div>`;
  if (a) h += `<div class="fb ${a.ok ? 'ok' : 'no'}" id="spfb"><div class="fb-h"><b>${a.ok ? '答對了' : '答錯了'}</b></div>${spCard(x)}<div class="fb-actions"><button class="btn primary" type="button" data-act="spNextQ" id="nextBtn">${SPS.i + 1 >= n ? '看結果' : '下一題'}</button></div></div>`;
  $('#qbody').innerHTML = h;
}
function spPick(j) {
  if (OV !== 'sprint' || !SPS || SPS.v !== 'quiz' || SPS.a) return;
  const q = SPS.qs[SPS.i]; if (!q.opts[j]) return;
  const ok = !!q.opts[j].ok;
  SPS.a = { j, ok };
  if (ok) { SPS.c++; delete S.sp.x[q.w]; } else { SPS.wrong.push(q.w); S.sp.x[q.w] = today(); }
  const rec = dayRec(); rec.q++; if (ok) rec.c++;
  save(); renderSpQ(); srSay(ok ? '答對了' : `答錯了，正確答案 ${q.w}`);
  if (S.set.autoSay) TTS.say(q.w);
  setTimeout(() => { const f = $('#spfb'); if (f) f.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const b = $('#nextBtn'); if (b) b.focus({ preventScroll: true }); }, 40);
}
function spNextQ() {
  if (OV !== 'sprint' || !SPS || SPS.v !== 'quiz' || !SPS.a) return;
  TTS.stop();
  if (SPS.i + 1 >= SPS.qs.length) {
    if (SPS.rec && SP_BY.has(SPS.no)) { S.sp[SP_SUB[SPS.t].k][SPS.no] = [today(), SPS.c, SPS.qs.length]; save(); }
    SPS.v = 'done';
  } else { SPS.i++; SPS.a = null; }
  renderSp();
}
function renderSpEnd() {
  const n = SPS.qs.length, ws = SPS.wrong.map(w => SP_W.get(w)), g = SP_BY.get(SPS.no), more = g && SP.indexOf(g) < SP.length - 1;
  $('#qmode').textContent = SPS.title; $('#qprog').textContent = '完成'; $('#qscore').innerHTML = ''; $('#qfill').style.width = '100%';
  $('#qbody').innerHTML = `<div class="summary"><p class="kicker">${esc(SPS.title)}・${n} 題</p><div class="score-big">${SPS.c}<small> / ${n}</small></div><p class="muted">正確率 ${Math.round(SPS.c / n * 100)}%</p></div>
    ${ws.length ? `<div class="sec-h"><h2>這次答錯的字</h2><span class="muted">之後答對就會拿掉</span></div>${ws.map(spCard).join('')}` : '<p class="empty">全部答對。</p>'}
    <div class="btn-row">${ws.length ? `<button class="btn primary" type="button" data-act="spRetry">再測答錯的 ${ws.length} 個字</button>` : ''}${g ? '<button class="btn" type="button" data-act="spQuiz">這一組再測一次</button>' : ''}</div>
    <div class="btn-row">${g ? `<button class="btn" type="button" data-act="spOpen" data-t="card" data-no="${g.no}">看這一組的字卡</button>` : ''}${more ? `<button class="btn${ws.length ? '' : ' primary'}" type="button" data-act="spGo" data-d="1">下一組</button>` : ''}<button class="btn" type="button" data-act="spList">全部組別</button></div>`;
}
function renderSpCard() {
  const g = SP_BY.get(SPS.no), n = g.w.length, more = SP.indexOf(g) < SP.length - 1;
  $('#qmode').textContent = `第 ${g.no} 組・字卡`; $('#qscore').innerHTML = '';
  if (SPS.i >= n) {
    $('#qprog').textContent = '完成'; $('#qfill').style.width = '100%';
    $('#qbody').innerHTML = `<div class="summary"><p class="kicker">第 ${g.no} 組・字卡</p><div class="score-big">${n}<small> 張</small></div><p class="muted">這一組看完了，用測驗確認記住了沒有。</p></div>
      <div class="btn-row"><button class="btn primary" type="button" data-act="spOpen" data-t="c2e" data-no="${g.no}">中選英測這一組</button><button class="btn primary" type="button" data-act="spOpen" data-t="e2c" data-no="${g.no}">英選中測這一組</button></div>
      <div class="btn-row"><button class="btn" type="button" data-act="spOpen" data-t="card" data-no="${g.no}">從頭再看一次</button>${more ? '<button class="btn" type="button" data-act="spGo" data-d="1">下一組字卡</button>' : ''}<button class="btn" type="button" data-act="spList">全部組別</button></div>`;
    return;
  }
  const x = g.w[SPS.i];
  $('#qprog').textContent = `${SPS.i + 1} / ${n}`;
  $('#qfill').style.width = `${SPS.i / n * 100}%`;
  $('#qbody').innerHTML = `${SPS.flip ? spCard(x) : `<div class="fcard" data-act="spFlip" role="button" tabindex="0" aria-label="翻面"><div class="hw">${esc(x.w)}</div><p class="pos">${esc(x.s.map(r => r.p).join(' '))}</p>${sayBtn(x.w)}<span class="hint">點一下翻面</span></div>`}
    <div class="fnav"><button class="btn small ghost" type="button" data-act="spCardGo" data-d="-1" ${SPS.i ? '' : 'disabled'}>${ICON.left}上一張</button>${SPS.flip ? '<button class="btn small ghost" type="button" data-act="spFlip">看正面</button>' : ''}<button class="btn small ghost" type="button" data-act="spCardGo" data-d="1">${SPS.i + 1 < n ? '下一張' : '看完了'}${ICON.right}</button></div>`;
  if (!SPS.flip && S.set.autoSay) TTS.say(x.w);
}
function spFlip() {
  if (OV !== 'sprint' || !SPS || SPS.v !== 'card' || SPS.i >= SP_BY.get(SPS.no).w.length) return;
  TTS.stop();
  SPS.flip = !SPS.flip;
  if (SPS.flip && !SPS.seen.has(SPS.i)) { SPS.seen.add(SPS.i); dayRec().f++; save(); }   // 首頁「看了幾張字卡」也算進去
  renderSp();
}
function spCardGo(d) {
  if (OV !== 'sprint' || !SPS || SPS.v !== 'card') return;
  const n = SP_BY.get(SPS.no).w.length, i = SPS.i + d;
  if (i < 0 || i > n) return;
  TTS.stop();
  SPS.i = i; SPS.flip = false;
  if (i === n) { S.sp.f[SPS.no] = today(); save(); }
  renderSp();
}

/* ================= 模擬考 ================= */
// 整份試卷，題型、題數、配分和學測一樣。S.ex[回] = { t0 開始（毫秒）, t1 交卷（還在作答是 0）, d 交卷那天, au 時間到自動交卷,
//   a: 第 1–46 題的作答（選項編號，沒作答 -1）, m: 混合題 { f: [47, 48], m: 49 選的代號, s: 50 }, tr: 中譯英 2 題, es: 作文,
//   fl: 標記要再看的題號, sc: 自評 { f: 47、48 自己改的分數（-1 = 用自動判定）, s: 50 同上, t: 中譯英（以半分為單位 0–8）, e: 作文四項 0–5, w: 字數不足, p: 未分段 } }
// 計時從按「開始作答」起算，中途不暫停；關掉網頁時間照算，時間到自動交卷（下次打開網站時補交）。
const EX_SEC = [
  { k: 'v', name: '詞彙', title: '詞彙題', from: 1, to: 10, max: 10 },
  { k: 'c', name: '綜合', title: '綜合測驗', from: 11, to: 20, max: 10 },
  { k: 'b', name: '文意', title: '文意選填', from: 21, to: 30, max: 10 },
  { k: 'p', name: '篇章', title: '篇章結構', from: 31, to: 34, max: 8 },
  { k: 'r', name: '閱讀', title: '閱讀測驗', from: 35, to: 46, max: 24 },
  { k: 'm', name: '混合', title: '混合題', from: 47, to: 50, max: 10 },
  { k: 'w', name: '非選', title: '非選擇題', max: 28 },
];
const EX_L = 'ABCDEFGHIJ';
const exSecOf = n => n <= 10 ? 'v' : n <= 20 ? 'c' : n <= 30 ? 'b' : n <= 34 ? 'p' : n <= 46 ? 'r' : 'm';
const exPtOf = n => n <= 30 ? 1 : n === 49 ? 4 : 2;   // 每題滿分：1–30 各 1 分，31–48、50 各 2 分，49 是 4 分
const fmtPt = x => String(Math.round(x * 100) / 100);
const exWords = s => (String(s || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
const exParas = s => String(s || '').split(/\n+/).filter(x => x.trim()).length;
const exWcText = s => exWords(s) ? `約 ${exWords(s)} 個單詞・${exParas(s)} 段` : '還沒打字';
const exLeft = r => Math.max(0, EX_LIMIT - Math.floor((Date.now() - r.t0) / 1000));
const exUsed = r => Math.max(0, Math.round((r.t1 - r.t0) / 1000));
const exDoneN = (list = EXM) => list.filter(e => S.ex[e.no] && S.ex[e.no].t1).length;
const exRunning = () => EXM.find(e => S.ex[e.no] && !S.ex[e.no].t1);
const exAnsN = r => r.a.filter(x => x >= 0).length + [r.m.f[0], r.m.f[1], r.m.m, r.m.s].filter(x => mxNorm(x)).length;

// 47、48、50 的計分（大考中心原則）：完全正確（含選字及字形）2 分；字形或拼字錯誤 1 分；空白或答錯 0 分。
// 網頁先自動判定（照抄原文沒改字形、少了冠詞、拼錯一兩個字母算 1 分），對完答案後學生可以自己改。
function exEdit(a, b) {   // 編輯距離，相鄰兩個字母對調算一次
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function exWordAuto(acc, part, s) {
  const v = mxNorm(s); if (!v) return 0;
  if (acc.some(x => mxNorm(x) === v)) return 2;
  if (part.some(x => mxNorm(x) === v)) return 1;
  return acc.some(x => { const y = mxNorm(x); return exEdit(v, y) <= (y.length >= 8 ? 2 : 1); }) ? 1 : 0;
}
// 49 多選：各選項獨立判定，全對得 4 分；答錯 k 個選項得 (n−2k)/n 的分數；低於零或沒作答以零分計
function ex49(e, sel) {
  if (!sel) return 0;
  let k = 0; for (const c of e.mk) if (sel.includes(c) !== e.m.ma.includes(c)) k++;
  return Math.max(0, (e.m.mn - 2 * k) / e.m.mn) * 4;
}
// 現算整份的分數：q = 第 1–50 題各得幾分；tr、es = 自評分數（還沒評完是 null）
function exGrade(e, r) {
  const q = [];
  for (let i = 0; i < 46; i++) q.push(r.a[i] === e.key[i] ? exPtOf(i + 1) : 0);
  const fa = [0, 1].map(i => exWordAuto(e.m.fa[i], e.m.fp[i], r.m.f[i])), sa = exWordAuto(e.m.sa, e.m.sp, r.m.s);
  const own = (au, v, s) => au < 2 && v >= 0 && mxNorm(s) ? v : au;
  q.push(own(fa[0], r.sc.f[0], r.m.f[0]), own(fa[1], r.sc.f[1], r.m.f[1]), ex49(e, r.m.m), own(sa, r.sc.s, r.m.s));
  const sec = {};
  EX_SEC.slice(0, 6).forEach(s => { let pt = 0, c = 0; for (let n = s.from; n <= s.to; n++) { pt += q[n - 1]; if (q[n - 1] >= exPtOf(n)) c++; } sec[s.k] = { pt, max: s.max, c, n: s.to - s.from + 1 }; });
  const auto = q.reduce((a, b) => a + b, 0);
  const tr = r.sc.t.every(x => x >= 0) ? (r.sc.t[0] + r.sc.t[1]) / 2 : null;
  const es = r.sc.e.every(x => x >= 0) ? Math.max(0, r.sc.e.reduce((a, b) => a + b, 0) - r.sc.w - r.sc.p) : null;
  return { q, fa, sa, sec, auto, tr, es, full: q.filter((x, i) => x >= exPtOf(i + 1)).length, total: tr != null && es != null ? auto + tr + es : null };
}
function exFinish(no, auto) {
  const e = EXM_BY.get(no), r = S.ex[no]; if (!e || !r || r.t1) return;
  trFlush();
  r.t1 = Math.min(Date.now(), r.t0 + EX_LIMIT * 1000); r.d = dayOf(r.t1); r.au = auto ? 1 : 0;
  const g = exGrade(e, r), n = exAnsN(r);
  if (n) { const k = dkey(r.d), rec = S.days[k] || (S.days[k] = { q: 0, c: 0, f: 0 }); rec.q += n; rec.c += g.full; }   // 交卷那天的答題數只算有作答的題目（混合題拿滿分才算答對）
  save();
}
// 超過時間還沒交卷的（例如作答到一半關掉網頁），打開網站時補交；正在作答的那一回由計時器處理
function exSweep() {
  for (const k in S.ex) {
    const r = S.ex[k];
    if (r.t1 || Date.now() - r.t0 < EX_LIMIT * 1000 || (OV === 'exam' && EXS && EXS.no === +k)) continue;
    exFinish(+k, true);
    toast(`${EXM_BY.get(+k).label}模擬考時間到，已自動交卷`);
  }
}

// ---------- 入口與列表 ----------
function exEntryHTML(g) {
  const run = exRunning(), mine = run && run.g === g ? run : null, n = g.list.length;
  return `<section class="ex-entry" aria-labelledby="exEntryT${g.id}">
    <div class="ex-entry-h"><span class="ex-ico">${ICON.exam}</span><div><h2 id="exEntryT${g.id}">${g.title}</h2><p>${mine ? `${mine.name}作答中・剩 ${Math.ceil(exLeft(S.ex[mine.no]) / 60)} 分鐘` : `已交卷 ${exDoneN(g.list)} / ${n} 回`}</p></div></div>
    <p>${g.intro(n)}</p>
    <div class="ex-pills">${g.pills.map(x => `<span>${x}</span>`).join('')}</div>
    ${mine ? `<div class="btn-row"><button class="btn primary" type="button" data-act="exOpen" data-no="${mine.no}">繼續作答：${mine.name}${ICON.right}</button><a class="btn" href="#${g.route}">看全部 ${n} 回</a></div>`
      : `<button class="btn primary" type="button" data-act="go" data-to="${g.route}">進入${g.title}${ICON.right}</button>`}
  </section>`;
}
function exRow(e, next) {
  const r = S.ex[e.no];
  let st, right = '';
  if (!r) { st = '還沒作答・100 分鐘'; if (next) right = '<span class="ex-next">下一回</span>'; }
  else if (!r.t1) { st = `作答中・剩 ${Math.ceil(exLeft(r) / 60)} 分鐘`; right = '<span class="ex-run">作答中</span>'; }
  else {
    const g = exGrade(e, r);
    st = `${md(r.d)} 交卷・${r.au ? '時間到自動交卷' : `用時 ${Math.ceil(exUsed(r) / 60)} 分鐘`}`;
    right = `<span class="ex-scr"><b>${g.total != null ? `${fmtPt(g.total)} 分` : `${fmtPt(g.auto)} / 72`}</b>${g.total == null ? '<small>非選待自評</small>' : ''}</span>`;
  }
  return `<button class="crow${next && !r ? ' ex-nx' : ''}" type="button" data-act="exOpen" data-no="${e.no}"><span class="no">${pad2(e.idx)}</span><span class="t"><b>${e.name}</b><small>${st}</small></span><span class="pc">${right}</span></button>`;
}
function vExam(g) {
  const run = exRunning(), nx = g.list.find(e => !S.ex[e.no]), n = g.list.length, news = g.id === 'news';
  return `<div><a class="back" href="#practice">${ICON.left}練習</a>
  <header class="top"><div><p class="eyebrow">${g.eyebrow}</p><h1>${g.title}</h1></div><div class="chip-count"><b>${exDoneN(g.list)}</b><span>/ ${n} 回已交卷</span></div></header></div>
  ${run ? `<div class="resume"><p>${run.g === g ? run.name : run.g.run + run.name}作答中・剩 ${Math.ceil(exLeft(S.ex[run.no]) / 60)} 分鐘</p><div class="btn-row" style="flex:none"><button class="btn small primary" type="button" data-act="exOpen" data-no="${run.no}">繼續作答</button></div></div>` : ''}
  <section class="card ex-about">
    <h2>${news ? '這幾回有什麼不一樣' : '和平常練習不一樣的地方'}</h2>
    ${news ? `<div class="ex-pt">${ICON.star}<p><b>閱讀測驗是時事題材</b>：每回三篇文章，都取材自 2025–2026 年的新聞事件。</p></div>
    <div class="ex-pt">${ICON.doc}<p><b>詞彙題避開近七年考過的字</b>：四個選項都不重複近七年學測、指考詞彙題出現過的字；其餘題目也都和模擬考區的 5 回不重複。</p></div>
    <div class="ex-pt">${ICON.clock}<p><b>作答方式和模擬考區相同</b>：計時 100 分鐘、中途不暫停，整份寫完才對答案；中譯英和作文交卷後自評。</p></div>`
    : `<div class="ex-pt">${ICON.clock}<p><b>計時 100 分鐘</b>：按下開始就計時，中途不暫停，離開網頁時間照算；時間到自動交卷。</p></div>
    <div class="ex-pt">${ICON.doc}<p><b>整份寫完才對答案</b>：作答時看不到對錯。不確定的題目可以先標記，交卷前在總覽檢查。</p></div>
    <div class="ex-pt">${ICON.pen}<p><b>非選擇題自己對</b>：中譯英和作文可以打字，也可以寫在紙上；交卷後對照參考答案和大考中心的評分原則自評。</p></div>`}
    <p class="ex-foot">配分：詞彙 10・綜合測驗 10・文意選填 10・篇章結構 8・閱讀測驗 24・混合題 10・中譯英 8・作文 20，共 100 分。這裡的題目不會出現在練習區。</p>
  </section>
  <section class="sec-block"><h2>全部 ${n} 回<span>每回 100 分鐘・滿分 100 分</span></h2>
    <div class="clist">${g.list.map(e => exRow(e, !run && e === nx)).join('')}</div></section>`;
}
function exStartSheet(no) {
  const e = EXM_BY.get(+no); if (!e) return;
  const run = exRunning();
  if (run && run.no !== e.no) {   // 一次只作答一回：另一回的計時還在跑，同時開兩回只會兩邊都寫不完
    openSheet(`<h2 id="sheetTitle">${run.label}還在作答中</h2>
      <p class="ex-sm">${run.label}的計時沒有停，還剩 ${Math.ceil(exLeft(S.ex[run.no]) / 60)} 分鐘。先把它寫完交卷（不想寫了可以在「總覽與交卷」裡放棄這次作答），再開始${e.label}。</p>
      <div class="btn-row"><button class="btn" type="button" data-act="closeSheet">先不要</button><button class="btn primary" type="button" data-act="exOpen" data-no="${run.no}">繼續作答${run.label}</button></div>`);
    return;
  }
  openSheet(`<h2 id="sheetTitle">開始${e.label}？</h2>
    <div class="ex-clock"><b class="num">100:00</b><span>按下開始就計時。中途不暫停，離開網頁時間照算，時間到自動交卷。</span></div>
    <div class="ex-tiles"><div><b>46 題</b><span>選擇題 62 分</span></div><div><b>4 題</b><span>混合題 10 分</span></div><div><b>3 題</b><span>非選擇題 28 分</span></div></div>
    <p class="muted ex-sm">中譯英和作文可以打在格子裡，也可以寫在紙上，交卷後再對照參考答案自評。建議準備紙筆，找一段不會被打斷的時間。</p>
    <div class="btn-row"><button class="btn" type="button" data-act="closeSheet">先不要</button><button class="btn primary" type="button" data-act="exStart" data-no="${e.no}">開始作答</button></div>`);
}
function exOpenNo(no) {
  const e = EXM_BY.get(+no); if (!e) return;
  exSweep();
  if (!S.ex[e.no]) return exStartSheet(e.no);
  openExam(e.no);
}
function exStart(no) {
  const e = EXM_BY.get(+no); if (!e) return;
  exSweep();
  const run = exRunning();
  if (run && run.no !== e.no) return exStartSheet(e.no);
  if (!S.ex[e.no]) { S.ex[e.no] = exFresh(Date.now()); save(); }
  closeSheet(); openExam(e.no, 'sec', 'v');
}

// ---------- 作答畫面 ----------
// EXS.view：sec 各大題（交卷後是詳解）、all 交卷前的總覽、res 成績；EXS.sec 是目前的大題；EXS.q 是底部面板正在選的題號
let EXS = null, exTimer = 0;
function openExam(no, view, sec) {
  const e = EXM_BY.get(+no), r = e && S.ex[e.no]; if (!r) return;
  EXS = { no: e.no, view: view || (r.t1 ? 'res' : 'sec'), sec: sec || 'v', q: -1 };
  openOverlay('exam');
  const qz = $('#quiz'); qz.classList.add('exam'); qz.style.setProperty('--qbar-h', `${$('.qbar').offsetHeight}px`);
  clearInterval(exTimer);
  if (!r.t1) { exTimer = setInterval(exTick, 1000); if (exLeft(r) <= 0) return exTick(); }
  renderEx(true);
}
function exTick() {
  if (OV !== 'exam' || !EXS) { clearInterval(exTimer); return; }
  const r = S.ex[EXS.no]; if (!r || r.t1) { clearInterval(exTimer); return; }
  const left = exLeft(r);
  if (left > 0) {
    exClock(left);
    if (left <= 300 && !EXS.w5) { EXS.w5 = 1; toast(`剩下 ${Math.ceil(left / 60)} 分鐘，時間到會自動交卷`); }   // 只提醒一次
    return;
  }
  clearInterval(exTimer);
  if (!$('#sheet').hidden) closeSheet();
  if (dlgDone) dlgDone(false);
  exFinish(EXS.no, true);
  toast('時間到，已自動交卷');
  EXS.view = 'res'; renderEx(true);
}
function exClock(left) {
  const el = $('#qscore'); if (!el) return;
  el.innerHTML = `<span class="ex-time${left <= 300 ? ' warn' : ''}" role="timer">${ICON.clock}<span class="sr">剩下</span><b>${fmtClock(left)}</b></span>`;
}
function exSecN(r, s) {
  if (s.k === 'w') return [[r.tr[0], r.tr[1], r.es].filter(x => x.trim()).length, 3];
  if (s.k === 'm') return [[r.m.f[0], r.m.f[1], r.m.m, r.m.s].filter(x => mxNorm(x)).length, 4];
  let n = 0; for (let i = s.from - 1; i < s.to; i++) if (r.a[i] >= 0) n++;
  return [n, s.to - s.from + 1];
}
function exTabLabel(r, s, g) {
  if (!g) { const [a, n] = exSecN(r, s); return `${s.name} ${a}/${n}`; }
  if (s.k === 'w') return g.tr != null && g.es != null ? `非選 ${fmtPt(g.tr + g.es)}/28` : '非選・自評';
  return `${s.name} ${g.sec[s.k].c}/${g.sec[s.k].n}`;
}
// 作答時只更新計數，不重畫整頁（才不會跳回頂端）
function exCounts() {
  if (!EXS) return;
  const r = S.ex[EXS.no]; if (!r || r.t1) return;
  const n = exAnsN(r);
  if (EXS.view === 'sec') $('#qprog').textContent = `已作答 ${n} / 50`;
  $('#qfill').style.width = `${n / 50 * 100}%`;
  EX_SEC.forEach(s => { const el = $('#extab-' + s.k); if (el) el.textContent = exTabLabel(r, s, null); });
}
function renderEx(top) {
  const e = EXM_BY.get(EXS.no), r = S.ex[e.no];
  if (!r) { closeOverlay(); return; }
  const g = r.t1 ? exGrade(e, r) : null;
  if (EXS.view === 'all' && g) EXS.view = 'res';
  if (EXS.view === 'res' && !g) EXS.view = 'sec';
  $('#qmode').textContent = `${e.label}・模擬考`;
  $('#qbody').innerHTML = EXS.view === 'res' ? exResultHTML(e, r, g) : EXS.view === 'all' ? exOverviewHTML(e, r) : exSectionHTML(e, r, g);
  if (g) {
    $('#qprog').textContent = EXS.view === 'res' ? '成績' : EXS.sec === 'w' ? '非選擇題自評' : '詳解';
    $('#qfill').style.width = '100%';
    $('#qscore').innerHTML = `<span class="num ex-sc-top">${fmtPt(g.auto)}<small> / 72</small></span>`;
  } else {
    $('#qprog').textContent = EXS.view === 'all' ? '作答總覽' : `已作答 ${exAnsN(r)} / 50`;
    $('#qfill').style.width = `${exAnsN(r) / 50 * 100}%`;
    exClock(exLeft(r));
  }
  // 上方的大題分頁可以左右捲：重畫之後把目前這一題型捲到看得到的位置
  const tabs = $('#qbody .ex-tabs'), cur = tabs && tabs.querySelector('[aria-selected="true"]');
  if (cur) tabs.scrollLeft = Math.max(0, cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2);
  if (top) $('#quiz').scrollTop = 0;
}
const exHead = (t, note, sc) => `<div class="ex-head"><h2 class="ex-h">${t}</h2>${sc ? `<span class="ex-hs num">得分 ${fmtPt(sc.pt)} / ${sc.max}</span>` : ''}</div>${note ? `<p class="ex-note">${note}</p>` : ''}`;
const exFlagBtn = (n, on) => `<button class="ex-flag" type="button" data-act="exFlag" data-n="${n}" aria-pressed="${on}" aria-label="標記第 ${n === 47 ? '47、48' : n} 題，待會再回來看">${ICON.flag}<span>${on ? '已標記' : '標記'}</span></button>`;
const exZh = (zh, title = '全文中譯') => `<details class="rd-more"><summary>${title}</summary><div class="rd-zh">${zh.map(x => `<p>${x}</p>`).join('')}</div></details>`;
function exResTag(e, r, n) {
  const pick = r.a[n - 1], k = e.key[n - 1];
  return pick === k ? '<b class="ok">答對</b>' : `<b class="no">${pick < 0 ? '沒作答' : `答錯（你選 ${EX_L[pick]}）`}・正解 (${EX_L[k]})</b>`;
}
// 一題一張卡：題號、標記按鈕（交卷後換成對錯），內容，交卷後加上詳解
function exCard(e, r, n, g, inner, exp) {
  const fl = !g && r.fl.includes(n);
  return `<section class="exq${fl ? ' fl' : ''}" id="exq${n}"><div class="exq-h"><span class="trn">${n}.</span>${g ? exResTag(e, r, n) : exFlagBtn(n, fl)}</div>${inner}${g && exp ? `<div class="rd-exp">${exp}</div>` : ''}</section>`;
}
function exOptsHTML(e, r, n, opts, g, one) {
  const pick = r.a[n - 1], key = { a: e.key[n - 1] };
  return `<div class="cz-opts${one ? ' one' : ''}">${opts.map((o, j) => `<button class="opt en${rdOptCls(!!g, key, pick, j)}" type="button" data-act="exPick" data-n="${n}" data-j="${j}" ${g ? 'disabled' : ''} aria-pressed="${pick === j}"><span class="key">${EX_L[j]}</span><span class="t">${o}</span></button>`).join('')}</div>`;
}
// 文章裡的空格：綜合測驗點了跳到那一題；文意選填、篇章結構點了從底部面板選
function exBlank(e, r, n, g) {
  const sec = exSecOf(n), pick = r.a[n - 1], k = e.key[n - 1], fl = !g && r.fl.includes(n);
  const opts = sec === 'c' ? e.c[Math.floor((n - 11) / 5)].q[(n - 11) % 5].o : sec === 'b' ? e.b.o : e.ps.o;
  const shown = g ? k : pick;
  const cls = (g ? (pick === k ? ' ok' : ' no') : pick >= 0 ? ' sel' : '') + (fl ? ' fl' : '');
  const lab = `第 ${n} 題${pick >= 0 ? `，已選 (${EX_L[pick]})` : '，尚未作答'}${fl ? '，已標記' : ''}`;
  if (sec === 'p') {
    const txt = shown >= 0 ? opts[shown] : '＿＿＿＿＿＿＿＿';
    return g ? `<span class="ps-b${cls}" id="exb${n}"><b>${n}</b>${txt}</span>`
      : `<span class="ps-b${cls}${pick < 0 ? ' empty' : ''}" id="exb${n}" role="button" tabindex="0" data-act="exAsk" data-n="${n}" aria-label="${lab}"><b>${n}</b>${txt}</span>`;
  }
  const txt = shown >= 0 ? opts[shown] : '＿＿＿';
  return g ? `<span class="cz-b${cls}" id="exb${n}"><b>${n}</b><span>${txt}</span></span>`
    : `<button type="button" class="cz-b${cls}" id="exb${n}" data-act="${sec === 'c' ? 'exJump' : 'exAsk'}" data-n="${n}" aria-label="${lab}"><b>${n}</b><span>${txt}</span></button>`;
}
const exPassage = (e, r, g, paras, cls) => `<article class="rd-text ${cls}">${paras.map(x => `<p>${x.replace(/\{(\d+)\}/g, (_, n) => exBlank(e, r, +n, g))}</p>`).join('')}</article>`;
const exWide = o => o.some(x => x.length > 14);

function exVocab(e, r, g) {
  return exHead('一、詞彙題（占 10 分）', '第 1 題至第 10 題，每題 1 分。', g && g.sec.v) + e.v.map((q, i) => {
    const n = i + 1, stem = g ? q.s.replace('____', `<mark>${q.o[e.key[i]]}</mark>`) : q.s.replace('____', '<span class="blank"><span class="sr">空格</span></span>');
    return exCard(e, r, n, g, `<p class="ex-stem">${stem}</p>${exOptsHTML(e, r, n, q.o, g, exWide(q.o))}`, `<p>${q.zh}</p><p class="rd-z">${q.oz}</p><p>${q.e}</p>`);
  }).join('');
}
function exCloze(e, r, g) {
  return exHead('二、綜合測驗（占 10 分）', `第 11 題至第 20 題，每題 1 分。${g ? '' : '選好的字會填進文章的空格；點空格可以跳到那一題。'}`, g && g.sec.c) + e.c.map((p, k) => {
    const base = 11 + k * 5;
    return `<p class="kicker">第 ${base} 至 ${base + 4} 題為題組${g ? `・${p.topic}` : ''}</p>${exPassage(e, r, g, p.p, 'cz-text')}
      ${p.q.map((q, j) => exCard(e, r, base + j, g, exOptsHTML(e, r, base + j, q.o, g, exWide(q.o)), `<p class="rd-z">${q.oz}</p><p>${q.e}</p>`)).join('')}${g ? exZh(p.zh) : ''}`;
  }).join('');
}
function exBank(e, r, g) {
  const b = e.b, ans = r.a.slice(20, 30);
  let h = exHead('三、文意選填（占 10 分）', `第 21 題至第 30 題，每題 1 分。${g ? '' : '點文章裡的空格，從 (A) 到 (J) 選出最適當的字詞；每個選項只用一次。'}`, g && g.sec.b)
    + `<p class="kicker">第 21 至 30 題為題組${g ? `・${b.topic}` : ''}</p>`;
  if (!g) h += `<div class="bk-bank" role="list" aria-label="選項">${b.o.map((o, j) => { const at = ans.indexOf(j); return `<span role="listitem" class="${at >= 0 ? 'used' : ''}"><b>(${EX_L[j]})</b><i>${o}</i>${at >= 0 ? `<em>第 ${21 + at} 題</em>` : ''}</span>`; }).join('')}</div>`;
  h += exPassage(e, r, g, b.p, 'cz-text');
  if (g) {
    h += b.e.map((x, i) => { const n = 21 + i, k = e.key[n - 1]; return exCard(e, r, n, g, `<p class="pk-w">(${EX_L[k]}) ${b.o[k]}</p>`, `<p>${x}</p>`); }).join('');
    if (b.tip) h += `<div class="ex-tip">${b.tip}</div>`;
    h += `<details class="rd-more"><summary>選項中譯</summary><div class="rd-zh"><p>${b.oz}</p></div></details>${exZh(b.zh)}`;
  }
  return h;
}
function exStruct(e, r, g) {
  const d = e.ps, ans = r.a.slice(30, 34);
  let h = exHead('四、篇章結構（占 8 分）', `第 31 題至第 34 題，每題 2 分。${g ? '' : '點文章裡的空格，從 (A) 到 (E) 選出最適當的句子，使篇章結構清晰、文意連貫完整；其中一個句子用不到。'}`, g && g.sec.p)
    + `<p class="kicker">第 31 至 34 題為題組${g ? `・${d.topic}` : ''}</p>`;
  if (!g) h += `<div class="ps-opts" role="list" aria-label="選項">${d.o.map((o, j) => { const at = ans.indexOf(j); return `<div role="listitem" class="ps-opt${at >= 0 ? ' used' : ''}"><span class="key">${EX_L[j]}</span><p>${o}${at >= 0 ? `<em>已填在第 ${31 + at} 題</em>` : ''}</p></div>`; }).join('')}</div>`;
  h += exPassage(e, r, g, d.p, 'ps-text');
  if (g) {
    h += d.e.map((x, i) => { const n = 31 + i; return exCard(e, r, n, g, `<p class="ps-sent">${d.o[e.key[n - 1]]}</p>`, `<p>${x}</p>`); }).join('');
    if (d.tip) h += `<div class="ex-tip">${d.tip}</div>`;
    h += `<details class="rd-more"><summary>選項中譯</summary><div class="rd-zh">${d.oz.map((x, j) => `<p>(${EX_L[j]}) ${x}</p>`).join('')}</div></details>${exZh(d.zh)}`;
  }
  return h;
}
function exRead(e, r, g) {
  let n = 35;
  return exHead('五、閱讀測驗（占 24 分）', '第 35 題至第 46 題，每題 2 分。', g && g.sec.r) + e.r.map(p => {
    const base = n;
    const qs = p.q.map(q => {
      const m = n++, pick = r.a[m - 1], key = { a: e.key[m - 1] };
      const opts = q.fig.length
        ? `<div class="rd-figs">${q.fig.map((f, j) => `<button class="rd-fig${rdOptCls(!!g, key, pick, j)}" type="button" data-act="exPick" data-n="${m}" data-j="${j}" ${g ? 'disabled' : ''} aria-pressed="${pick === j}" aria-label="選項 ${EX_L[j]}"><span class="key">${EX_L[j]}</span>${f}</button>`).join('')}</div>`
        : `<div class="opts">${q.o.map((o, j) => `<button class="opt en${rdOptCls(!!g, key, pick, j)}" type="button" data-act="exPick" data-n="${m}" data-j="${j}" ${g ? 'disabled' : ''} aria-pressed="${pick === j}"><span class="key">${EX_L[j]}</span><span class="t">${o}</span></button>`).join('')}</div>`;
      return exCard(e, r, m, g, `<p class="rd-stem"><span>${q.s}</span></p>${opts}`, `${q.z ? `<p class="rd-z">${q.z}</p>` : ''}<p>${q.e}</p>`);
    }).join('');
    return `<p class="kicker">第 ${base} 至 ${base + 3} 題為題組${g ? `・${rdTopic(p.topic)[0]}` : ''}</p><article class="rd-text">${p.p.map(x => `<p>${x}</p>`).join('')}</article>${qs}${g ? exZh(p.zh) : ''}`;
  }).join('');
}
// 47、48、50 對完答案後的說明；自動判定不是滿分時可以自己改分數
function exWordRes(e, r, g, i) {
  const n = i < 2 ? 47 + i : 50, s = i < 2 ? r.m.f[i] : r.m.s, au = i < 2 ? g.fa[i] : g.sa, pt = g.q[n - 1], wrote = !!mxNorm(s);
  const [ansH, exH] = e.m.si[i < 2 ? i : 3];
  const lab = pt >= 2 ? '答對' : pt === 1 ? '部分給分' : wrote ? '答錯' : '沒作答';
  let h = `<div class="rd-exp"><div class="rd-exp-h"><b class="${pt >= 2 ? 'ok' : pt ? 'part' : 'no'}">${n}. ${lab}・${pt} / 2 分</b></div><p>參考答案：${ansH}</p><p>${exH}</p>`;
  if (wrote && au < 2) h += `<div class="mx-self"><span>${au === 1 ? '自動判定為字形或拼字錯誤，得 1 分。' : '和參考答案不同，自動判定 0 分。'}閱卷原則是完全正確 2 分、字形或拼字錯誤 1 分、答錯 0 分；自動判定不一定準，可以自己改：</span>
    <div class="ex-chips">${[2, 1, 0].map(v => `<button type="button" data-act="exOwn" data-i="${i}" data-v="${v}" aria-pressed="${pt === v}">${v} 分</button>`).join('')}</div></div>`;
  return h + '</div>';
}
function exMix(e, r, g) {
  const m = e.m, a = r.m;
  let h = exHead('第貳部分、混合題（占 10 分）', '第 47 至 50 題為題組，每一子題的配分標在題號旁。', g && g.sec.m)
    + `<p class="kicker">第 47 至 50 題為題組${g ? `・${rdTopic(m.topic)[0]}` : ''}</p>`
    + `<div class="mx-intro">${m.intro.map(x => `<p>${x}</p>`).join('')}</div>`
    + (m.type === 'P' ? m.b.map(b => `<article class="rd-text mx-text"><h3>${esc(b.h)}</h3><p>${b.t}</p></article>`).join('')
      : `<div class="mx-posts">${m.b.map(b => `<div class="mx-post"><span class="key">${b.k}</span><div><h3>${esc(b.h)}</h3><p>${b.t}</p></div></div>`).join('')}</div>`);
  const fin = i => {
    const n = 47 + i;
    if (!g) return `<span class="mx-inw"><b>${n}</b><input class="mx-in" id="exf${i}" data-ex="f${i}" type="text" value="${esc(a.f[i])}" maxlength="40" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="第 ${n} 題"></span>`;
    const pt = g.q[n - 1];
    return `<span class="mx-ans ${pt >= 2 ? 'ok' : pt ? 'part' : 'no'}"><b>${n}</b>${mxNorm(a.f[i]) ? esc(a.f[i]) : '（沒填）'}</span>`;
  };
  const fl = n => !g && r.fl.includes(n);
  h += `<section class="exq mxq${fl(47) ? ' fl' : ''}" id="exq47"><div class="exq-h"><span class="trn">47–48</span><span class="rd-tag">填充題・4 分</span>${g ? '' : exFlagBtn(47, fl(47))}</div>
    <p class="ex-ins">${m.ins}</p><p class="mx-fill">${m.fill.replace(/__(47|48)__/g, (_, n) => fin(+n - 47))}</p>${g ? exWordRes(e, r, g, 0) + exWordRes(e, r, g, 1) : ''}</section>`;
  // 49 多選
  const sel = c => a.m.includes(c), right = c => m.ma.includes(c);
  const mcls = c => !g ? (sel(c) ? ' sel' : '') : right(c) ? (sel(c) ? ' ok' : ' miss') : sel(c) ? ' no' : ' dim';
  const p49 = g ? g.q[48] : 0;
  h += `<section class="exq mxq${fl(49) ? ' fl' : ''}" id="exq49"><div class="exq-h"><span class="trn">49.</span><span class="rd-tag">多選題・4 分</span>${g ? '' : exFlagBtn(49, fl(49))}</div>
    <p class="rd-stem"><span>${m.ms}</span></p>
    ${g ? '' : '<p class="ex-ins">至少有一個正確選項，可以複選。各選項獨立判定：全對得 4 分；答錯 k 個選項，得 (n−2k)/n 的分數（n 是選項數），低於零分以零分計。</p>'}
    ${m.mo.length ? `<div class="opts">${m.mo.map((o, j) => `<button class="opt en${mcls(e.mk[j])}" type="button" data-act="exMx" data-c="${e.mk[j]}" ${g ? 'disabled' : ''} aria-pressed="${sel(e.mk[j])}"><span class="key">${e.mk[j]}</span><span class="t">${o}</span></button>`).join('')}</div>`
      : `<div class="mx-letters">${m.b.map(b => `<button class="mx-l${mcls(b.k)}" type="button" data-act="exMx" data-c="${b.k}" ${g ? 'disabled' : ''} aria-pressed="${sel(b.k)}"><b>${b.k}</b>${esc(b.h)}</button>`).join('')}</div>`}
    ${g ? `<div class="rd-exp"><div class="rd-exp-h"><b class="${p49 >= 4 ? 'ok' : p49 > 0 ? 'part' : 'no'}">49. ${a.m ? `你選 ${a.m.split('').join('、')}` : '沒作答'}・${fmtPt(p49)} / 4 分</b></div><p>正解：${m.mkey}</p><p>${m.si[2][1]}</p>
      <p class="rd-z">綠色實線是選對的，綠色虛線是漏選的，紅色是選錯的。這題有 ${m.mn} 個選項，答錯 k 個選項得 (${m.mn}−2k)/${m.mn} × 4 分。</p></div>` : ''}</section>`;
  // 50 簡答
  h += `<section class="exq mxq${fl(50) ? ' fl' : ''}" id="exq50"><div class="exq-h"><span class="trn">50.</span><span class="rd-tag">簡答題・2 分</span>${g ? '' : exFlagBtn(50, fl(50))}</div>
    <p class="rd-stem"><span>${m.ss}</span></p>
    ${g ? `<div class="tr-mine"><span class="lab">你的答案</span><p class="en">${mxNorm(a.s) ? esc(a.s) : '（沒寫）'}</p></div>${exWordRes(e, r, g, 2)}`
      : `<input class="mx-short" id="exs" data-ex="s" type="text" value="${esc(a.s)}" maxlength="200" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="在這裡寫答案" aria-label="第 50 題的答案">`}</section>`;
  if (g) h += exZh(m.zh);
  return h;
}
function exWrite(e, r) {
  return exHead('第參部分、非選擇題（占 28 分）', '可以打在格子裡，也可以寫在紙上；交卷後對照參考答案和評分原則自評。', null)
    + `<h3 class="ex-h3">一、中譯英（占 8 分）</h3><p class="ex-note">依題號將以下中文句子譯成正確、通順、達意的英文。每題 4 分，共 8 分。</p>`
    + e.t.map((t, k) => `<div class="trq"><p class="trzh"><span class="trn">${k + 1}.</span>${t.zh}</p><textarea class="trin" data-ex="t${k}" rows="3" maxlength="2000" placeholder="在這裡寫英文（也可以寫在紙上）" autocapitalize="sentences" autocorrect="off" spellcheck="false" aria-label="中譯英第 ${k + 1} 題">${esc(r.tr[k])}</textarea></div>`).join('')
    + `<h3 class="ex-h3">二、英文作文（占 20 分）</h3><p class="ex-note">依提示寫一篇英文作文，文長至少 120 個單詞（words）。</p>
    <div class="ex-prompt"><b>提示</b>${e.es.prompt}</div><div class="ex-figs">${e.es.fig}</div>
    <textarea class="trin ex-essay" data-ex="es" rows="12" maxlength="6000" placeholder="在這裡寫作文（也可以寫在紙上）。換一段請按換行。" autocapitalize="sentences" autocorrect="off" spellcheck="false" aria-label="英文作文">${esc(r.es)}</textarea>
    <p class="ex-wc" id="exwc" aria-live="polite">${exWcText(r.es)}</p>`;
}
// 作文評分指標：大考中心 115 學年度學測英文作文評分原則（表一），每項分優（5–4）、可（3）、差（2–1）、劣（0）
const EX_RUB = [
  ['內容', ['主題（句）清楚切題，並有具體、完整的相關細節支持。', '主題不夠清楚或突顯，部分相關敘述發展不全。', '主題不明，大部分相關敘述發展不全或與主題無關。', '幾乎沒有內容或文意難辨。']],
  ['組織', ['重點分明，有開頭、發展、結尾，前後連貫，轉承語使用得當。', '重點安排不妥，前後發展比例與轉承語使用欠妥。', '重點不明、前後連貫性差。', '毫無重點、前後不連貫。']],
  ['文法、句構', ['文法、格式、標點幾乎無誤，文句結構富變化。', '文法、格式、標點偶有錯誤，但不影響文意表達。', '文法、格式、標點錯誤多，明顯影響文意表達。', '文法、格式、標點幾乎全錯，嚴重影響文意表達。']],
  ['字彙、拼字', ['用字精確、得宜，拼字、大小寫幾乎無誤。', '字詞單調、重複，用字偶有不當，拼字、大小寫偶有錯誤，但不影響文意表達。', '用字、拼字、大小寫錯誤多，明顯影響文意表達。', '用字、拼字幾乎全錯，嚴重影響文意表達。']],
];
const EX_LV = ['優', '可', '差', '劣'], EX_LVP = ['5–4 分', '3 分', '2–1 分', '0 分'];
const exLvOf = v => v >= 4 ? 0 : v === 3 ? 1 : v >= 1 ? 2 : 3;
function exSelf(e, r, g) {
  const sc = r.sc, typed = !!r.es.trim(), wc = exWords(r.es), pc = exParas(r.es);
  let h = exHead('第參部分、非選擇題自評', '對照參考答案和大考中心的評分原則自己打分數；之後隨時可以回來改。', null)
    + `<section class="card"><div class="sec-h"><h2>中譯英怎麼扣分</h2></div><ul class="tr-rules"><li>每題 4 分，每個錯誤扣 0.5 分，扣完為止。</li><li>相同的拼字錯誤或文法錯誤只扣一次。</li><li>句首沒有大寫、標點符號不妥，各扣 0.5 分，只扣一次。</li><li>和參考譯文寫法不同，只要文法正確、意思完整也可以得分。</li></ul><p class="src" style="margin-top:8px">依據：大考中心 115 學年度學測英文非選擇題評分原則</p></section>`;
  h += e.t.map((x, k) => { const v = sc.t[k]; return `<section class="card ex-self" id="exw${k}">
    <div class="ex-self-h"><b>中譯英 第 ${k + 1} 題</b><span class="num">${v >= 0 ? `${fmtPt(v / 2)} / 4 分` : '還沒自評'}</span></div>
    <p class="trzh">${x.zh}</p>
    <div class="tr-mine"><span class="lab">你的答案</span>${r.tr[k].trim() ? `<p class="en">${esc(r.tr[k])}</p>` : '<p class="muted">沒有打字。請拿出寫在紙上的答案對照。</p>'}</div>
    <div class="tr-ref"><span class="lab">參考譯文（斜線兩邊都可以；括號裡是可省略的字或另一種寫法）</span><p class="en ex-ref">${x.ref}</p></div>
    <div class="ex-pts"><span class="lab">評分重點</span>${x.pts}</div>
    <div><span class="lab">這題我得到</span><div class="ex-chips">${[8, 7, 6, 5, 4, 3, 2, 1, 0].map(hv => `<button type="button" data-act="exScore" data-k="t${k}" data-v="${hv}" aria-pressed="${v === hv}" aria-label="${fmtPt(hv / 2)} 分">${fmtPt(hv / 2)}</button>`).join('')}</div></div>
  </section>`; }).join('')
    + aiBox('xt', r.tr.some(x => x.trim()), '中譯英', '交卷時中譯英沒有打字，無法交給 AI 批改。寫在紙上的，可以自己打進 ChatGPT 請它批改。');
  h += `<section class="card ex-self" id="exw2">
    <div class="ex-self-h"><b>英文作文</b><span class="num">${g.es != null ? `${fmtPt(g.es)} / 20 分` : '還沒自評'}</span></div>
    <details class="rd-more"><summary>題目與圖片</summary><div class="ex-prompt">${e.es.prompt}</div><div class="ex-figs">${e.es.fig}</div></details>
    <div class="tr-mine"><span class="lab">你的作文${typed ? `・約 ${wc} 個單詞・${pc} 段` : ''}</span>${typed ? `<p class="en">${esc(r.es)}</p>` : '<p class="muted">沒有打字。請拿出寫在紙上的作文對照。</p>'}</div>
    ${aiBox('xe', typed, '作文', '交卷時作文沒有打字，無法交給 AI 批改。寫在紙上的，可以自己打進 ChatGPT 請它批改。')}
    <p class="ex-note" style="margin-top:0">四項各 0–5 分，加起來就是作文分數（滿分 20 分）。</p>
    ${EX_RUB.map(([nm, d], i) => { const v = sc.e[i], lv = v >= 0 ? exLvOf(v) : 0; return `<div class="ex-rub"><div class="ex-rub-h"><b>${nm}</b><span class="num">${v >= 0 ? `${v} 分` : '還沒選'}</span></div>
      <p><em>${EX_LV[lv]}（${EX_LVP[lv]}）</em>${d[lv]}</p>
      <div class="ex-chips">${[5, 4, 3, 2, 1, 0].map(x => `<button type="button" data-act="exScore" data-k="e${i}" data-v="${x}" aria-pressed="${v === x}" aria-label="${nm} ${x} 分">${x}</button>`).join('')}</div></div>`; }).join('')}
    <div class="ex-ded">
      <button class="ex-tog" type="button" data-act="exScore" data-k="w" data-v="1" aria-pressed="${!!sc.w}"><span><b>字數明顯不足</b><small>${typed ? `你打了約 ${wc} 個單詞；` : ''}題目要求至少 120 個單詞</small></span><em>扣 1 分</em></button>
      <button class="ex-tog" type="button" data-act="exScore" data-k="p" data-v="1" aria-pressed="${!!sc.p}"><span><b>沒有分段</b><small>${typed ? `你的作文有 ${pc} 段；` : ''}題目要求文分兩段</small></span><em>扣 1 分</em></button>
    </div>
    <div class="mx-self"><span>空白、完全文不對題或離題、完全抄襲選文、文句完全錯誤或文字不足成句，以 0 分計。</span><button class="btn small" type="button" data-act="exScore" data-k="z" data-v="0">整篇記 0 分</button></div>
    <details class="rd-more"><summary>審題、範文與寫作重點</summary><div class="exs">${e.es.sol}</div></details>
    <p class="src">評分指標：大考中心 115 學年度學測英文作文評分原則；字數明顯不足、未分段，各扣總分 1 分。</p>
  </section>`;
  return h;
}
function exSectionHTML(e, r, g) {
  const k = EXS.sec, i = Math.max(0, EX_SEC.findIndex(s => s.k === k)), prev = EX_SEC[i - 1], next = EX_SEC[i + 1];
  const tabs = `<div class="ex-tabs" role="tablist" aria-label="大題">${EX_SEC.map(s => `<button class="chip" type="button" role="tab" id="extab-${s.k}" data-act="exSec" data-k="${s.k}" aria-selected="${s.k === k}" aria-pressed="${s.k === k}">${exTabLabel(r, s, g)}</button>`).join('')}</div>`;
  const body = ({ v: exVocab, c: exCloze, b: exBank, p: exStruct, r: exRead, m: exMix, w: g ? exSelf : exWrite })[EX_SEC[i].k](e, r, g);
  // 按鈕文字放在 .ex-bt 裡，太窄時用省略號；字體特大或螢幕很窄時，CSS 會拿掉「下一大題：」和前面的小圖示
  const home = g ? `<button class="btn" type="button" data-act="exView" data-v="res">${ICON.left}<span class="ex-bt">成績</span></button>` : `<button class="btn" type="button" data-act="exView" data-v="all">${ICON.grid}<span class="ex-bt">總覽與交卷</span></button>`;
  const left = next ? home : `<button class="btn" type="button" data-act="exSec" data-k="${prev.k}">${ICON.left}<span class="ex-bt">上一大題</span></button>`;
  const right = next ? `<button class="btn primary" type="button" data-act="exSec" data-k="${next.k}" aria-label="下一大題：${next.title}"><span class="ex-bt"><span class="ex-bp">下一大題：</span>${next.title}</span>${ICON.right}</button>`
    : g ? '<button class="btn primary" type="button" data-act="exView" data-v="res"><span class="ex-bt">看成績</span></button>' : `<button class="btn primary" type="button" data-act="exView" data-v="all">${ICON.grid}<span class="ex-bt">總覽與交卷</span></button>`;
  const sum = g && k === 'w' ? `<p class="ex-bar-sum num">中譯英 ${g.tr != null ? fmtPt(g.tr) : '—'} / 8・作文 ${g.es != null ? fmtPt(g.es) : '—'} / 20${g.total != null ? `・總分 ${fmtPt(g.total)} / 100` : ''}</p>` : '';
  return `${tabs}${body}<div class="ex-bar">${sum}<div class="ex-bar-btns">${left}${right}</div></div>`;
}
function exOverviewHTML(e, r) {
  const blank = [];
  for (let n = 1; n <= 46; n++) if (r.a[n - 1] < 0) blank.push(n);
  [r.m.f[0], r.m.f[1], r.m.m, r.m.s].forEach((x, i) => { if (!mxNorm(x)) blank.push(47 + i); });
  const st = n => r.fl.includes(n) ? 'flag' : blank.includes(n) ? 'blank' : 'done';
  const cell = n => `<button type="button" class="${st(n)}" data-act="exGo" data-n="${n}" aria-label="第 ${n} 題，${{ flag: '已標記', blank: '沒作答', done: '已作答' }[st(n)]}">${n}</button>`;
  const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const list = ns => ns.length > 12 ? `${ns.slice(0, 12).join('、')} 等 ${ns.length} 題` : `${ns.join('、')} 題`;
  const nw = [['中譯英 第 1 題', r.tr[0], 0], ['中譯英 第 2 題', r.tr[1], 0], ['英文作文', r.es, 1]];
  return `<section class="ex-warn${blank.length ? '' : ' ok'}">${blank.length ? `<b>還有 ${blank.length} 題沒作答：第 ${list(blank)}</b>` : '<b>選擇題和混合題都作答了</b>'}${r.fl.length ? `<span>標記了 ${r.fl.length} 題要再看：第 ${list(r.fl)}</span>` : ''}</section>
  <div class="ex-legend"><span><i class="lg-done"></i>已作答</span><span><i class="lg-blank"></i>沒作答</span><span><i class="lg-flag"></i>已標記</span></div>
  <section class="card"><div class="sec-h"><h2>選擇題 1–46</h2><span class="muted num">${46 - blank.filter(n => n <= 46).length} / 46</span></div><div class="ex-grid">${rng(1, 46).map(cell).join('')}</div></section>
  <section class="card"><div class="sec-h"><h2>混合題 47–50</h2><span class="muted num">${4 - blank.filter(n => n > 46).length} / 4</span></div><div class="ex-grid">${rng(47, 50).map(cell).join('')}</div></section>
  <section class="card"><div class="sec-h"><h2>非選擇題</h2><span class="muted">交卷後自評</span></div><div class="kv">${nw.map(([nm, s, ess]) => `<div><span>${nm}</span><b class="${s.trim() ? '' : 'muted'}">${s.trim() ? (ess ? `已打字・約 ${exWords(s)} 個單詞` : '已打字') : '沒打字（寫在紙上也可以）'}</b></div>`).join('')}</div></section>
  <div class="btn-row"><button class="btn small ghost" type="button" data-act="exAbandon">放棄這次作答</button></div>
  <div class="ex-bar"><p>交卷後就不能再改答案；時間到會自動交卷。</p><div class="ex-bar-btns"><button class="btn" type="button" data-act="exView" data-v="sec">${ICON.left}回去作答</button><button class="btn primary" type="button" data-act="exSubmit">交卷</button></div></div>`;
}
function exResultHTML(e, r, g) {
  const used = exUsed(r), done = g.total != null;
  const blankN = r.a.filter(x => x < 0).length + [r.m.f[0], r.m.f[1], r.m.m, r.m.s].filter(x => !mxNorm(x)).length;
  const wrong = g.q.filter((x, i) => x < exPtOf(i + 1)).length;
  const rows = [...EX_SEC.slice(0, 6).map(s => [s.title, g.sec[s.k].pt, s.max]), ...(g.tr != null ? [['中譯英', g.tr, 8]] : []), ...(g.es != null ? [['英文作文', g.es, 20]] : [])];
  const row = ([nm, pt, max]) => { const p = Math.round(pt / max * 100), cls = p < 60 ? ' lo' : p < 80 ? ' mid' : ' hi';
    return `<div class="wk-row${cls}"><span class="wk-n">${nm}</span><span class="wk-c num">${fmtPt(pt)} / ${max}</span><b class="wk-p num">${p}%</b><span class="wk-go"></span><span class="wk-bar" aria-hidden="true"><i style="width:${p}%"></i></span></div>`; };
  const cell = n => { const pt = g.q[n - 1], st = pt >= exPtOf(n) ? 'ok' : pt > 0 ? 'part' : 'no';
    return `<button type="button" class="${st}" data-act="exGo" data-n="${n}" aria-label="第 ${n} 題，${{ ok: '答對', part: '部分給分', no: '答錯或沒作答' }[st]}，看詳解">${n}</button>`; };
  return `<p class="kicker">${md(r.d)} 交卷・用時 ${Math.floor(used / 60)} 分 ${pad2(used % 60)} 秒${r.au ? '（時間到自動交卷）' : ''}</p>
  <section class="ex-sc">
    <div class="ex-sc-a"><span class="lab">選擇＋混合題</span><div class="ex-big num">${fmtPt(g.auto)}<small>/ 72</small></div><span class="lab2">交卷後自動計分</span></div>
    <div class="ex-selfbox">${g.tr != null && g.es != null ? `<span class="lab">非選擇題</span><div class="ex-big sm num">${fmtPt(g.tr + g.es)}<small>/ 28</small></div><span>中譯英 ${fmtPt(g.tr)}・作文 ${fmtPt(g.es)}</span>`
      : `<span class="lab">非選擇題 28 分</span><span>${g.tr != null || g.es != null ? '還有一部分沒自評' : '中譯英、作文待自評'}</span><button class="btn small" type="button" data-act="exSec" data-k="w">去自評${ICON.right}</button>`}</div>
    ${done ? `<div class="ex-sum"><span>總分</span><b class="num">${fmtPt(g.total)}</b><small>/ 100</small></div>` : ''}
    <p class="ex-sc-note">這是原始分數，不換算級分：級分的級距每年不同，是用當年成績前 1% 考生的平均分數算出來的。</p>
  </section>
  <section class="card"><div class="sec-h"><h2>各大題得分</h2><span class="muted">答對率低於六成是紅色</span></div><div class="wk"><div class="wk-m">${rows.map(row).join('')}</div></div></section>
  <section class="card"><div class="sec-h"><h2>各題對錯</h2><span class="muted num">答錯 ${wrong} 題${blankN ? `（含沒作答 ${blankN} 題）` : ''}</span></div>
    <div class="ex-grid">${Array.from({ length: 50 }, (_, i) => cell(i + 1)).join('')}</div>
    <div class="ex-legend" style="margin-top:12px"><span><i class="lg-ok"></i>答對</span><span><i class="lg-part"></i>部分給分</span><span><i class="lg-no"></i>答錯或沒作答</span></div>
    <p class="wk-note">點題號看那一題的詳解。</p></section>
  <div class="btn-row"><button class="btn" type="button" data-act="exCopy">複製成績</button><button class="btn" type="button" data-act="exRedo">重新作答</button></div>
  <div class="ex-bar"><div class="ex-bar-btns even"><button class="btn" type="button" data-act="exSec" data-k="v">看詳解</button><button class="btn primary" type="button" data-act="exSec" data-k="w">${done ? '非選擇題自評' : '自評非選擇題'}</button></div></div>`;
}

// ---------- 作答動作 ----------
const exCur = () => { if (OV !== 'exam' || !EXS) return null; const e = EXM_BY.get(EXS.no), r = S.ex[EXS.no]; return e && r ? { e, r } : null; };
function exPick(n, j) {
  const c = exCur(); if (!c || c.r.t1 || !(n >= 1 && n <= 46) || (n >= 21 && n <= 34) || !(j >= 0 && j < exOptN(n))) return;
  const r = c.r, i = n - 1;
  r.a[i] = r.a[i] === j ? -1 : j; save();
  $$(`#exq${n} [data-act="exPick"]`).forEach(b => { const on = +b.dataset.j === r.a[i]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
  const bl = $('#exb' + n); if (bl) bl.outerHTML = exBlank(c.e, r, n, null);
  exCounts();
}
function exJump(n) { const el = $('#exq' + n); if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
// 文意選填、篇章結構：點空格從底部面板選答案；面板會蓋住文章，所以把空格所在的句子（篇章結構是前後句）一起帶上去
function exAsk(n) {
  const c = exCur(); if (!c || c.r.t1 || !(n >= 21 && n <= 34)) return;
  const { e, r } = c, isB = n <= 30, d = isB ? e.b : e.ps, base = isB ? 21 : 31, ans = r.a.slice(base - 1, isB ? 30 : 34);
  EXS.q = n;
  const tag = `{${n}}`, par = d.p.find(x => x.includes(tag)) || '';
  const fillIn = s => s.replace(/\{(\d+)\}/g, (_, m) => +m === n ? `<mark>（${m}）＿＿＿</mark>` : ans[m - base] >= 0 ? `<u>${d.o[ans[m - base]]}</u>` : `（${m}）＿＿＿`);
  let ctx;
  if (isB) ctx = `<p class="bk-ctx">${fillIn(pkSents(par).find(s => s.includes(tag)) || par)}</p>`;
  else {
    const at = par.indexOf(tag), before = pkSents(par.slice(0, at)).pop(), after = pkSents(par.slice(at + tag.length))[0];
    ctx = `<div class="bk-ctx ps-ctx"><p><span class="lab">前一句</span>${before ? fillIn(before) : '（這一格在段落開頭）'}</p><p><mark>（${n}）＿＿＿＿＿＿</mark></p><p><span class="lab">後一句</span>${after ? fillIn(after) : '（這一格在段落結尾）'}</p></div>`;
  }
  const opts = d.o.map((o, j) => { const at = ans.indexOf(j);
    return `<button class="opt en${r.a[n - 1] === j ? ' sel' : at >= 0 ? ' used' : ''}" type="button" data-act="exChoose" data-j="${j}" aria-pressed="${r.a[n - 1] === j}"><span class="key">${EX_L[j]}</span><span class="t">${o}${at >= 0 && base + at !== n ? `<small>已填在第 ${base + at} 題</small>` : ''}</span></button>`; }).join('');
  openSheet(`<h2 id="sheetTitle">第 ${n} 題</h2>${ctx}<div class="${isB ? 'bk-pick' : 'ps-pick'}">${opts}</div>
    <div class="ex-sheet-row">${r.a[n - 1] >= 0 ? '<button class="btn small" type="button" data-act="exClear">清除這一格</button>' : '<span></span>'}${exFlagBtn(n, r.fl.includes(n))}</div>`);
}
function exChoose(j) {
  const c = exCur(); if (!c || c.r.t1 || EXS.q < 21 || EXS.q > 34) return;
  const r = c.r, n = EXS.q, isB = n <= 30, base = isB ? 21 : 31, end = isB ? 30 : 34, i = n - 1;
  if (!(j >= 0 && j < (isB ? 10 : 5)) || r.a[i] === j) r.a[i] = -1;
  else { for (let x = base - 1; x < end; x++) if (r.a[x] === j) r.a[x] = -1; r.a[i] = j; }   // 每個選項只能用在一格
  save(); closeSheet(); renderEx(false);
  const el = $('#exb' + n); if (el) el.scrollIntoView({ block: 'nearest' });
}
function exFlag(n) {
  const c = exCur(); if (!c || c.r.t1 || !(n >= 1 && n <= 50)) return;
  const r = c.r, on = !r.fl.includes(n), ns = n === 47 ? [47, 48] : [n];   // 47、48 在同一張卡，一起標記
  ns.forEach(x => { const i = r.fl.indexOf(x); if (on && i < 0) r.fl.push(x); if (!on && i >= 0) r.fl.splice(i, 1); });
  r.fl.sort((a, b) => a - b); save();
  const card = $('#exq' + n); if (card) card.classList.toggle('fl', on);
  $$(`[data-act="exFlag"][data-n="${n}"]`).forEach(b => { b.setAttribute('aria-pressed', on); const s = b.querySelector('span'); if (s) s.textContent = on ? '已標記' : '標記'; });
  const bl = $('#exb' + n); if (bl) bl.outerHTML = exBlank(c.e, r, n, null);
}
function exMxPick(ch) {
  const c = exCur(); if (!c || c.r.t1 || typeof ch !== 'string' || ch.length !== 1 || !c.e.mk.includes(ch)) return;
  const r = c.r, set = new Set(r.m.m.split('').filter(Boolean));
  if (set.has(ch)) set.delete(ch); else set.add(ch);
  r.m.m = [...set].sort().join(''); save();
  $$('#exq49 [data-act="exMx"]').forEach(b => { const on = r.m.m.includes(b.dataset.c); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
  exCounts();
}
function exInput(el) {
  const c = exCur(); if (!c || c.r.t1) return;
  const r = c.r, k = el.dataset.ex, v = el.value;
  if (k === 'f0' || k === 'f1') r.m.f[+k[1]] = v.slice(0, 40);
  else if (k === 's') r.m.s = v.slice(0, 200);
  else if (k === 't0' || k === 't1') r.tr[+k[1]] = v.slice(0, 2000);
  else if (k === 'es') { r.es = v.slice(0, 6000); const w = $('#exwc'); if (w) w.textContent = exWcText(r.es); }
  else return;
  clearTimeout(trSaveT); trSaveT = setTimeout(() => { trSaveT = 0; save(); }, 400);
  exCounts();
}
function exGo(n) {
  if (!exCur() || !(n >= 1 && n <= 50)) return;
  trFlush();
  const done = !!S.ex[EXS.no].t1;
  EXS.view = 'sec'; EXS.sec = exSecOf(n); renderEx(true);
  const id = n === 48 ? 'exq47' : !done && n >= 21 && n <= 34 ? 'exb' + n : 'exq' + n;
  setTimeout(() => { const el = $('#' + id); if (el) el.scrollIntoView({ block: id.startsWith('exb') ? 'center' : 'start' }); }, 30);
}
async function exSubmit() {
  const c = exCur(); if (!c || c.r.t1) return;
  trFlush();
  const no = EXS.no, left = 50 - exAnsN(c.r);
  if (!await ask(left ? `還有 ${left} 題沒作答，確定交卷？\n交卷後就不能再改答案。` : '確定交卷？交卷後就不能再改答案。', '交卷', '再檢查')) return;
  if (!EXS || EXS.no !== no || OV !== 'exam' || !S.ex[no] || S.ex[no].t1) return;   // 對話框開著的時候時間到了，或已經離開
  exFinish(no, false); clearInterval(exTimer);
  EXS.view = 'res'; renderEx(true);
}
async function exAbandon() {
  const c = exCur(); if (!c || c.r.t1) return;
  const no = EXS.no;
  if (!await ask(`放棄這次作答？\n已經作答的內容會清掉，${c.e.label}回到還沒作答。`, '放棄', '繼續作答')) return;
  if (!S.ex[no] || S.ex[no].t1) return;
  delete S.ex[no]; save(); closeOverlay(); go(c.e.g.route);
}
async function exRedo() {
  const c = exCur(); if (!c || !c.r.t1) return;
  const no = EXS.no;
  if (!await ask(`重新作答${c.e.label}？\n這一回的作答、分數和自評都會清掉。`, '重新作答', '取消')) return;
  delete S.ex[no]; save(); closeOverlay(); go(c.e.g.route); exStartSheet(no);
}
function exCopy() {
  const c = exCur(); if (!c || !c.r.t1) return;
  const g = exGrade(c.e, c.r);
  copyText(`學測英文復興計劃｜${c.e.g.run}${c.e.name}：選擇＋混合題 ${fmtPt(g.auto)} / 72${g.total != null ? `，非選擇題自評 ${fmtPt(g.tr + g.es)} / 28，總分 ${fmtPt(g.total)} / 100` : ''}`, '已複製成績');
}
// 交卷後的自評與自己改分數：改完重畫，焦點留在剛按的按鈕上
function exRefocus(sel) { const b = $(sel); if (b) b.focus({ preventScroll: true }); }
function exScoreSet(k, v) {
  const c = exCur(); if (!c || !c.r.t1) return;
  const sc = c.r.sc;
  if (/^t[01]$/.test(k) && v >= 0 && v <= 8) sc.t[+k[1]] = v;
  else if (/^e[0-3]$/.test(k) && v >= 0 && v <= 5) sc.e[+k[1]] = v;
  else if (k === 'w' || k === 'p') sc[k] = sc[k] ? 0 : 1;
  else if (k === 'z') { sc.e = [0, 0, 0, 0]; sc.w = 0; sc.p = 0; }   // 沒寫或完全離題：整篇 0 分
  else return;
  save(); renderEx(false); exRefocus(`[data-act="exScore"][data-k="${k}"][data-v="${v}"]`);
}
function exOwnSet(i, v) {
  const c = exCur(); if (!c || !c.r.t1 || !(v >= 0 && v <= 2)) return;
  if (i === 0 || i === 1) c.r.sc.f[i] = v; else if (i === 2) c.r.sc.s = v; else return;
  save(); renderEx(false); exRefocus(`[data-act="exOwn"][data-i="${i}"][data-v="${v}"]`);
}

/* ================= 題組弱點分析 ================= */
// 不另外存資料：用已經存下來的作答（S.cz / S.bk / S.ps / S.rd / S.mx）和每題的標籤現算，所以之前做過的題組也算得進去。
// 重做某一篇會清掉那一篇的作答，統計以最後一次對答案為準。
const WEAK_MIN = 5;   // 一類至少作答幾題才列出正確率
// 原始標籤很細（閱讀有四十多種），of() 把它們併成幾大類；新增標籤時 build.py 會提醒有沒有對不上的
const WEAK = {
  cloze: { name: CZ_MODE.name, short: '綜合', unit: '題', groups: ['字義', '片語', '文法', '連接詞與轉承語', '介系詞', '上下文'],
    of: t => /^字義/.test(t) ? '字義' : /^片語/.test(t) ? '片語' : /^文法/.test(t) ? '文法' : /^(連接詞|轉承語)/.test(t) ? '連接詞與轉承語' : /^介系詞/.test(t) ? '介系詞' : /^上下文/.test(t) ? '上下文' : '其他' },
  bank: { name: BK_MODE.name, short: '選填', unit: '格', groups: ['名詞', '動詞', '形容詞與副詞', '分詞與動名詞', '片語'],
    of: t => /片語/.test(t) ? '片語' : /分詞|動名詞/.test(t) ? '分詞與動名詞' : /形容詞|副詞/.test(t) ? '形容詞與副詞' : /名詞/.test(t) ? '名詞' : /動詞/.test(t) ? '動詞' : '其他' },
  struct: { name: PS_MODE.name, short: '篇章', unit: '格', groups: ['篇章結構'], of: () => '篇章結構' },
  read: { name: RD_MODE.name, short: '閱讀', unit: '題', groups: ['主旨與標題', '細節', '細節（NOT 題）', '細節（原因）', '推論', '圖片題', '字義與指涉', '寫作目的與結構'],
    of: t => { const b = t.split('（')[0];
      return b === '主旨' || b === '標題' ? '主旨與標題'
        : b === '細節' ? (/NOT/.test(t) ? '細節（NOT 題）' : /原因|主因|因果/.test(t) ? '細節（原因）' : '細節')
        : b === '圖片題' ? '圖片題'
        : /^(字義|片語)/.test(b) || b === '指涉' ? '字義與指涉'
        : /推論$/.test(b) ? '推論'
        : /^(寫作|段落|篇章|作者)/.test(b) ? '寫作目的與結構' : '其他'; } },
  mixed: { name: MX_MODE.name, short: '混合', unit: '題', groups: ['填充', '多選', '簡答'], of: t => t },
};
const WEAK_ORDER = ['cloze', 'bank', 'struct', 'read', 'mixed'];   // 和考卷的順序一樣
const WEAK_CARD = ['cloze', 'bank', 'read', 'mixed'];              // 篇章結構沒有分類標籤，只列進答錯清單
// 每一題一筆：m 模式、g 分類、t 原始標籤、ok 有沒有答對、day 對答案那天、no/pi/i 第幾回、第幾篇、第幾題（混合題 i：0–1 填充、2 多選、3 簡答）
function wkItems() {
  const out = [];
  const pass = (m, st, BY) => {
    for (const k in st.d) {
      const [no, pi] = k.split('-').map(Number), r = BY.get(no), p = r && r.p[pi - 1], a = st.a[k];
      if (!p || !Array.isArray(a)) continue;
      p.q.forEach((q, i) => out.push({ m, g: WEAK[m].of(q.t), t: q.t, ok: a[i] === q.a, day: st.d[k][0], no, pi, i }));
    }
  };
  pass('cloze', S.cz, CZ_BY);
  for (const k in S.bk.d) {
    const r = BK_BY.get(+k), a = S.bk.a[k]; if (!r || !Array.isArray(a)) continue;
    r.q.forEach((q, i) => out.push({ m: 'bank', g: WEAK.bank.of(q.pos), t: q.pos, ok: a[i] === q.a, day: S.bk.d[k][0], no: r.no, pi: 0, i }));
  }
  for (const k in S.ps.d) {
    const r = PS_BY.get(+k), a = S.ps.a[k]; if (!r || !Array.isArray(a)) continue;
    r.a.forEach((x, i) => out.push({ m: 'struct', g: '篇章結構', t: '', ok: a[i] === x, day: S.ps.d[k][0], no: r.no, pi: 0, i }));
  }
  pass('read', S.rd, RD_BY);
  for (const k in S.mx.d) {
    const r = MX_BY.get(+k), a = S.mx.a[k], d = S.mx.d[k]; if (!r || !a) continue;
    const g = mxGrade(r, a), it = (t, ok, i) => out.push({ m: 'mixed', g: t, t, ok: !!ok, day: d[0], no: r.no, pi: 0, i });
    it('填充', g.f[0], 0); it('填充', g.f[1], 1); it('多選', g.m, 2); it('簡答', g.s || d[2], 3);
  }
  return out;
}
// 一個模式的統計：rows 先列題數夠的（答對率低的在前），題數不夠的排後面；weak 是答對率最低、而且不到八成的那一類
function wkStats(items, m) {
  const by = {}; let n = 0, c = 0;
  items.forEach(x => { if (x.m !== m) return; const r = by[x.g] || (by[x.g] = { g: x.g, n: 0, c: 0 }); r.n++; n++; if (x.ok) { r.c++; c++; } });
  const ord = g => { const i = WEAK[m].groups.indexOf(g); return i < 0 ? 99 : i; };
  const rows = Object.values(by).map(r => ({ g: r.g, n: r.n, c: r.c, few: r.n < WEAK_MIN, rate: r.c / r.n }))
    .sort((a, b) => (a.few - b.few) || (a.few ? 0 : (a.rate - b.rate) || (b.n - a.n)) || (ord(a.g) - ord(b.g)));
  return { n, c, rows, weak: rows.length && !rows[0].few && rows[0].rate < 0.8 ? rows[0] : null };
}
function wkRowsHTML(m, st) {
  return st.rows.map(r => {
    const pct = Math.round(r.rate * 100), miss = r.n - r.c;
    const cls = r.few ? ' few' : pct < 60 ? ' lo' : pct < 80 ? ' mid' : ' hi';
    const inner = `<span class="wk-n">${esc(r.g)}${st.weak === r ? '<em class="wk-tag">最弱</em>' : ''}</span><span class="wk-c num">${r.c} / ${r.n}</span>${r.few ? '<span class="wk-p few">題數還不夠</span>' : `<b class="wk-p num">${pct}%</b>`}<span class="wk-go" aria-hidden="true">${miss ? ICON.right : ''}</span><span class="wk-bar" aria-hidden="true"><i style="width:${r.few ? 0 : pct}%"></i></span>`;
    return miss ? `<button class="wk-row${cls}" type="button" data-act="wkGroup" data-m="${m}" data-g="${esc(r.g)}" aria-label="${esc(r.g)}：答對 ${r.c} / ${r.n}，看答錯的 ${miss} ${WEAK[m].unit}">${inner}</button>` : `<div class="wk-row${cls}">${inner}</div>`;
  }).join('');
}
// 還沒做的題組裡，含最多「最弱那一類」題目的那一篇（混合題每回的題型都一樣，不推薦）
function wkRec(m, st) {
  if (!st.weak) return null;
  const g = st.weak.g; let best = null;
  const see = (n, o) => { if (n > (best ? best.n : 0)) best = { n, ...o }; };
  if (m === 'cloze' || m === 'read') {
    const list = m === 'cloze' ? CZ : RD, d = m === 'cloze' ? S.cz.d : S.rd.d, act = m === 'cloze' ? 'czOpen' : 'rdOpen';
    list.forEach(r => r.p.forEach((p, k) => { if (!d[`${r.no}-${k + 1}`]) see(p.q.filter(q => WEAK[m].of(q.t) === g).length, { id: `${r.no}-${k + 1}`, where: `第 ${r.no} 回第 ${k + 1} 篇`, unit: '篇', attrs: `data-act="${act}" data-no="${r.no}" data-pi="${k + 1}"` }); }));
  } else if (m === 'bank') {
    BK.forEach(r => { if (!S.bk.d[r.no]) see(r.q.filter(q => WEAK.bank.of(q.pos) === g).length, { id: `${r.no}`, where: `第 ${r.no} 回`, unit: '回', attrs: `data-act="pkOpen" data-kind="bank" data-no="${r.no}"` }); });
  }
  // 推薦的如果就是「繼續」按鈕要去的那一篇，不用再列一次
  const next = m === 'cloze' ? czNext().join('-') : m === 'read' ? rdNext().join('-') : m === 'bank' ? String(pkNext('bank')) : '';
  return best && best.id !== next ? best : null;
}
// 紀錄頁的卡片：四種題組模式各列一段
function wkCard() {
  const items = wkItems();
  const blocks = WEAK_CARD.map(m => { const st = wkStats(items, m); return st.n ? `<div class="wk-m"><div class="wk-mh"><b>${WEAK[m].name}</b><span class="num">答對 ${st.c} / ${st.n} ${WEAK[m].unit}</span></div>${wkRowsHTML(m, st)}</div>` : ''; }).filter(Boolean);
  if (!blocks.length) return '';
  return `<section class="card"><div class="sec-h"><h2>題組弱點分析</h2><span class="muted">答對率低的排前面</span></div>
    <div class="wk">${blocks.join('')}</div>
    <p class="wk-note">點一類可以看答錯的題目。一類至少答過 ${WEAK_MIN} 題才列出正確率；重做過的題組以最後一次作答為準。</p></section>`;
}
// 各題組模式自己那一頁的卡片：這個模式的分類答對率，加上推薦的下一篇
function wkModeCard(m) {
  const st = wkStats(wkItems(), m); if (!st.n) return '';
  const rec = wkRec(m, st);
  return `<section class="card"><div class="sec-h"><h2>各類題目的答對率</h2><span class="muted num">答對 ${st.c} / ${st.n} ${WEAK[m].unit}</span></div>
    <div class="wk"><div class="wk-m">${wkRowsHTML(m, st)}</div></div>
    ${rec ? `<div class="wk-rec"><p>還沒做的題組裡，${rec.where}的「${esc(st.weak.g)}」最多（${rec.n} ${WEAK[m].unit}）。</p><button class="btn small" type="button" ${rec.attrs}>做這${rec.unit}</button></div>` : ''}
    <p class="wk-note">點一類可以看答錯的題目。一類至少答過 ${WEAK_MIN} 題才列出正確率。</p></section>`;
}
// 錯題本的「題組」分頁：所有答錯的題組題目，點了回到那一篇的詳解
let wkM = 'all', wkG = '';
const wkWrong = () => wkItems().filter(x => !x.ok);
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent || ''; };
function wkQHTML(x) {
  const L = 'ABCDEFGHIJ'; let loc, sum;
  if (x.m === 'cloze') { const q = CZ_BY.get(x.no).p[x.pi - 1].q[x.i], a = S.cz.a[czKey(x.no, x.pi)][x.i];
    loc = `第 ${x.no} 回第 ${x.pi} 篇・第 ${(x.pi - 1) * 5 + x.i + 1} 題`; sum = `正解 (${L[q.a]}) ${q.o[q.a]}・你選 (${L[a]}) ${q.o[a]}`;
  } else if (x.m === 'read') { loc = `第 ${x.no} 回第 ${x.pi} 篇・第 ${x.i + 1} 題`; sum = plain(RD_BY.get(x.no).p[x.pi - 1].q[x.i].s);
  } else if (x.m === 'bank') { const r = BK_BY.get(x.no), a = S.bk.a[x.no][x.i], k = r.q[x.i].a;
    loc = `第 ${x.no} 回・第 ${x.i + 1} 格`; sum = `正解 (${L[k]}) ${r.o[k]}・你填 (${L[a]}) ${r.o[a]}`;
  } else if (x.m === 'struct') { const r = PS_BY.get(x.no), a = S.ps.a[x.no][x.i], k = r.a[x.i];
    loc = `第 ${x.no} 回・第 ${x.i + 1} 格`; sum = `正解 (${L[k]})・你填 (${L[a]})　${r.o[k]}`;
  } else { const r = MX_BY.get(x.no), a = S.mx.a[x.no];
    if (x.i < 2) { loc = `第 ${x.no} 回・第 ${47 + x.i} 格`; sum = `正解 ${r.f.a[x.i].w.join(' / ')}・你填 ${mxNorm(a.f[x.i]) ? a.f[x.i] : '（沒填）'}`; }
    else if (x.i === 2) { loc = `第 ${x.no} 回・第 49 題`; sum = `正解 ${r.m.a.split('').join('、')}・你選 ${a.m ? a.m.split('').join('、') : '（沒選）'}`; }
    else { loc = `第 ${x.no} 回・第 50 題`; sum = `參考答案 ${r.s.a[0]}・你寫 ${mxNorm(a.s) ? a.s : '（沒寫）'}`; }
  }
  return `<button class="crow wk-q" type="button" data-act="wkOpen" data-m="${x.m}" data-no="${x.no}" data-pi="${x.pi}" data-i="${x.i}"><span class="no">${WEAK[x.m].short}</span><span class="t"><b>${loc}</b><small>${x.t ? `<i class="wk-t">${esc(x.t)}</i>` : ''}${esc(sum)}</small></span><span class="pc">${md(x.day)}</span></button>`;
}
function wkListHTML() {
  const all = wkWrong();
  if (!all.length) return `<p class="empty">${wkItems().length ? '目前沒有答錯的題組題目。' : '綜合測驗、文意選填、篇章結構、閱讀測驗、混合題對完答案後，答錯的題目會收在這裡，點一下就回到那一篇的詳解。'}</p>`;
  const cnt = m => all.filter(x => x.m === m).length;
  if (wkM !== 'all' && !cnt(wkM)) { wkM = 'all'; wkG = ''; }
  if (wkM === 'all') wkG = '';
  const inM = wkM === 'all' ? all : all.filter(x => x.m === wkM);
  const list = (wkG ? inM.filter(x => x.g === wkG) : inM).sort((a, b) => (b.day - a.day) || (WEAK_ORDER.indexOf(a.m) - WEAK_ORDER.indexOf(b.m)) || (a.no - b.no) || (a.pi - b.pi) || (a.i - b.i));
  const chips = [['all', '全部', all.length], ...WEAK_ORDER.filter(cnt).map(m => [m, WEAK[m].name, cnt(m)])];
  return `<div class="chips">${chips.map(([k, n, c]) => `<button class="chip" type="button" data-act="wkMode" data-v="${k}" aria-pressed="${wkM === k}">${n} ${c}</button>`).join('')}</div>
  ${wkG ? `<div class="wk-f"><span>只看「${esc(wkG)}」${list.length ? `・${list.length} ${WEAK[wkM].unit}` : ''}</span><button class="btn small" type="button" data-act="wkClearG">看全部類別</button></div>` : ''}
  ${list.length ? `<div class="clist">${list.map(wkQHTML).join('')}</div><p class="wk-note">點一題回到那一篇的詳解。重做那一篇並答對，題目就會從這裡消失。</p>` : '<p class="empty">這一類目前沒有答錯的題目。</p>'}`;
}
function wkOpen(m, no, pi, i) {
  let id;
  if (m === 'cloze') { openCloze(no, pi); id = 'czq' + i; }
  else if (m === 'read') { openRead(no, pi); id = 'rdq' + i; }
  else if (m === 'bank' || m === 'struct') { openPick(m, no); id = 'pkq' + i; }
  else if (m === 'mixed') { openMixed(no); id = 'mxq' + (i < 2 ? 0 : i - 1); }
  else return;
  setTimeout(() => { const el = $('#' + id); if (el) el.scrollIntoView({ block: 'start' }); }, 40);
}

const VIEWS = { home: vHome, practice: vPractice, words: vWords, wrong: vWrong, me: vMe, trans: vTrans, cloze: vCloze, read: vRead,
  bank: () => BK.length ? vPick('bank') : vPractice(), struct: () => PS.length ? vPick('struct') : vPractice(), mixed: () => MX.length ? vMixed() : vPractice(),
  exam: () => EX_SET_BY.exam ? vExam(EX_SET_BY.exam) : vPractice(), exnews: () => EX_SET_BY.exnews ? vExam(EX_SET_BY.exnews) : vPractice(), sprint: () => SP.length ? vSprint() : vPractice(),
  'sp-c2e': () => SP.length ? vSpSub('c2e') : vPractice(), 'sp-e2c': () => SP.length ? vSpSub('e2c') : vPractice(), 'sp-card': () => SP.length ? vSpSub('card') : vPractice() };
const PVIEWS = ['practice', 'cloze', 'read', 'bank', 'struct', 'mixed', 'exam', 'exnews'];   // 要等題組資料的頁面
const SET_VIEWS = ['trans', 'cloze', 'read', 'bank', 'struct', 'mixed', 'exam', 'exnews', 'sprint', 'sp-c2e', 'sp-e2c', 'sp-card'];
function render() {
  exSweep();
  const el = $('#view');
  el.innerHTML = view === 'card' ? vCard(cardNo) : !PREADY && PVIEWS.includes(view) ? '<div class="boot" role="status"><b>題組載入中</b><span>第一次開啟要等幾秒；一直停在這裡就重新整理一次</span></div>' : VIEWS[view]();
  const tab = view === 'card' ? 'words' : SET_VIEWS.includes(view) ? 'practice' : view;
  $$('.tabs a').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function pReady() {
  if (PREADY || !window.DATA2) return;
  initP(window.DATA2);
  if (PEND) { const n = normalize(PEND); PEND = null; PKEYS.forEach(k => { S[k] = n[k]; }); }
  if (!OV) render();
}
function route() {
  const h = (location.hash || '').replace(/^#/, '');
  const m = /^card-(\d+)$/.exec(h);
  const fromCard = view === 'card' ? cardNo : 0;
  if (m) { view = 'card'; cardNo = Math.min(CARDS.length, Math.max(1, +m[1])); }
  else view = VIEWS[h] ? h : 'home';
  render();
  window.scrollTo(0, 0);
  // 從某一組的單字頁回到單字庫：停在那一組的位置，不用從頭再捲一次
  if (fromCard && view === 'words') { const row = $(`#view a.crow[href="#card-${fromCard}"]`); if (row) row.scrollIntoView({ block: 'center' }); }
}
function go(v) { if (location.hash === '#' + v) route(); else { location.hash = v; navStamp(); } }

/* ================= 返回鍵 ================= */
// 手機按「返回」（或 iPhone 從螢幕左邊滑回）時，先關掉最上面那一層（底部面板、練習畫面），不要直接換頁或離開網站。
// 做法：開啟一層時，在瀏覽紀錄多放一筆同網址的紀錄（gsatD = 第幾層）；按返回退掉那一筆，就把那一層關掉。
// 用畫面上的按鈕關掉時不動瀏覽紀錄（留著的那一筆下次開啟時沿用）；之後按返回，會自動跳過這些用過的紀錄，回到真正的上一頁。
// 每筆紀錄都帶一個遞增的編號 gsatI，才分得出「按返回」和「點連結換頁」（有些瀏覽器換頁也會發 popstate）。
let navI = 0, navD = 0, navSeq = 0;
const navState = () => { try { return history.state || null; } catch (e) { return null; } };
const navNext = () => (navSeq = Math.max(navSeq + 1, Date.now()));
function navStamp() {
  let st = navState();
  if (!st || !st.gsatI) { try { history.replaceState({ gsatI: navNext(), gsatD: 0 }, ''); } catch (e) { /* 不能改瀏覽紀錄的環境就照舊 */ } st = navState(); }
  navI = (st && st.gsatI) || 0; navD = (st && st.gsatD) || 0;
}
const layerNeed = () => (OV ? 1 : 0) + ($('#sheet').hidden ? 0 : 1) + ($('#dialog').hidden ? 0 : 1);
// 只有在使用者點按的當下才替對話框放紀錄：Chrome 會把「沒有操作就自己多放紀錄」的那一頁在按返回時跳過，
// 所以由返回鍵帶出來的「要離開嗎」對話框不放（那時再按一次返回＝取消）
const navUserActive = () => { try { return !navigator.userActivation || navigator.userActivation.isActive; } catch (e) { return true; } };
function layerPush() {
  navStamp();
  const need = layerNeed();
  // 目前這筆的層數已經夠（之前留下的紀錄）就直接沿用；不夠就一層補一筆，之後每按一次返回剛好關掉一層
  for (let d = navD + 1; d <= need; d++) { try { history.pushState({ gsatI: navNext(), gsatD: d }, ''); } catch (e) { break; } }
  navStamp();
}
window.addEventListener('popstate', () => {
  const st = navState();
  if (!st || !st.gsatI) { navStamp(); return; }   // 沒有編號：剛點連結換過去的新頁，不是按返回
  const back = st.gsatI < navI, from = navD;
  navI = st.gsatI; navD = st.gsatD || 0;
  if (!back) return;
  const need = layerNeed();
  if (need) {
    if (navD >= need) { history.back(); return; }   // 還停在之前用過的紀錄上，繼續往回
    // 關掉最上面那一層：對話框（當作按「取消」）→ 底部面板 → 練習畫面（作答中會先問）
    if (!$('#dialog').hidden) { if (dlgDone) dlgDone(false); }
    else if (!$('#sheet').hidden) closeSheet();
    else ACT.quit(null, null, true);
  } else if (from > 0) history.back();   // 沒有東西開著：跳過用過的紀錄
});

/* ================= 練習（選擇題、拼寫） ================= */
let Q = null, OV = null, autoT = 0;
function openOverlay(kind) { OV = kind; $('#quiz').hidden = false; document.body.style.overflow = 'hidden'; $('#quiz').scrollTop = 0; layerPush(); }
function closeOverlay() {
  trFlush();
  OV = null; Q = null; F = null; TRS = null; CZS = null; RDS = null; PKS = null; MXS = null; EXS = null; SPS = null; clearInterval(mockTimer); clearInterval(exTimer); clearTimeout(autoT); TTS.stop();
  if (M && !M.done) M = null;
  $('#quiz').classList.remove('exam');
  $('#quiz').hidden = true; document.body.style.overflow = ''; render();
}
function startQs(qs, title, mode, words) {
  if (!qs.length) { toast('這個範圍沒有可出的題目'); return; }
  Q = { title, mode, qs, i: 0, n: 0, c: 0, wrong: [], t0: Date.now(), a: null, words: words || [...new Set(qs.map(q => q.wi))] };
  S.sess = Q; save(); openOverlay('quiz'); renderQ();
}
function startQuiz(words, title, mode, count) {
  let qs;
  if (mode === 'past') {
    qs = [];
    words.forEach(w => shuffle(PAST_BY.get(w.i) || []).forEach(p => qs.push(makeQ('past', w, p))));
    qs = qs.slice(0, count || qs.length);
  } else qs = words.map(w => makeQ(mode === 'mix' ? mixType(w) : mode, w));
  startQs(qs, title, mode, words.map(w => w.i));
}
function headerQ() {
  $('#qmode').textContent = Q.title;
  $('#qprog').textContent = `${Math.min(Q.i + 1, Q.qs.length)} / ${Q.qs.length}`;
  $('#qscore').innerHTML = `<span class="ok">✓ ${Q.c}</span>　<span class="no">✗ ${Q.n - Q.c}</span>`;
  $('#qfill').style.width = `${(Q.i + (Q.a ? 1 : 0)) / Q.qs.length * 100}%`;
}
function collQ(q, filled) { return esc(q.k).replace(/\{([^}]+)\}/, (m, a) => filled ? `<mark>${a}</mark>` : `<span class="pattern" id="pat">${patHTML(a, q.h)}</span>`); }
function renderQ() {
  const q = Q.qs[Q.i], w = W[q.wi];
  Q.a = null; headerQ();
  let h = '';
  switch (q.t) {
    case 'e2c': h += `<div class="prompt"><p class="kicker">選出正確的中文意思</p><div class="hw">${esc(w.w)}${sayBtn(w.say)}</div><p class="pos">${esc(w.p)}</p></div>`; break;
    case 'c2e': h += `<div class="prompt"><p class="kicker">選出正確的英文單字</p><div class="zhq">${esc(w.zh)}</div><p class="pos">${esc(w.p)}</p></div>`; break;
    case 'listen': h += `<div class="prompt"><p class="kicker">聽發音，選出正確的意思</p><button class="play" type="button" data-act="say" data-text="${esc(w.say)}" aria-label="播放發音">${ICON.speak}</button><p class="muted" style="font-size:.85rem">按一下播放發音，可以重複聽</p></div>`; break;
    case 'cloze': h += `<p class="kicker">選出最適當的選項・原創題</p><p class="stem">${blankStem(ORIG.get(w.i).s)}</p>`; break;
    case 'past': { const p = PAST[q.pid]; h += `<p class="kicker">歷屆詞彙題・${esc(p.src)} 第 ${p.no} 題</p><p class="stem">${pastBlank(p)}</p>`; break; }
    case 'coll': h += `<div class="prompt"><p class="kicker">填入常見搭配裡缺少的字</p><div class="colloc-q">${collQ(q)}</div><p><span class="pos">${esc(w.p)}</span>　${esc(w.zh)}</p></div>`; break;
    case 'spell': h += `<div class="prompt"><p class="kicker">拼出這個英文單字</p><div class="zhq">${esc(w.zh)}</div><p class="pos">${esc(w.p)}</p><p class="pattern" id="pat">${patHTML(w.forms[0], q.h)}</p></div>`; break;
  }
  if (q.opts) {
    const en = q.t !== 'e2c' && q.t !== 'listen';
    h += `<div class="opts" role="group" aria-label="選項">${q.opts.map((o, j) => `<button class="opt ${en ? 'en' : ''}" type="button" data-act="pick" data-j="${j}"><span class="key">${'ABCD'[j]}</span><span class="t">${esc(o.t)}</span></button>`).join('')}</div>`;
  } else {
    h += `<form class="typing" data-form="type" autocomplete="off"><input id="typeIn" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="輸入答案">
      <div class="btn-row" id="typeBtns"><button type="button" class="btn" data-act="hint">提示一個字母</button><button type="button" class="btn" data-act="giveup">不會，看答案</button><button type="submit" class="btn primary">送出</button></div></form>`;
  }
  h += '<div id="fb"></div>';
  $('#qbody').innerHTML = h;
  $('#quiz').scrollTop = 0;
  // 聽音題也不自動播放：按中間的播放鈕才念
  if (!q.opts) setTimeout(() => { const i = $('#typeIn'); if (i) i.focus({ preventScroll: true }); }, 60);
}
function pick(j) {
  if (!Q || Q.a || OV !== 'quiz') return;
  const q = Q.qs[Q.i]; if (!q.opts || !q.opts[j]) return;
  const ok = !!q.opts[j].ok;
  Q.a = { j, ok };
  $$('#qbody .opt').forEach((b, k) => { b.disabled = true; b.classList.add(q.opts[k].ok ? 'ok' : k === j ? 'no' : 'dim'); });
  afterAnswer(q, ok, {});
}
function submitTyping(giveup) {
  if (!Q || Q.a || OV !== 'quiz') return;
  const q = Q.qs[Q.i], inp = $('#typeIn'); if (!inp || q.opts) return;
  const v = norm(inp.value);
  if (!giveup && !v) { inp.focus(); return; }
  const ok = !giveup && q.acc.includes(v);
  Q.a = { v: inp.value.trim(), ok };
  inp.readOnly = true; inp.classList.add(ok ? 'ok' : 'no');
  if (giveup) inp.value = '';
  $('#typeBtns').hidden = true;
  const pat = $('#pat');
  if (pat) pat.innerHTML = `<b>${esc(q.t === 'coll' ? q.k.match(/\{([^}]+)\}/)[1] : W[q.wi].forms[0])}</b>`;
  afterAnswer(q, ok, { hint: ok && q.h > 1 });
}
function hint() {
  const q = Q && Q.qs[Q.i]; if (!q || q.opts || Q.a) return;
  const ans = q.t === 'coll' ? q.k.match(/\{([^}]+)\}/)[1] : W[q.wi].forms[0];
  if (q.h >= ans.length - 1) { toast('已經是最後一個提示了'); return; }
  q.h++;
  $('#pat').innerHTML = patHTML(ans, q.h);
  const inp = $('#typeIn'); if (inp) inp.focus({ preventScroll: true });
}
function afterAnswer(q, ok, how) {
  // 每一題只出現一次。答錯的字由 record() 收進錯題本（之後在錯題本或今日複習再練），這一輪不會再重複出題
  Q.n++; if (ok) Q.c++; else Q.wrong.push(q.wi);
  record(W[q.wi], ok, q.t, how);
  S.sess = Q; save(); headerQ();
  showFb(q, ok, how);
  if (q.t !== 'listen' && S.set.autoSay) TTS.say(W[q.wi].say);
  clearTimeout(autoT);
  if (ok && S.set.autoNext) autoT = setTimeout(() => { if (OV === 'quiz' && Q && Q.a) nextQ(); }, 1100);
}
function optList(q, pj) {
  const zhOpt = q.t === 'e2c' || q.t === 'listen';
  return `<div class="optlist">${q.opts.map((o, j) => {
    const x = o.wi >= 0 ? W[o.wi] : null, picked = pj === j;
    const cls = o.ok ? 'okc' : picked ? 'noc' : '';
    const label = zhOpt ? (x ? x.w : '') : o.t;
    const mean = x ? (zhOpt ? x.zh : (norm(label) !== x.w.toLowerCase() && !x.forms.includes(norm(label)) ? `${x.w}：${x.zh}` : x.zh)) : '（不在 1800 字範圍內）';
    return `<div class="${cls}"><span>${o.ok ? '✓' : picked ? '✗' : ''}</span><span class="e">${esc(label)}</span><span class="m">${esc(mean)}</span></div>`;
  }).join('')}</div>`;
}
function showFb(q, ok, how) {
  const w = W[q.wi];
  let h = `<div class="fb ${ok ? 'ok' : 'no'}">
    <div class="fb-h"><b>${ok ? (how.hint ? '答對了（有用提示）' : '答對了') : '答錯了'}</b></div>
    <div class="fb-word"><button class="w" type="button" data-act="word" data-wi="${w.i}">${esc(w.w)}</button><span class="pos">${esc(w.p)}</span><span class="z">${esc(w.zh)}</span><span class="tools">${sayBtn(w.say, 'icon-btn')}${starBtn(w)}</span></div>
    <div class="colls">${w.k.map(k => `<span>${esc(k.replace(/[{}]/g, ''))}</span>`).join('')}</div>`;
  const pj = Q.a ? Q.a.j : -1;
  if (q.t === 'cloze') { const o = ORIG.get(w.i); h += `<p class="sent">${fillStem(o.s)}</p><p class="zh-tr">${esc(o.zh)}</p>${optList(q, pj)}`; }
  else if (q.t === 'past') { const p = PAST[q.pid]; h += `<p class="sent">${pastFill(p)}</p><p class="src">出處：大考中心 ${esc(p.src)}英文考科 第 ${p.no} 題${p.der ? `；答案 ${esc(p.opts[p.ans])} 是 ${esc(w.w)} 的衍生字` : ''}</p>${optList(q, pj)}`; }
  else {
    if (q.opts) h += optList(q, pj);
    if (q.t === 'coll') h += `<p class="sent">${collQ(q, true)}</p>`;
    if (!q.opts && !ok && Q.a.v) h += `<p class="diff">你的答案：<del>${esc(Q.a.v)}</del></p>`;
    if (q.t === 'spell' && w.forms.length > 1) h += `<p class="muted" style="font-size:.85rem">寫成 ${w.forms.map(esc).join(' 或 ')} 都算對</p>`;
    if (w.ex) h += exHTML(w.ex);
  }
  h += `<div class="fb-actions">${ok && lvl(w) < 3 ?`<button class="btn" type="button" data-act="easy" data-wi="${w.i}">太簡單，標為精熟</button>` : ''}<button class="btn primary" type="button" data-act="next" id="nextBtn">${Q.i + 1 >= Q.qs.length ? '看結果' : '下一題'}</button></div></div>`;
  $('#fb').innerHTML = h;
  srSay(ok ? '答對了' : `答錯了，正確答案 ${w.w}，${w.zh}`);
  setTimeout(() => { const f = $('#fb .fb'); if (f) f.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); if (q.opts) { const b = $('#nextBtn'); if (b) b.focus({ preventScroll: true }); } }, 40);
}
function nextQ() {
  if (!Q || Q.i >= Q.qs.length) return;
  clearTimeout(autoT); TTS.stop();
  Q.i++;
  if (Q.i >= Q.qs.length) return endQuiz();
  Q.a = null; S.sess = Q; save(); renderQ();
}
let lastQ = null;
function endQuiz() {
  const q = Q; S.sess = null; save(); lastQ = q;
  const pct = q.n ? Math.round(q.c / q.n * 100) : 0, secs = Math.round((Date.now() - q.t0) / 1000);
  const wrongWs = [...new Set(q.wrong)].map(i => W[i]);
  $('#qmode').textContent = q.title; $('#qprog').textContent = '完成'; $('#qfill').style.width = '100%';
  $('#qscore').innerHTML = '';
  $('#qbody').innerHTML = `<div class="summary"><p class="kicker">${esc(q.title)}・${q.n} 題</p><div class="score-big">${q.c}<small> / ${q.n}</small></div><p class="muted">正確率 ${pct}%・用時 ${fmtTime(secs)}</p></div>
    ${wrongWs.length ? `<section class="card"><div class="sec-h"><h2>這次答錯的字</h2><span class="muted">已收進錯題本</span></div><div class="wlist">${wrongWs.map(w => wordRow(w)).join('')}</div></section>` : '<p class="empty">全部答對。</p>'}
    <div class="btn-row">${wrongWs.length ? `<button class="btn primary" type="button" data-act="retryWrong">再練錯的 ${wrongWs.length} 個字</button>` : ''}<button class="btn" type="button" data-act="again">同樣的字再一輪</button></div>
    <div class="btn-row"><button class="btn" type="button" data-act="copyScore">複製成績</button><button class="btn" type="button" data-act="close">完成</button></div>`;
  $('#quiz').scrollTop = 0;
}

/* ================= 字卡 ================= */
let F = null;
function startCards(words, title, then) {
  if (!words.length) { toast('沒有可以看的字卡'); return; }
  F = { title, list: words.map(w => w.i), i: 0, flip: false, res: {}, then };
  openOverlay('cards'); renderF();
}
function renderF() {
  $('#qmode').textContent = F.title; $('#qscore').innerHTML = '';
  if (F.i >= F.list.length) return cardsDone();
  $('#qprog').textContent = `${F.i + 1} / ${F.list.length}`;
  $('#qfill').style.width = `${F.i / F.list.length * 100}%`;
  const w = W[F.list[F.i]], zf = S.set.zhFirst, o = ORIG.get(w.i);
  const front = zf ? `<div class="zhq">${esc(w.zh)}</div><p class="pos">${esc(w.p)}</p>` : `<div class="hw">${esc(w.w)}</div><p class="pos">${esc(w.p)}</p>${sayBtn(w.say)}`;
  const back = `<div class="top-line"><span class="hw" style="font-size:2rem">${esc(w.w)}</span>${sayBtn(w.say)}${starBtn(w)}</div>
    <p><span class="pos">${esc(w.p)}</span>　<b>${esc(w.zh)}</b></p>
    <div class="colls">${w.k.map(k => `<span>${esc(k.replace(/[{}]/g, ''))}</span>`).join('')}</div>
    ${o ? `<p class="sent">${fillStem(o.s)}</p><p class="zh-tr">${esc(o.zh)}</p>` : ''}${exHTML(w.ex)}
    <p class="src">學測出現 ${w.gs} 屆（近十年 ${w.g10} 屆）・指考 ${w.as} 屆・第 ${w.lv} 級</p>`;
  const r = F.res[w.i];
  $('#qbody').innerHTML = `${F.flip ? `<div class="fcard back">${back}</div>` : `<div class="fcard" data-act="flip" role="button" tabindex="0" aria-label="翻面">${front}<span class="hint">點一下翻面</span></div>`}
    <div class="rate" role="group" aria-label="評分">
      <button class="r1" type="button" data-act="rate" data-r="1" aria-pressed="${r === 1}">還不熟<small>列入今天複習</small></button>
      <button class="r2" type="button" data-act="rate" data-r="2" aria-pressed="${r === 2}">記住了<small>之後用測驗確認</small></button>
      <button class="r3" type="button" data-act="rate" data-r="3" aria-pressed="${r === 3}">太簡單<small>標為精熟</small></button></div>
    <div class="fnav"><button class="btn small ghost" type="button" data-act="fprev" ${F.i ? '' : 'disabled'}>${ICON.left}上一張</button><button class="btn small ghost" type="button" data-act="fnext">下一張${ICON.right}</button></div>`;
  $('#quiz').scrollTop = 0;
  if (!F.flip && !zf && S.set.autoSay) TTS.say(w.say);
}
function flip() { if (!F || F.i >= F.list.length) return; F.flip = !F.flip; renderF(); if (F.flip && S.set.zhFirst && S.set.autoSay) TTS.say(W[F.list[F.i]].say); }
function rate(r) { if (!F || F.i >= F.list.length) return; const w = W[F.list[F.i]]; rateCard(w, r); F.res[w.i] = r; save(); F.i++; F.flip = false; renderF(); }
function cardsDone() {
  const ws = F.list.map(i => W[i]);
  const n1 = ws.filter(w => F.res[w.i] === 1), n3 = ws.filter(w => F.res[w.i] === 3);
  const test = ws.filter(w => F.res[w.i] !== 3);
  $('#qprog').textContent = '完成'; $('#qfill').style.width = '100%';
  $('#qbody').innerHTML = `<div class="summary"><p class="kicker">${esc(F.title)}</p><div class="score-big">${ws.length}<small> 張</small></div>
    <p class="muted">還不熟 ${n1.length}・記住了 ${ws.length - n1.length - n3.length}・太簡單 ${n3.length}</p></div>
    <div class="btn-row">${test.length ? `<button class="btn primary" type="button" data-act="cardsTest">${F.then === 'quiz' ? '開始小測驗' : '測驗這些字'}（${test.length} 題）</button>` : ''}${n1.length ? `<button class="btn" type="button" data-act="cardsWeak">再看還不熟的 ${n1.length} 張</button>` : ''}</div>
    <div class="btn-row"><button class="btn" type="button" data-act="close">完成</button></div>`;
}

/* ================= 詞彙限時測驗 =================
   畫面上的名稱原本是「模擬考」，2026-11 改名，把「模擬考」留給整份試卷。
   內部代號（mode 'mock'、M、mockN、mockSrc、mockTimed）不變，舊的存檔照常可用。 */
let M = null, mockTimer = 0;
function startMock(list, n, src, timed) {
  const qs = [];
  for (const w of shuffle(list)) {
    if (qs.length >= n) break;
    const can = [];
    if (src !== 'past' && ORIG.has(w.i)) can.push('cloze');
    if (src !== 'orig' && PAST_BY.has(w.i)) can.push('past');
    if (can.length) qs.push(makeQ(pickOne(can), w));
  }
  if (!qs.length) { toast('這個範圍沒有可出的詞彙題'); return; }
  M = { qs, pick: qs.map(() => -1), i: 0, t0: Date.now(), limit: timed ? qs.length * 60 : 0, done: false };
  openOverlay('mock'); renderM();
  clearInterval(mockTimer); mockTimer = setInterval(tickM, 1000);
}
function mockLeft() { return M.limit ? M.limit - Math.floor((Date.now() - M.t0) / 1000) : null; }
function tickM() {
  if (!M || M.done || OV !== 'mock') { clearInterval(mockTimer); return; }
  const left = mockLeft(), el = $('#qscore');
  if (left == null) { if (el) el.innerHTML = `<span class="mtime">${fmtClock(Math.floor((Date.now() - M.t0) / 1000))}</span>`; return; }
  if (el) el.innerHTML = `<span class="mtime ${left <= 60 ? 'warn' : ''}">剩 ${fmtClock(Math.max(0, left))}</span>`;
  if (left <= 0) { toast('時間到，自動交卷'); gradeMock(); }
}
const fmtClock = s => `${Math.floor(s / 60)}:${pad2(s % 60)}`;
function renderM() {
  if (M.done) return renderMockResult();
  const q = M.qs[M.i], n = M.qs.length;
  $('#qmode').textContent = '詞彙限時測驗'; $('#qprog').textContent = `${M.i + 1} / ${n}`;
  $('#qfill').style.width = `${M.pick.filter(x => x >= 0).length / n * 100}%`;
  const stem = q.t === 'cloze' ? blankStem(ORIG.get(q.wi).s) : pastBlank(PAST[q.pid]);
  const src = q.t === 'past' ? `${PAST[q.pid].src} 第 ${PAST[q.pid].no} 題` : '原創題';
  $('#qbody').innerHTML = `<p class="kicker">第 ${M.i + 1} 題・${esc(src)}</p><p class="stem">${stem}</p>
    <div class="opts" role="group" aria-label="選項">${q.opts.map((o, j) => `<button class="opt en ${M.pick[M.i] === j ? 'sel' : ''}" type="button" data-act="mpick" data-j="${j}" aria-pressed="${M.pick[M.i] === j}"><span class="key">${'ABCD'[j]}</span><span class="t">${esc(o.t)}</span></button>`).join('')}</div>
    <div class="fnav"><button class="btn small" type="button" data-act="mprev" ${M.i ? '' : 'disabled'}>${ICON.left}上一題</button>${M.i < n - 1 ? `<button class="btn small" type="button" data-act="mnext">下一題${ICON.right}</button>` : '<button class="btn small primary" type="button" data-act="msubmit">交卷</button>'}</div>
    <section class="card"><div class="sec-h"><h2>作答狀況</h2><span class="muted">已答 ${M.pick.filter(x => x >= 0).length} / ${n}</span></div>
      <div class="palette">${M.qs.map((x, k) => `<button type="button" class="${M.pick[k] >= 0 ? 'done' : ''} ${k === M.i ? 'cur' : ''}" data-act="mgo" data-k="${k}" aria-label="第 ${k + 1} 題">${k + 1}</button>`).join('')}</div>
      <div class="btn-row" style="margin-top:12px"><button class="btn primary" type="button" data-act="msubmit">交卷</button></div></section>`;
  tickM();
}
async function submitMock() {
  const left = M.pick.filter(x => x < 0).length;
  if (!await ask(left ? `還有 ${left} 題沒作答，確定交卷？` : '確定交卷？', '交卷', '再檢查')) return;
  gradeMock();
}
function gradeMock() {
  if (!M || M.done) return;
  clearInterval(mockTimer);
  M.done = true; M.t1 = Date.now();
  M.ok = M.qs.map((q, k) => M.pick[k] >= 0 && !!q.opts[M.pick[k]].ok);
  M.qs.forEach((q, k) => record(W[q.wi], M.ok[k], q.t));
  save(); renderMockResult();
}
function renderMockResult() {
  const n = M.qs.length, c = M.ok.filter(Boolean).length, secs = Math.round((M.t1 - M.t0) / 1000);
  $('#qmode').textContent = '詞彙限時測驗・成績'; $('#qprog').textContent = `${c} / ${n}`; $('#qscore').innerHTML = ''; $('#qfill').style.width = '100%';
  const items = M.qs.map((q, k) => {
    const w = W[q.wi], p = q.t === 'past' ? PAST[q.pid] : null, o = q.t === 'cloze' ? ORIG.get(q.wi) : null;
    const mine = M.pick[k] >= 0 ? q.opts[M.pick[k]].t : '未作答', right = q.opts.find(x => x.ok).t;
    const ol = optList(q, M.pick[k]);
    return `<details id="mr-${k}" ${M.ok[k] ? '' : 'open'}><summary><span class="mk ${M.ok[k] ? 'okc' : 'noc'}">${M.ok[k] ? '✓' : '✗'}</span><span>第 ${k + 1} 題　<span class="en">${esc(right)}</span>${M.ok[k] ? '' : `　<span class="muted">你選 ${esc(mine)}</span>`}</span></summary>
      <div class="body"><p class="sent">${p ? pastFill(p) : fillStem(o.s)}</p>${o ? `<p class="zh-tr">${esc(o.zh)}</p>` : `<p class="src">出處：大考中心 ${esc(p.src)}英文考科 第 ${p.no} 題</p>`}${ol}
      <div class="fb-word"><button class="w" type="button" data-act="word" data-wi="${w.i}">${esc(w.w)}</button><span class="pos">${esc(w.p)}</span><span class="z">${esc(w.zh)}</span><span class="tools">${starBtn(w)}</span></div></div></details>`;
  }).join('');
  const wrongN = M.ok.filter(x => !x).length;
  $('#qbody').innerHTML = `<div class="summary"><p class="kicker">詞彙限時測驗・${n} 題</p><div class="score-big">${c}<small> / ${n}</small></div><p class="muted">正確率 ${Math.round(c / n * 100)}%・用時 ${fmtTime(secs)}</p></div>
    <div class="palette">${M.qs.map((x, k) => `<button type="button" class="${M.ok[k] ? 'okp' : 'nop'}" data-act="mjump" data-k="${k}" aria-label="第 ${k + 1} 題">${k + 1}</button>`).join('')}</div>
    <section class="card review">${items}</section>
    <div class="btn-row">${wrongN ? `<button class="btn primary" type="button" data-act="mockWrong">練習錯的 ${wrongN} 個字</button>` : ''}<button class="btn" type="button" data-act="mockAgain">再考一回</button><button class="btn" type="button" data-act="close">完成</button></div>`;
  $('#quiz').scrollTop = 0;
}

/* ================= 單字詳情 ================= */
function openWord(wi) {
  const w = W[wi], s = S.w[w.w], o = ORIG.get(wi), ps = PAST_BY.get(wi) || [], L = lvl(w), t = today();
  const rec = s && s.n ? `作答 ${s.n} 次，答對 ${s.c} 次${s.x ? `，答錯 ${s.x} 次` : ''}。` : s && s.b ? '看過字卡，還沒有作答紀錄。' : '還沒練過。';
  const next = s && s.b ? (s.d <= t ? '今天要複習' : `下次複習：${md(s.d)}（${s.d - t} 天後）`) : '';
  openSheet(`<div class="d-head"><div class="hw" id="sheetTitle">${esc(w.w)}${sayBtn(w.say)}${starBtn(w)}</div>
      <p><span class="pos">${esc(w.p)}</span>　<b style="font-size:1.1rem">${esc(w.zh)}</b></p></div>
    <div class="d-tags"><span class="tag blue">第 ${w.lv} 級</span><a class="tag" href="#card-${w.g}" data-act="closeSheet">第 ${w.g} 組・${esc(w.card.topic)}</a><span class="tag ${L === 3 ? 'sage' : L ? 'gold' : ''}">${LVN[L]}</span>${s && s.wb ? '<span class="tag rose">在錯題本</span>' : ''}</div>
    <div class="d-sec"><h3>常見搭配</h3><div class="colls">${w.k.map(k => `<span>${esc(k.replace(/[{}]/g, ''))}</span>`).join('')}</div></div>
    ${o ? `<div class="d-sec"><h3>例句（本站原創）</h3><p class="sent">${fillStem(o.s)}${sayBtn(o.s.replace(/[{}]/g, ''), 'icon-btn')}</p><p class="zh-tr">${esc(o.zh)}</p></div>` : ''}
    ${w.ex && !ps.some(p => w.ex.startsWith(p.src + '：')) ? `<div class="d-sec"><h3>歷屆考題裡的用法</h3>${exHTML(w.ex)}</div>` : ''}
    ${ps.length ? `<div class="d-sec"><h3>歷屆詞彙題</h3>${ps.map(p => `<p class="sent">${pastFill(p)}</p><p class="src">${esc(p.src)} 第 ${p.no} 題・選項：${p.opts.map(esc).join(' / ')}</p>`).join('')}</div>` : ''}
    <div class="d-sec"><h3>考試出現情形</h3><p style="font-size:.9rem">學測 ${w.gs}/35 份（近十年 ${w.g10} 份）・指考 ${w.as}/22 份・當過正確答案 ${w.ca} 次・列為選項 ${w.op} 次</p></div>
    <div class="d-sec"><h3>我的紀錄</h3><p style="font-size:.9rem">${rec}${next ? `<br>${next}` : ''}</p></div>
    <div class="btn-row"><button class="btn primary" type="button" data-act="wordQuiz" data-wi="${wi}">專練這個字</button>${L < 3 ? `<button class="btn" type="button" data-act="easyWord" data-wi="${wi}">太簡單，標為精熟</button>` : ''}</div>
    ${s ? `<div class="btn-row">${s.wb ? `<button class="btn small" type="button" data-act="unwrong" data-wi="${wi}">移出錯題本</button>` : ''}<button class="btn small danger" type="button" data-act="wordReset" data-wi="${wi}">重設這個字的紀錄</button></div>` : ''}`);
}

/* ================= 備份 ================= */
const backupText = () => JSON.stringify({ app: 'gsat1800', v: 1, at: new Date().toISOString(), data: fullS() });
async function importData(text) {
  let o;
  try { o = JSON.parse(String(text || '').trim()); } catch (e) { toast('讀不懂這份備份，請確認內容完整'); return; }
  const d = o && o.app === 'gsat1800' && o.data ? o.data : (o && o.w && o.set ? o : null);
  if (!d) { toast('這不是學測 1800 的備份'); return; }
  const n = Object.keys(d.w || {}).length;
  if (!await ask(`要用這份備份（${n} 個字的紀錄）取代目前的進度嗎？`, '取代')) return;
  S = normalize(d); S.bak = { d: today(), s: 0 };   // 剛匯入的內容和手上那份備份一樣，等於今天備份過
  save(); applyLook(); TTS.pick();
  if (!$('#sheet').hidden) closeSheet();
  render(); toast('已匯入備份');
}

/* ================= 外觀 ================= */
function applyLook() {
  // 預覽版（artifact）的深淺色由外面的檢視器決定，這裡不動
  if (ENV !== 'artifact') {
    if (S.set.theme === 'auto') ROOT.removeAttribute('data-theme'); else ROOT.setAttribute('data-theme', S.set.theme);
    try { localStorage.setItem(LOOK_KEY, S.set.theme); } catch (e) {}
  }
  if (S.set.fs === 'm') ROOT.removeAttribute('data-fs'); else ROOT.setAttribute('data-fs', S.set.fs);
}

/* ================= 動作 ================= */
const wOf = el => W[+el.dataset.wi];
const busy = () => (OV === 'quiz' && !!Q && Q.i < Q.qs.length) || (OV === 'mock' && !!M && !M.done) || (OV === 'cards' && !!F && F.i < F.list.length)
  || (OV === 'exam' && !!EXS && !!S.ex[EXS.no] && !S.ex[EXS.no].t1) || (OV === 'sprint' && !!SPS && SPS.v === 'quiz');
const ACT = {
  go: el => go(el.dataset.to),
  goFav: () => { listTab = 'fav'; go('wrong'); },
  goWrong: () => { listTab = 'wrong'; go('wrong'); },   // 首頁的「錯題本」數的是單字，所以固定開單字那一頁（不是上次停在的分頁）
  review: () => {
    const t = today();
    const due = W.filter(w => isDue(w, t)).sort((a, b) => (isWrong(b) - isWrong(a)) || (S.w[a.w].d - S.w[b.w].d) || (S.w[a.w].b - S.w[b.w].b));
    if (!due.length) { toast('目前沒有到期的字，先學新字吧'); return; }
    startQuiz(shuffle(due.slice(0, S.set.reviewN)), '今日複習', 'mix');
  },
  learn: () => {
    const list = W.filter(w => lvl(w) === 0).slice(0, S.set.newN);
    if (!list.length) { toast('1800 字都學過了，改用今日複習或自訂練習'); return; }
    startCards(list, '學新字', 'quiz');
  },
  mockNow: () => startMock(W, 10, 'mix', true),
  trNext: () => openTrans(trNextId()),
  trOpen: el => openTrans(+el.dataset.id),
  trGo: el => { const id = +el.dataset.id; if (!TRS || !TR_BY.has(id)) return; trFlush(); TTS.stop(); TRS = { id, shown: false }; renderTr(); },
  trShow: () => trShow(),
  aiCopy: el => aiCopy(el.dataset.ai),
  trList: () => { closeOverlay(); go('trans'); },
  czNext: () => { const [no, pi] = czNext(); openCloze(no, pi); },
  czOpen: el => openCloze(+el.dataset.no, +el.dataset.pi),
  czPick: el => czPick(+el.dataset.q, +el.dataset.j),
  czJump: el => czJump(+el.dataset.q),
  czSubmit: () => czSubmit(),
  czRedo: () => czRedo(),
  czGo: el => czGo(+el.dataset.d),
  czList: () => { closeOverlay(); go('cloze'); },
  spNext: () => go('sprint'),
  spOpen: el => { TTS.stop(); openSprint(el.dataset.t, +el.dataset.no); },
  spQuiz: () => { const g = SPS && SP_BY.get(SPS.no); if (g && SPS.t !== 'card') spStart(g.w, `第 ${g.no} 組・${SP_SUB[SPS.t].name}`, g.no, SPS.t, true); },
  spWrong: el => spStart(spWrongWs(), `答錯過的字・${SP_SUB[el.dataset.t].name}`, 0, el.dataset.t, false),
  spRetry: () => { if (SPS) spStart(SPS.wrong.map(w => SP_W.get(w)), '答錯的字再測', SPS.no, SPS.t, false); },
  spPick: el => spPick(+el.dataset.j),
  spNextQ: () => spNextQ(),
  spGo: el => { if (!SPS) return; const i = SP.findIndex(g => g.no === SPS.no) + +el.dataset.d; if (i < 0 || i >= SP.length) return; TTS.stop(); openSprint(SPS.t, SP[i].no); },
  spList: () => { const t = SPS && SPS.t; closeOverlay(); go(t ? 'sp-' + t : 'sprint'); },
  spFlip: () => spFlip(),
  spCardGo: el => spCardGo(+el.dataset.d),
  rdNext: () => { const [no, pi] = rdNext(); openRead(no, pi); },
  rdOpen: el => openRead(+el.dataset.no, +el.dataset.pi),
  rdPick: el => rdPick(+el.dataset.q, +el.dataset.j),
  rdSubmit: () => rdSubmit(),
  rdRedo: () => rdRedo(),
  rdGo: el => rdGo(+el.dataset.d),
  rdList: () => { closeOverlay(); go('read'); },
  bkNext: () => openPick('bank', pkNext('bank')),
  psNext: () => openPick('struct', pkNext('struct')),
  pkOpen: el => openPick(el.dataset.kind, +el.dataset.no),
  pkAsk: el => pkAsk(+el.dataset.q),
  pkChoose: el => pkChoose(+el.dataset.j),
  pkClear: () => pkChoose(-1),
  pkSubmit: () => pkSubmit(),
  pkRedo: () => pkRedo(),
  pkGo: el => pkGo(+el.dataset.d),
  pkList: () => { const k = PKS && PKS.kind; closeOverlay(); if (k) go(k); },
  mxNext: () => openMixed(mxNext()),
  mxOpen: el => openMixed(+el.dataset.no),
  mxPick: el => mxPick(el.dataset.c),
  mxSubmit: () => mxSubmit(),
  mxSelf: () => mxSelf(),
  mxRedo: () => mxRedo(),
  mxGo: el => mxGo(+el.dataset.d),
  mxList: () => { closeOverlay(); go('mixed'); },
  wkGroup: el => { listTab = 'sets'; wkM = el.dataset.m; wkG = el.dataset.g; go('wrong'); },
  wkMode: el => { wkM = el.dataset.v; wkG = ''; render(); },
  wkClearG: () => { wkG = ''; render(); },
  wkOpen: el => wkOpen(el.dataset.m, +el.dataset.no, +el.dataset.pi, +el.dataset.i),
  exOpen: el => { if (!$('#sheet').hidden) closeSheet(); exOpenNo(+el.dataset.no); },
  exStart: el => exStart(+el.dataset.no),
  exSec: el => { if (!exCur() || !EX_SEC.some(s => s.k === el.dataset.k)) return; trFlush(); EXS.view = 'sec'; EXS.sec = el.dataset.k; renderEx(true); },
  exView: el => {
    const v = el.dataset.v; if (!exCur() || !['sec', 'all', 'res'].includes(v)) return;
    trFlush();
    // 作答中去看總覽再回來：回到剛才讀到的位置（不是那一大題的最上面）
    const from = EXS.view, q = $('#quiz');
    if (from === 'sec' && v === 'all') EXS.y = q.scrollTop;
    EXS.view = v; renderEx(true);
    if (from === 'all' && v === 'sec' && EXS.y) q.scrollTop = EXS.y;
  },
  exGo: el => exGo(+el.dataset.n),
  exJump: el => exJump(+el.dataset.n),
  exPick: el => exPick(+el.dataset.n, +el.dataset.j),
  exAsk: el => exAsk(+el.dataset.n),
  exChoose: el => exChoose(+el.dataset.j),
  exClear: () => exChoose(-1),
  exFlag: el => exFlag(+el.dataset.n),
  exMx: el => exMxPick(el.dataset.c),
  exSubmit: () => exSubmit(),
  exAbandon: () => exAbandon(),
  exRedo: () => exRedo(),
  exCopy: () => exCopy(),
  exScore: el => exScoreSet(el.dataset.k, +el.dataset.v),
  exOwn: el => exOwnSet(+el.dataset.i, +el.dataset.v),
  resume: () => { if (!S.sess) return; Q = S.sess; openOverlay('quiz'); if (Q.a) nextQ(); else renderQ(); },
  dropResume: () => { S.sess = null; save(); render(); },
  setMode: el => {
    const m = el.dataset.m;
    if (m === 'listen' && !S.set.sound && TTS.ok) { S.set.sound = true; TTS.pick(); toast('已開啟發音；要關掉可以到「紀錄&設定」'); }
    S.setup.mode = m; save(); render();
  },
  quickMode: el => {
    const st = S.setup;
    st.mode = el.dataset.m;
    if (!rangeWords(st).some(w => modeHas(st.mode, w))) st.filter = 'all';
    save(); ACT.startSetup();
  },
  opt: el => {
    const k = el.dataset.k, v = el.dataset.v, st = S.setup;
    if (k === 'lv') { const n = +v; st.levels = st.levels.includes(n) ? st.levels.filter(x => x !== n) : st.levels.concat(n).sort(); if (!st.levels.length) st.levels = [n]; }
    else if (k === 'count' || k === 'mockN') st[k] = +v;
    else if (k === 'mockTimed') st.mockTimed = v === '1';
    else st[k] = v;
    save(); render();
  },
  pickCards: () => { openSheet(cardPickHTML()); sheetClose = () => { save(); render(); }; },
  cardToggle: el => { const n = +el.dataset.no, c = S.setup.cards; S.setup.cards = c.includes(n) ? c.filter(x => x !== n) : c.concat(n).sort((a, b) => a - b); if (!S.setup.cards.length) S.setup.cards = [n]; $('#sheetBody').innerHTML = cardPickHTML(); },
  secToggle: el => { const sec = SECS.find(s => s.key === el.dataset.s), sel = new Set(S.setup.cards), all = sec.cards.every(n => sel.has(n)); sec.cards.forEach(n => all ? sel.delete(n) : sel.add(n)); S.setup.cards = sel.size ? [...sel].sort((a, b) => a - b) : sec.cards.slice(); $('#sheetBody').innerHTML = cardPickHTML(); },
  cardsAll: el => { S.setup.cards = el.dataset.v === '1' ? CARDS.map(c => c.no) : [1]; $('#sheetBody').innerHTML = cardPickHTML(); },
  startSetup: () => {
    const st = S.setup;
    let list = rangeWords(st).filter(w => modeHas(st.mode, w));
    if (!list.length) { toast('這個範圍沒有題目，請調整範圍或篩選'); return; }
    if (st.mode === 'mock') return startMock(list, st.mockN, st.mockSrc, st.mockTimed);
    list = orderWords(list, st.order);
    if (st.mode === 'cards') return startCards(list.slice(0, st.count), '字卡');
    if (st.mode === 'past') return startQuiz(list, TYPES.past.name, 'past', st.count);
    startQuiz(list.slice(0, st.count), modeName(st.mode), st.mode);
  },
  cardQuiz: el => { const c = CARDS[+el.dataset.no - 1]; startQuiz(shuffle(c.words), `第 ${c.no} 組`, 'mix'); },
  cardFlash: el => { const c = CARDS[+el.dataset.no - 1]; startCards(c.words, `第 ${c.no} 組字卡`); },
  word: el => openWord(+el.dataset.wi),
  closeSheet: () => closeSheet(),
  say: el => TTS.say(el.dataset.text),
  star: el => {
    const w = wOf(el); if (S.fav[w.w]) delete S.fav[w.w]; else S.fav[w.w] = today();
    save();
    $$(`[data-act="star"][data-wi="${w.i}"]`).forEach(b => { b.classList.toggle('on', isFav(w)); b.setAttribute('aria-pressed', isFav(w)); });
    toast(isFav(w) ? `已收藏 ${w.w}` : `已取消收藏 ${w.w}`);
    if (OV == null && $('#sheet').hidden && (view === 'wrong' || view === 'home')) render();
  },
  pick: el => pick(+el.dataset.j),
  hint: () => hint(),
  giveup: () => submitTyping(true),
  next: () => nextQ(),
  easy: el => { markEasy(wOf(el)); save(); toast(`${wOf(el).w} 已標為精熟`); el.remove(); },
  easyWord: el => { markEasy(wOf(el)); save(); toast(`${wOf(el).w} 已標為精熟`); openWord(+el.dataset.wi); if (OV == null) render(); },
  unwrong: el => { const s = S.w[wOf(el).w]; if (s) { s.wb = 0; s.gr = today(); } save(); openWord(+el.dataset.wi); if (OV == null) render(); },
  wordReset: async el => { const w = wOf(el); if (!await ask(`要清除 ${w.w} 的作答紀錄嗎？`, '清除')) return; delete S.w[w.w]; save(); openWord(w.i); if (OV == null) render(); },
  wordQuiz: el => {
    const w = wOf(el);
    const types = ['e2c', 'c2e', 'cloze', 'past', 'coll', 'spell'].filter(t => hasType(t, w));
    closeSheet();
    if (busy()) { toast('請先完成目前的練習'); return; }
    startQs(shuffle(types).map(t => makeQ(t, w)), `${w.w} 專練`, 'word', [w.i]);
  },
  // fromBack：是按手機的返回鍵進來的（那一筆瀏覽紀錄已經退掉）；如果選擇留下，要把紀錄補回去，下次按返回才會再問一次
  quit: async (el, ev, fromBack) => {
    const stay = () => { if (fromBack && OV) layerPush(); };
    if (OV === 'quiz' && Q && Q.i < Q.qs.length) {
      if (Q.n && !await ask('先離開這次練習？已作答的紀錄都已儲存，之後可以在「今日」接著做。', '離開', '繼續作答')) return stay();
    } else if (OV === 'mock' && M && !M.done) {
      if (!await ask('離開詞彙限時測驗？這次的作答不會計分。', '離開', '繼續作答')) return stay();
    } else if (OV === 'exam' && EXS && S.ex[EXS.no] && !S.ex[EXS.no].t1) {
      trFlush();
      if (!await ask('先離開模擬考？\n計時不會暫停，時間到會自動交卷。作答都已儲存，可以從模擬考區或首頁回來繼續。', '離開', '繼續作答')) return stay();
      if (OV !== 'exam') return;   // 對話框開著的時候時間到，已經自動交卷
    } else if (OV === 'sprint' && SPS && SPS.v === 'quiz' && (SPS.i || SPS.a)) {
      if (!await ask('先離開這次測驗？答過的題目已經算進今天的題數，但這一輪的成績不會留下。', '離開', '繼續作答')) return stay();
    }
    closeOverlay();
  },
  close: () => closeOverlay(),
  retryWrong: () => { const ws = [...new Set(lastQ.wrong)].map(i => W[i]); startQuiz(shuffle(ws), '錯題再練', 'mix'); },
  again: () => { const ws = (lastQ.words || []).map(i => W[i]); if (lastQ.mode === 'word') return ACT.wordQuiz({ dataset: { wi: ws[0].i } }); startQuiz(shuffle(ws), lastQ.title, lastQ.mode === 'past' ? 'past' : (TYPES[lastQ.mode] ? lastQ.mode : 'mix')); },
  copyScore: () => { const q = lastQ; copyText(`學測英文復興計劃｜${q.title} ${q.n} 題答對 ${q.c} 題（${q.n ? Math.round(q.c / q.n * 100) : 0}%）`, '已複製成績'); },
  flip: () => flip(),
  rate: el => rate(+el.dataset.r),
  fprev: () => { if (F && F.i > 0) { F.i--; F.flip = false; renderF(); } },
  fnext: () => { if (F) { F.i++; F.flip = false; renderF(); } },
  cardsTest: () => { const ws = F.list.map(i => W[i]).filter(w => F.res[w.i] !== 3); const title = F.then === 'quiz' ? '新字小測驗' : `${F.title}測驗`; startQuiz(shuffle(ws.length ? ws : F.list.map(i => W[i])), title, 'mix'); },
  cardsWeak: () => { const ws = F.list.map(i => W[i]).filter(w => F.res[w.i] === 1); startCards(ws, '還不熟的字', F.then); },
  mpick: el => { if (!M || M.done) return; const j = +el.dataset.j; M.pick[M.i] = M.pick[M.i] === j ? -1 : j; renderM(); },
  mprev: () => { if (M.i > 0) { M.i--; renderM(); } },
  mnext: () => { if (M.i < M.qs.length - 1) { M.i++; renderM(); } },
  mgo: el => { M.i = +el.dataset.k; renderM(); },
  msubmit: () => submitMock(),
  mjump: el => { const d = $(`#mr-${el.dataset.k}`); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } },
  mockWrong: () => { const ws = M.qs.filter((q, k) => !M.ok[k]).map(q => W[q.wi]); startQuiz(shuffle(ws), '詞彙限時測驗錯題', 'mix'); },
  mockAgain: () => { const st = S.setup; const list = (st.mode === 'mock' ? rangeWords(st) : W); startMock(list.length ? list : W, M.qs.length, st.mode === 'mock' ? st.mockSrc : 'mix', !!M.limit); },
  listTab: el => { listTab = el.dataset.v; render(); },
  listSort: el => { listSort = el.dataset.v; render(); },
  listQuiz: () => { const ws = listWords(listTab); startQuiz(shuffle(ws), listTab === 'fav' ? '收藏練習' : listTab === 'grad' ? '已畢業複習' : '錯題練習', 'mix'); },
  listCards: () => startCards(listWords(listTab), listTab === 'fav' ? '收藏字卡' : '錯題字卡'),
  copyList: () => {
    const ws = listWords(listTab);
    const name = listTab === 'fav' ? '收藏' : listTab === 'grad' ? '已畢業' : '錯題本';
    copyText(`學測英文復興計劃｜${name}（${ws.length} 字）\n` + ws.map(w => { const s = S.w[w.w]; return `${w.w}（${w.p}）${w.zh}${s && s.x ? `｜錯 ${s.x} 次` : ''}`; }).join('\n'), '已複製清單');
  },
  // 備份：先記下今天備份過（備份檔裡也會帶著這個日期），首頁的提醒和設定頁的「上次備份」跟著更新
  exportFile: () => { bakMark(); download(`學測1800備份_${dkey()}.json`, backupText()); if (!OV) render(); },
  exportCode: () => { bakMark(); copyText(backupText(), '已複製備份碼，請貼到記事本保存'); if (!OV) render(); },
  bakLater: () => { S.bak.s = today(); save(); render(); },
  importCode: () => openSheet(`<h2 id="sheetTitle">貼上備份碼</h2><p class="muted">把之前複製的備份碼整段貼進來。</p><textarea class="copybox" id="pasteBox" placeholder='{"app":"gsat1800",...}'></textarea><div class="btn-row"><button class="btn primary" type="button" data-act="doImport">匯入</button></div>`),
  doImport: () => importData($('#pasteBox').value),
  reset: async () => {
    if (!await ask('要清除所有作答紀錄、錯題本和收藏嗎？清除後無法復原，建議先備份。', '全部清除')) return;
    const set = S.set; S = fresh(); S.set = set; save(); render(); toast('已清除所有紀錄');
  },
};

const PACTS = new Set(['czNext', 'rdNext', 'bkNext', 'psNext', 'mxNext']);   // 首頁直接開題組的按鈕
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  if (!PREADY && PACTS.has(el.dataset.act)) { e.preventDefault(); toast('題組還在載入，請稍等一下'); return; }
  if (el.tagName === 'A' && el.dataset.act === 'closeSheet') { closeSheet(); if (OV) e.preventDefault(); return; }   // 練習畫面還開著時只關面板，不在底下偷偷換頁
  e.preventDefault(); fn(el, e);
});
document.addEventListener('submit', e => { if (e.target.matches('[data-form="type"]')) { e.preventDefault(); submitTyping(false); } });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { searchQ = e.target.value; const r = $('#results'); if (r) r.innerHTML = searchQ.trim() ? resultsHTML() : sectionsHTML(); }
  else if (e.target.dataset && e.target.dataset.tr) trInput(e.target);
  else if (e.target.dataset && e.target.dataset.mx) mxInput(e.target);
  else if (e.target.dataset && e.target.dataset.ex) exInput(e.target);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'importFile') { const f = el.files && el.files[0]; if (f) { const r = new FileReader(); r.onload = () => importData(r.result); r.readAsText(f); } el.value = ''; return; }
  const k = el.dataset && el.dataset.set; if (!k) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (['goal', 'newN', 'grad', 'reviewN', 'rate'].includes(k)) v = +v;
  if (k === 'exam' && !dnum(v)) return;
  S.set[k] = v; save(); applyLook();
  if (k === 'accent') TTS.pick();
  if (k === 'sound' && !v) TTS.stop();
  render();
});
document.addEventListener('keydown', e => {
  if (!$('#dialog').hidden) { if (e.key === 'Escape' && dlgDone) dlgDone(false); else if (e.key === 'Tab') trapTab(e, $('.dialog')); return; }
  if (!$('#sheet').hidden) { if (e.key === 'Escape') closeSheet(); else if (e.key === 'Tab') trapTab(e, $('.sheet')); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[role="button"][data-act]')) { e.preventDefault(); e.target.click(); return; }
  if (OV === 'mixed' && e.key === 'Enter' && e.target.dataset && e.target.dataset.mx) { e.preventDefault(); const nx = e.target.dataset.mx === 'f0' ? $('#mxf1') : null; if (nx) nx.focus(); else e.target.blur(); return; }
  if (OV === 'exam' && e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.dataset && e.target.dataset.ex) { e.preventDefault(); const nx = e.target.dataset.ex === 'f0' ? $('#exf1') : null; if (nx) nx.focus(); else e.target.blur(); return; }
  if (!OV) return;
  const tag = e.target.tagName, typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (e.key === 'Escape') { ACT.quit(); return; }
  const k4 = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf((e.key || '').toLowerCase());
  const onBtn = e.target.tagName === 'BUTTON' || e.target.tagName === 'A';
  if (OV === 'quiz' && Q) {
    if (Q.a) {
      if (onBtn && (e.key === 'Enter' || e.key === ' ')) return;  // 讓按鈕自己處理，避免連跳兩題
      if (e.key === 'Enter' || (!typing && (e.key === ' ' || e.key === 'ArrowRight'))) { e.preventDefault(); nextQ(); }
      return;
    }
    if (typing) return;
    if (k4 >= 0 && e.key.length === 1 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(k4); }
  } else if (OV === 'cards' && F) {
    if (F.i >= F.list.length || e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if (e.key === 'ArrowRight') ACT.fnext(); else if (e.key === 'ArrowLeft') ACT.fprev();
    else if ('123'.includes(e.key) && e.key.length === 1) rate(+e.key);
  } else if (OV === 'mock' && M && !M.done) {
    if (k4 >= 0 && e.key.length === 1 && !e.metaKey && !e.ctrlKey) { M.pick[M.i] = k4; renderM(); }
    else if (e.key === 'ArrowRight') ACT.mnext(); else if (e.key === 'ArrowLeft') ACT.mprev();
  } else if (OV === 'sprint' && SPS && SPS.v === 'card') {
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); spFlip(); }
    else if (e.key === 'ArrowRight') spCardGo(1); else if (e.key === 'ArrowLeft') spCardGo(-1);
  } else if (OV === 'sprint' && SPS && SPS.v === 'quiz') {
    if (SPS.a) {
      if (onBtn && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); spNextQ(); }
    } else if (k4 >= 0 && e.key.length === 1 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); spPick(k4); }
  }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') trFlush(); else if (!OV) render(); else if (OV === 'exam') exTick(); });
window.addEventListener('hashchange', () => { navStamp(); route(); });

applyLook();
route();
navStamp();
window.__data2 = pReady;   // data2.js 比 app.js 晚到時，由它呼叫
if (ENV !== 'artifact' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
// 給自動測試用
window.__app = { get S() { return S; }, normalize, render, go, openWord, W, ORIG, PAST, PAST_BY, CARDS, ACT, makeQ, pickDistractors, record, rangeWords, startQuiz, startCards, startMock, pick, submitTyping, nextQ, rate, get Q() { return Q; }, get M() { return M; }, get F() { return F; }, lvl, levelCounts, searchWords, mixType, clash, TR, openTrans, get TRS() { return TRS; }, get CZ() { return CZ; }, get RD() { return RD; }, get BK() { return BK; }, get PS() { return PS; }, get MX() { return MX; }, get PREADY() { return PREADY; }, SETS, MODE_NO, openPick, openMixed, mxGrade, mxNorm, pkSents, get PKS() { return PKS; }, get MXS() { return MXS; }, get OV() { return OV; },
  bakDue, BAK_DAYS, BAK_GAP,
  ai: { AI, prompt: aiPrompt, copy: aiCopy },
  ex: { get EXM() { return EXM; }, get EX_SETS() { return EX_SETS; }, EX_LIMIT, grade: exGrade, auto: exWordAuto, ex49, open: openExam, finish: exFinish, sweep: exSweep, get EXS() { return EXS; } },
  wk: { WEAK, WEAK_MIN, items: wkItems, stats: wkStats, rec: wkRec, wrong: wkWrong, open: wkOpen, get m() { return wkM; }, get g() { return wkG; } },
  sp: { SP, SP_W, SP_N, SP_SUB, open: openSprint, start: spStart, makeQ: spMakeQ, pick: spPick, next: spNextQ, plain: spPlain, row: spRow, clash: spClash, flip: spFlip, cardGo: spCardGo, bi: zhBigrams, get SPS() { return SPS; } } };
})();
