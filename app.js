'use strict';
// ライフパートナー — サーバー不要、データはこの端末の localStorage のみ
// 読み込み順: i18n.js（翻訳） → usage.js（Android の使用状況連携） → app.js

// ================================================================ 設定（言語・通貨）
const pref = {
  get(k) { try { return localStorage.getItem('subsc.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('subsc.' + k, v); } catch { /* 保存できない環境 */ } },
};
const navLang = (navigator.language || 'en').toLowerCase();
let lang = LANGS[pref.get('lang')] ? pref.get('lang') : (pickLang(navLang) || 'en');
const REGION_CUR = { JP: 'JPY', KR: 'KRW', US: 'USD', GB: 'GBP', MX: 'MXN', CO: 'COP', AR: 'ARS', CL: 'CLP', PE: 'PEN', CA: 'CAD', AU: 'AUD', IN: 'INR', BR: 'BRL',
  CN: 'CNY', TW: 'TWD', HK: 'HKD', SG: 'SGD', ID: 'IDR', VN: 'VND', TH: 'THB', CH: 'CHF', LU: 'EUR',
  ES: 'EUR', DE: 'EUR', FR: 'EUR', IT: 'EUR', NL: 'EUR', PT: 'EUR', IE: 'EUR', AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR' };
// 言語を切り替えたときの通貨（メニューで通貨を自分で選んだ後は、言語を変えても通貨は固定）
const LANG_CUR = { ja: 'JPY', en: 'USD', ko: 'KRW', es: 'EUR', 'zh-CN': 'CNY', 'zh-TW': 'TWD', pt: 'BRL', fr: 'EUR', de: 'EUR', id: 'IDR', vi: 'VND', th: 'THB' };
function defaultCurrency() {
  // zh-Hant-HK のような書き方でも、2文字の地域コードを取り出す
  const region = (navigator.language || '').split('-').slice(1).reverse().find(x => /^[a-z]{2}$/i.test(x))?.toUpperCase();
  return REGION_CUR[region] || LANG_CUR[lang] || 'USD';
}
let currency = CURRENCIES.includes(pref.get('currency')) ? pref.get('currency') : defaultCurrency();
// サンプルデータの金額を通貨に合わせるための、円からのおおよその換算率（サンプル専用。実データの換算には使わない）
const JPY_RATE = { JPY: 1, KRW: 9, USD: 0.0067, EUR: 0.0062, GBP: 0.0053, MXN: 0.12, COP: 27, ARS: 6, CLP: 6.3, PEN: 0.025, CAD: 0.0093, AUD: 0.01, INR: 0.56, BRL: 0.036,
  CNY: 0.048, TWD: 0.21, HKD: 0.052, SGD: 0.0089, IDR: 105, VND: 170, THB: 0.23, CHF: 0.0058 };
const LOCALES = { ja: 'ja-JP', en: 'en-US', ko: 'ko-KR', es: 'es-ES', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', id: 'id-ID', vi: 'vi-VN', th: 'th-TH' };
const locale = () => (navigator.language && pickLang(navigator.language) === lang && lang.length === 2 ? navigator.language : LOCALES[lang]);
// 小数を実際には使わない通貨（規格上は2桁でも、日常の値段は整数）
const NO_DECIMALS = ['IDR', 'TWD', 'VND', 'KRW', 'JPY', 'CLP'];
const curDigits = (c = currency) => (NO_DECIMALS.includes(c) ? 0 : new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions().maximumFractionDigits);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function t(key, p = {}) {
  if (p.n === 1 && I18N[lang] && has(I18N[lang], key + '_one')) key += '_one'; // 英語・スペイン語の単数形
  let s = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(p)) s = s.split(`{${k}}`).join(v);
  return s;
}

// ================================================================ 定数
// 鮮やかで見分けやすい10色。白文字との対比はすべて 3.9:1 以上（頭文字は太字・大きめなので 3:1 以上で読める）、
// ダークモードのカード（#182029）に対しても 3:1 以上
const CATS = [
  { id: 'video', color: '#dc3e42' }, { id: 'music', color: '#8e4ec6' }, { id: 'telecom', color: '#0b7bd8' },
  { id: 'cloud', color: '#0f8a7c' }, { id: 'ai', color: '#6e56cf' }, { id: 'game', color: '#d9580d' },
  { id: 'news', color: '#9a6c47' }, { id: 'health', color: '#3b8d4a' }, { id: 'insurance', color: '#c62f8c' },
  { id: 'life', color: '#76797e' },
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const catName = id => t('cat_' + id);
// 入力候補（料金は国や時期で変わるので、名前・カテゴリ・Android のパッケージ名だけ）。pre_ で始まるものは翻訳する
const PRESETS = [
  ['Netflix', 'video', 'com.netflix.mediaclient'], ['Amazon Prime Video', 'video', 'com.amazon.avod.thirdpartyclient'],
  ['Disney+', 'video', 'com.disney.disneyplus'], ['YouTube Premium', 'video', 'com.google.android.youtube'],
  ['U-NEXT', 'video', 'jp.unext.mediaplayer'], ['DAZN', 'video', 'com.dazn'], ['ABEMA', 'video', 'tv.abema'],
  ['Max', 'video', 'com.wbd.stream'], ['Crunchyroll', 'video', 'com.crunchyroll.crunchyroid'], ['TVING', 'video', 'net.cj.cjhv.gs.tving'],
  ['Spotify', 'music', 'com.spotify.music'], ['YouTube Music', 'music', 'com.google.android.apps.youtube.music'],
  ['Apple Music', 'music', 'com.apple.android.music'], ['Amazon Music', 'music', 'com.amazon.mp3'], ['Melon', 'music', 'com.iloen.melon'],
  ['Google One', 'cloud', 'com.google.android.apps.subscriptions.red'], ['Microsoft 365', 'cloud', 'com.microsoft.office.officehubrow'],
  ['Dropbox', 'cloud', 'com.dropbox.android'], ['Adobe Creative Cloud', 'cloud', ''], ['iCloud+', 'cloud', ''],
  ['ChatGPT Plus', 'ai', 'com.openai.chatgpt'], ['Claude Pro', 'ai', 'com.anthropic.claude'], ['Notion', 'ai', 'notion.id'],
  ['Nintendo Switch Online', 'game', 'com.nintendo.znca'], ['PlayStation Plus', 'game', 'com.scee.psxandroid'], ['Xbox Game Pass', 'game', 'com.gamepass'],
  ['Kindle Unlimited', 'news', 'com.amazon.kindle'], ['Duolingo', 'news', 'com.duolingo'],
  ['pre_phone', 'telecom', ''], ['pre_internet', 'telecom', ''], ['pre_wifi', 'telecom', ''],
  ['pre_news', 'news', ''], ['pre_magazine', 'news', ''], ['pre_gym', 'health', ''], ['pre_yoga', 'health', ''],
  ['pre_life', 'insurance', ''], ['pre_medical', 'insurance', ''], ['pre_car', 'insurance', ''],
  ['pre_power', 'life', ''], ['pre_gas', 'life', ''], ['pre_water', 'life', ''], ['pre_rent', 'life', ''], ['pre_parking', 'life', ''],
  // 地域のサービス（パッケージ名は未確認のため空。自動判定の対象外）
  ['iQIYI', 'video', ''], ['Tencent Video', 'video', ''], ['Bilibili', 'video', ''], ['KKBOX', 'music', ''], ['Vidio', 'video', ''],
  ['Globoplay', 'video', ''], ['Canal+', 'video', ''], ['RTL+', 'video', ''], ['FPT Play', 'video', ''], ['TrueID', 'video', ''],
];
const presetName = p => (p[0].startsWith('pre_') ? t(p[0]) : p[0]);
const USAGE_KEY = { often: 'uOften', sometimes: 'uSometimes', rarely: 'uRarely' };
const STATUS_KEY = { active: 'sActive', trial: 'sTrial', cancelling: 'sCancelling' };
const KEY = 'subsc.v1';

// ================================================================ 保存
let storageOK = true;
function loadItems() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw).items : [];
    return Array.isArray(list) ? list : [];
  } catch { storageOK = false; return []; }
}
function saveItems() {
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, items })); }
  catch { storageOK = false; $('storageWarn').hidden = false; }
}
let items = loadItems();
let sortKey = pref.get('sort') || 'monthly';

// ---------------- サンプルデータ（言語・通貨を変えると名前と金額も切り替える）
// [円での金額, カテゴリ, 周期, 状態, 何日後, 何ヶ月前, 使用頻度]
const SAMPLE_DEF = [
  [1490, 'video', 'month', 'active', 4, 0, 'often'], [990, 'video', 'month', 'active', 17, 0, 'rarely'],
  [1080, 'music', 'month', 'active', 9, 0, 'often'], [3278, 'telecom', 'month', 'active', 22, 0, 'often'],
  [5170, 'telecom', 'month', 'active', 25, 0, 'often'], [1300, 'cloud', 'year', 'active', 11, 11, 'sometimes'],
  [3000, 'ai', 'month', 'trial', 5, 0, 'sometimes'], [2400, 'game', 'year', 'active', 40, 12, 'rarely'],
  [980, 'news', 'month', 'active', 2, 0, 'rarely'], [7700, 'health', 'month', 'active', 1, 0, 'sometimes'],
  [2500, 'insurance', 'month', 'active', 27, 0, 'often'], [14900, 'cloud', 'year', 'active', 150, 12, 'often'],
];
function sampleAmount(i, cur = currency) {
  const rate = JPY_RATE[cur] || 1;
  const raw = SAMPLE_DEF[i][0] * rate;
  const digits = curDigits(cur);
  if (rate >= 5) return Math.round(raw / 100) * 100;          // ウォン・ペソなど桁の大きい通貨
  if (digits) return Math.max(0.99, Math.round(raw) - 0.01);   // ドル・ユーロなど（9.99 のような値段）
  return Math.round(raw / 10) * 10;                            // 円など
}
const sampleNames = l => (I18N[l] || I18N.en).samples.split('|');

// ================================================================ ユーティリティ
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => new Intl.NumberFormat(locale(), { style: 'currency', currency, minimumFractionDigits: curDigits(), maximumFractionDigits: curDigits() }).format(v || 0);
const moneyShort = v => new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(v || 0);
const roundAmt = (v, c = currency) => { const f = 10 ** curDigits(c); return Math.round((+v || 0) * f) / f; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : '');
const pct = v => new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 0 }).format(v);
const listJoin = arr => { try { return new Intl.ListFormat(locale(), { type: 'conjunction' }).format(arr); } catch { return arr.join(', '); } };

function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function fmtISO(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const fmtMD = d => new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric', weekday: 'short' }).format(d);
const fmtMDshort = d => new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric' }).format(d);
const fmtWeekday = d => new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(d);
const fmtMonth = d => new Intl.DateTimeFormat(locale(), { month: 'short' }).format(d);
function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
function addMonths(base, n) {
  const y = base.getFullYear(), m = base.getMonth() + n, day = base.getDate();
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(day, last));
}
function daysLabel(n) { return n === 0 ? t('today') : n === 1 ? t('tomorrow') : t('inDays', { n }); }
function agoLabel(ms) {
  const n = daysBetween(new Date(new Date(ms).setHours(0, 0, 0, 0)), today());
  return n <= 0 ? t('today') : t('daysAgo', { n });
}
function durationLabel(ms) {
  const min = Math.round(ms / 60000);
  return min >= 60 ? t('hours', { n: new Intl.NumberFormat(locale(), { maximumFractionDigits: min >= 600 ? 0 : 1 }).format(min / 60) }) : t('minutes', { n: min });
}

// 保存データ・バックアップの1件を検証して、決まった形にそろえる（壊れたデータや不正な値で画面が止まらないように）
const CYCLES = ['month', 'year', 'week', 'custom'];
const oneLine = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const multiLine = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n);
function cleanItem(s, seen, cur = currency) {
  try {
    if (!s || typeof s !== 'object') return null;
    const date = String(s.date ?? '');
    const name = oneLine(s.name, 100);
    if (!name || !parseDate(date)) return null;
    let id = String(s.id ?? '');
    if (!/^[a-z0-9]{4,32}$/i.test(id) || seen.has(id)) id = uid();
    seen.add(id);
    const a = s.auto && typeof s.auto === 'object' ? s.auto : null;
    const out = {
      id, name, category: has(CAT, s.category) ? s.category : 'life',
      amount: Math.min(1e9, Math.max(0, roundAmt(s.amount, cur))), cycle: CYCLES.includes(s.cycle) ? s.cycle : 'month',
      cycleMonths: Math.min(60, Math.max(1, Math.round(+s.cycleMonths || 1))), status: has(STATUS_KEY, s.status) ? s.status : 'active',
      date, usage: has(USAGE_KEY, s.usage) ? s.usage : 'often',
      payment: oneLine(s.payment, 100), url: safeUrl(oneLine(s.url, 500)), memo: multiLine(s.memo, 1000),
      pkg: /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i.test(String(s.pkg ?? '')) ? String(s.pkg) : '',
      lastUsed: parseDate(String(s.lastUsed ?? '')) ? String(s.lastUsed) : '',
      auto: a ? { totalMs: Math.max(0, +a.totalMs || 0), lastUsed: Math.max(0, +a.lastUsed || 0), checked: Math.max(0, +a.checked || 0) } : null,
    };
    // 解約予定にした日（節約の実績の起点）。解約予定でない項目には持たせない
    out.cancelledAt = out.status === 'cancelling' && parseDate(String(s.cancelledAt ?? '')) ? String(s.cancelledAt) : '';
    if (Number.isInteger(s.sample) && SAMPLE_DEF[s.sample]) out.sample = s.sample;
    return out;
  } catch { return null; }
}
// 解約予定なのに cancelledAt が無い項目（以前のデータ・古いバックアップ）は、今日を起点にする（過去分は数えない）
function fillCancelledAt(list) {
  let n = 0;
  list.forEach(s => { if (s.status === 'cancelling' && !s.cancelledAt) { s.cancelledAt = fmtISO(today()); n++; } });
  return n;
}
{ const seen = new Set(); items = items.map(s => cleanItem(s, seen)).filter(Boolean); }
if (fillCancelledAt(items)) saveItems();

// 削除した解約済み項目の実績（累計・年ペースに含め続ける）
const SAVED_MAX = 200;
function cleanSaved(x, cur = currency) {
  if (!x || typeof x !== 'object') return null;
  const date = String(x.date ?? ''), cancelledAt = String(x.cancelledAt ?? '');
  if (!parseDate(date) || !parseDate(cancelledAt)) return null;
  return {
    amount: Math.min(1e9, Math.max(0, roundAmt(x.amount, cur))),
    cycle: CYCLES.includes(x.cycle) ? x.cycle : 'month', cycleMonths: Math.min(60, Math.max(1, Math.round(+x.cycleMonths || 1))),
    date, cancelledAt,
  };
}
function cleanSavedList(list, cur) { return (Array.isArray(list) ? list : []).map(x => cleanSaved(x, cur)).filter(Boolean).slice(-SAVED_MAX); }
let saved = (() => { try { return cleanSavedList(JSON.parse(pref.get('saved') || '[]')); } catch { return []; } })();
function saveSaved() { saved = saved.slice(-SAVED_MAX); pref.set('saved', JSON.stringify(saved)); }
// 以前に作ったサンプル（印が付いていないもの）を、名前と金額が一致するときだけサンプルとして扱う
const LEGACY_SAMPLE_NAMES = { '光回線': 4 }; // 初期版のサンプル名
// 自分で入れた契約を誤ってサンプル扱いしないよう、移行は1回だけ行う
if (!pref.get('sampleMigrated')) items.forEach(s => {
  if (s.sample != null) return;
  const amountMatches = i => s.amount === SAMPLE_DEF[i][0] || CURRENCIES.some(c => Math.abs(sampleAmount(i, c) - s.amount) < 0.005);
  for (const l of Object.keys(I18N)) {
    const i = sampleNames(l).indexOf(s.name);
    if (i >= 0 && amountMatches(i)) { s.sample = i; return; }
  }
  const legacy = LEGACY_SAMPLE_NAMES[s.name];
  if (legacy != null && amountMatches(legacy)) s.sample = legacy;
});
pref.set('sampleMigrated', '1');
// サンプルの名前と金額を、今の言語・通貨に合わせる（自分で編集したものは対象外）
function syncSamples() {
  items.forEach(s => {
    if (s.sample == null || !SAMPLE_DEF[s.sample]) return;
    s.name = sampleNames(lang)[s.sample];
    s.amount = sampleAmount(s.sample);
  });
}
syncSamples();

// ================================================================ 計算
const isActive = s => s.status !== 'cancelling';
function cycleText(s) { return s.cycle === 'custom' ? t('cyc_custom', { n: s.cycleMonths }) : t('cyc_' + s.cycle); }
function priceText(s) { return t('price_' + s.cycle, { a: money(s.amount), n: s.cycleMonths }); }
function monthly(s) {
  const a = +s.amount || 0;
  if (s.cycle === 'year') return a / 12;
  if (s.cycle === 'week') return (a * 52) / 12;
  if (s.cycle === 'custom') return a / Math.max(1, +s.cycleMonths || 1);
  return a;
}
// 課金の起点日（無料体験中は体験終了日＝課金開始日）
const anchor = s => parseDate(s.date);

// from〜to（両端含む）に入る支払日の一覧
function paymentsBetween(s, from, to) {
  const base = anchor(s);
  if (!base || !isActive(s)) return [];
  const out = [];
  if (s.cycle === 'week') {
    let d = new Date(base);
    if (d < from) d.setDate(d.getDate() + Math.ceil(daysBetween(d, from) / 7) * 7);
    for (; d <= to; d.setDate(d.getDate() + 7)) if (d >= from) out.push(new Date(d));
    return out;
  }
  const step = s.cycle === 'year' ? 12 : s.cycle === 'custom' ? Math.max(1, +s.cycleMonths || 1) : 1;
  let k = 0;
  if (base < from) {
    const months = (from.getFullYear() - base.getFullYear()) * 12 + from.getMonth() - base.getMonth();
    k = Math.max(0, Math.floor(months / step) - 1);
  }
  for (let i = 0; i < 1000; i++, k++) {
    const d = addMonths(base, k * step);
    if (d > to) break;
    if (d >= from) out.push(d);
  }
  return out;
}
function nextPayment(s) {
  const tdy = today();
  const far = new Date(tdy); far.setFullYear(far.getFullYear() + 6);
  return paymentsBetween(s, tdy, far)[0] || null;
}
// 最後に使った日（自動判定 > 「使った」ボタンの記録）
function lastUsedMs(s) {
  if (s.pkg && s.auto && s.auto.checked) return s.auto.lastUsed || 0;
  const d = parseDate(s.lastUsed);
  return d ? d.getTime() : null;
}

// 解約予定にした翌日〜今日に来るはずだった支払い（回数 × 金額）。解約予定は paymentsBetween が空を返すので、利用中とみなして数える
function savedSoFar(s) {
  const from = parseDate(s.cancelledAt);
  if (!from) return 0;
  from.setDate(from.getDate() + 1);
  const tdy = today();
  if (from > tdy) return 0;
  return paymentsBetween({ ...s, status: 'active' }, from, tdy).length * (+s.amount || 0);
}

function stats() {
  const act = items.filter(isActive);
  const done = items.filter(s => s.cancelledAt).concat(saved);
  const m = act.reduce((a, s) => a + monthly(s), 0);
  const rarely = act.filter(s => s.usage === 'rarely');
  const sometimes = act.filter(s => s.usage === 'sometimes');
  const cancelling = items.filter(s => !isActive(s));
  return {
    monthly: m, yearly: m * 12, count: act.length,
    saveYear: rarely.reduce((a, s) => a + monthly(s), 0) * 12,
    rarely, sometimes,
    cancellingMonthly: cancelling.reduce((a, s) => a + monthly(s), 0), cancelling,
    savedTotal: done.reduce((a, s) => a + savedSoFar(s), 0),
    savedYearPace: done.reduce((a, s) => a + monthly(s), 0) * 12,
  };
}

// ================================================================ 画面の固定文言
const APP_VERSION = '0.6 beta';
function applyStaticText() {
  document.documentElement.lang = lang;
  document.title = t('appName');
  document.querySelector('meta[name=description]').content = t('emptyText');
  applyManifest();
  document.querySelectorAll('[data-i18n]').forEach(el => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll('[data-i18n-html]').forEach(el => (el.innerHTML = t(el.dataset.i18nHtml)));
  document.querySelectorAll('[data-i18n-ph]').forEach(el => (el.placeholder = t(el.dataset.i18nPh)));
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $('privacyLink').href = `privacy.html?lang=${lang}`;
  $('verText').textContent = APP_VERSION;
  $('langSel').innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('langSel').value = lang;
  const curName = c => { try { return new Intl.DisplayNames([locale()], { type: 'currency' }).of(c); } catch { return c; } };
  $('curSel').innerHTML = CURRENCIES.map(c => `<option value="${c}">${c} — ${esc(curName(c))}</option>`).join('');
  $('curSel').value = currency;
  $('curLabel').textContent = `(${currency})`;
  $('catSelect').innerHTML = CATS.map(c => `<option value="${c.id}">${esc(catName(c.id))}</option>`).join('');
  $('presets').innerHTML = PRESETS.map(p => `<option value="${esc(presetName(p))}">`).join('');
  applyTabChrome();
}

// ホーム画面に追加したときのアプリ名も、今の言語にする
let manifestUrl = null;
function applyManifest() {
  if (!/^https?:$/.test(location.protocol)) return;
  const base = new URL('./', location.href).href;
  const m = {
    name: t('appName'), short_name: t('appName'), description: t('emptyText'), lang,
    start_url: base, scope: base, display: 'standalone', background_color: '#f3f6fa', theme_color: '#f3f6fa',
    icons: [{ src: base + 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
  if (manifestUrl) URL.revokeObjectURL(manifestUrl);
  manifestUrl = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
  document.querySelector('link[rel=manifest]').href = manifestUrl;
}

// ================================================================ タブ（location.hash で切り替え。戻るボタンで前のタブへ）
const TABS = ['home', 'stats', 'schedule', 'settings'];
const TAB_KEY = { home: 'tabHome', stats: 'tabStats', schedule: 'tabSchedule', settings: 'tabSettings' };
const hashTab = () => location.hash.slice(1);
let tab = TABS.includes(hashTab()) ? hashTab() : 'home';
// 未知のハッシュ（または無し）は #home にそろえる。履歴は増やさない
if (hashTab() !== tab) history.replaceState(null, '', '#' + tab);

function applyTabChrome() {
  TABS.forEach(k => ($('view-' + k).hidden = k !== tab));
  document.querySelectorAll('.tabbar [data-tab]').forEach(a => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('pageTitle').textContent = tab === 'home' ? t('appName') : t(TAB_KEY[tab]);
  $('fab').hidden = !(tab === 'home' || tab === 'schedule');
  closeFab();
}
window.addEventListener('hashchange', () => {
  // 戻る操作でタブが変わったら、開いている入力画面も閉じる
  closeForm(); closeQuick();
  const next = TABS.includes(hashTab()) ? hashTab() : 'home';
  if (hashTab() !== next) history.replaceState(null, '', '#' + next);
  if (next === tab) return;
  tab = next;
  applyTabChrome();
  render();
  window.scrollTo(0, 0);
});

// ---------------- 追加ボタン（まとめて登録 / 1件ずつ登録 の小さなメニュー）
function closeFab() {
  if ($('fabMenu').hidden) return;
  $('fabMenu').hidden = true;
  $('fab').setAttribute('aria-expanded', 'false');
}
$('fab').addEventListener('click', e => {
  e.stopPropagation();
  const open = $('fabMenu').hidden;
  $('fabMenu').hidden = !open;
  $('fab').setAttribute('aria-expanded', String(open));
  if (open) $('fabMenu').querySelector('button').focus();
});
document.addEventListener('click', e => { if (!e.target.closest('#fabMenu') && !e.target.closest('#fab')) closeFab(); });

// ================================================================ 描画
// 線のアイコン（絵文字は使わない）
const ICON = {
  chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
  check: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  wallet: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17M15.5 14.5h2"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
const initial = name => esc((Array.from(String(name).trim())[0] || '?').toUpperCase());
const avatar = (s, cls = '') => `<span class="avatar ${cls}" style="background:${CAT[s.category]?.color}" aria-hidden="true">${initial(s.name)}</span>`;

let permState = { granted: false, checked: false };
function render() {
  $('storageWarn').hidden = storageOK;
  if (tab === 'settings') return;
  const el = $('view-' + tab);
  if (!items.length) {
    el.innerHTML = tab === 'home' ? emptyHtml() : `
      <section class="card empty mini">
        <div class="empty-ill">${ICON.wallet}</div>
        <h2>${t('noItems')}</h2>
        <p>${t('noItemsText')}</p>
        <a class="btn primary" href="#home">${t('goHome')}</a>
      </section>`;
    return;
  }
  const st = stats();
  if (tab === 'home') {
    const al = alertsList();
    el.innerHTML = `
      ${permBannerHtml()}
      ${summaryHtml(st)}
      ${al.length ? `<section class="card">
        <div class="sec-row"><h2 class="sec">${t('secAlerts')} <small>${t('listCount', { n: al.length })}</small></h2>
          <a class="link" href="#schedule">${t('seeAll')}${ICON.chev}</a></div>
        ${alertsHtml(al.slice(0, 3), true)}
      </section>` : ''}
      <section class="card">
        <h2 class="sec">${t('secList')} <small>${t('listCount', { n: items.length })}</small></h2>
        <div class="chips sort" role="group" aria-label="${esc(t('sortLabel'))}">
          ${['monthly', 'next', 'usage', 'category'].map(k => `<button type="button" class="chip" data-sort="${k}" aria-pressed="${sortKey === k}">${t('sort' + k[0].toUpperCase() + k.slice(1))}</button>`).join('')}
        </div>
        ${listHtml()}
      </section>`;
  } else if (tab === 'stats') {
    el.innerHTML = `
      <section class="card">
        <h2 class="sec">${t('secCat')} <small>${t('secCatSub')}</small></h2>
        ${donutHtml()}
      </section>
      <section class="card bars">
        <h2 class="sec">${t('secBars')} <small>${t('secBarsSub')}</small></h2>
        <div id="bars"></div>
      </section>
      <section class="card">
        <h2 class="sec">${t('secReview')}${st.saveYear ? ` <small>${t('sumSave')} ${money(st.saveYear)} · ${t('sumSaveSub', { n: st.rarely.length })}</small>` : ''}${st.savedYearPace > 0 ? ` <small class="saved-total num">${t('secSavedTotal', { a: money(st.savedTotal) })}</small>` : ''}</h2>
        ${reviewHtml(st)}
      </section>
      <section class="card">
        <h2 class="sec">${t('secInsight')}</h2>
        ${insightHtml(st)}
      </section>`;
    drawBars();
  } else if (tab === 'schedule') {
    const al = alertsList();
    el.innerHTML = `
      <section class="card">
        <h2 class="sec">${t('secAlerts')}${al.length ? ` <small>${t('listCount', { n: al.length })}</small>` : ''}</h2>
        ${al.length ? alertsHtml(al) : `<p class="muted" style="margin:0">${t('alertsNone')}</p>`}
      </section>
      <section class="card">
        <h2 class="sec">${t('secNext')} <small>${t('secNextSub')}</small></h2>
        ${upcomingHtml()}
      </section>`;
  }
}

function emptyHtml() {
  return `${permBannerHtml()}
    <section class="card empty">
      <div class="empty-ill">${ICON.wallet}</div>
      <h2>${t('emptyTitle')}</h2>
      <p>${t('emptyText')}</p>
      <ul class="checks"><li>${ICON.check}<span>${t('feat1')}</span></li><li>${ICON.check}<span>${t('feat2')}</span></li><li>${ICON.check}<span>${t('feat3')}</span></li></ul>
      <div class="btns">
        <button class="btn primary" data-act="quick">${t('quickAdd')}</button>
        <button class="btn" data-act="add">${t('emptyAdd')}</button>
        <button class="btn ghost" data-act="sample">${t('emptySample')}</button>
      </div>
    </section>`;
}

function permBannerHtml() {
  if (!Usage.available || !permState.checked || permState.granted || !items.some(s => s.pkg)) return '';
  const later = +pref.get('permLater') || 0;
  if (Date.now() - later < 7 * 86400000) return '';
  return `<section class="card perm"><b>${t('permTitle')}</b><p>${t('permText')}</p>
    <div class="perm-btns"><button class="btn primary" data-act="perm">${t('permBtn')}</button><button class="btn" data-act="permLater">${t('permLater')}</button></div></section>`;
}

// 合計カード（月額換算を大きく、その下に年額・1日あたり・件数）
function summaryHtml(st) {
  return `<section class="card total">
    <div class="total-label">${t('sumMonthlyEq')}</div>
    <div class="total-amount num">${money(st.monthly)}</div>
    <dl class="total-sub">
      <div><dt>${t('sumYearly')}</dt><dd class="num">${money(st.yearly)}</dd></div>
      <div><dt>${t('sumPerDay')}</dt><dd class="num">${money(st.yearly / 365)}</dd></div>
      <div><dt>${t('sumContracts')}</dt><dd class="num">${t('listCount', { n: st.count })}</dd></div>
    </dl>
    ${st.cancelling.length ? `<p class="total-note">${t('sumCancel')}: ${t('sumCancelVal', { n: st.cancelling.length })} · ${t('sumCancelSub', { a: money(st.cancellingMonthly) })}</p>` : ''}
    ${st.savedYearPace > 0 ? `<p class="total-saved"><span class="ts-label">${t('sumSavedLabel')}</span>
      <span class="ts-val"><b class="num">${t('sumSavedTotal', { a: money(st.savedTotal) })}</b> · <span class="num">${t('sumSavedPace', { a: money(st.savedYearPace) })}</span></span></p>` : ''}
  </section>`;
}

// 要確認の一覧（近い順）
function alertsList() {
  const tdy = today();
  const list = [];
  for (const s of items) {
    // 体験終了日を過ぎても「無料体験中」のままの契約
    if (s.status === 'trial' && anchor(s) && anchor(s) < tdy) {
      list.push({ s, d: -1, kind: 'trial', tag: t('tagTrial'), text: t('alTrialPast', { date: fmtMD(anchor(s)) }), when: t('daysAgo', { n: daysBetween(anchor(s), tdy) }) });
      continue;
    }
    const next = nextPayment(s);
    if (!next) continue;
    const d = daysBetween(tdy, next);
    const p = { date: fmtMD(next), a: money(s.amount), price: priceText(s), cycle: cycleText(s) };
    if (s.status === 'trial' && d <= 14) list.push({ s, d, kind: 'trial', tag: t('tagTrial'), text: t('alTrial', p) });
    else if (s.usage === 'rarely' && d <= 10) list.push({ s, d, kind: 'review', tag: t('tagRarely'), text: t('alRarely', p) });
    else if ((s.cycle === 'year' || (s.cycle === 'custom' && s.cycleMonths >= 3)) && d <= 14) list.push({ s, d, kind: 'renew', tag: t('tagYearly'), text: t('alYearly', p) });
  }
  return list.sort((a, b) => a.d - b.d);
}
function alertsHtml(list, compact = false) {
  return `<div class="alert-list ${compact ? 'compact' : ''}">${list.map(a => `
    <div class="alert" data-id="${esc(a.s.id)}" tabindex="0">
      <span class="atag ${a.kind}">${a.tag}</span>
      <span class="msg"><b>${esc(a.s.name)}</b> ${a.text}</span>
      <span class="when ${a.d <= 3 ? 'soon' : ''}">${a.when || daysLabel(a.d)}</span>
    </div>`).join('')}</div>`;
}

// 今後30日の支払い（日付ごとにまとめる）
function upcomingHtml() {
  const tdy = today(), end = new Date(tdy); end.setDate(end.getDate() + 30);
  const pays = items.flatMap(s => paymentsBetween(s, tdy, end).map(d => ({ s, d }))).sort((a, b) => a.d - b.d);
  if (!pays.length) return `<p class="muted" style="margin:0">${t('nextNone')}</p>`;
  const total = pays.reduce((a, p) => a + (+p.s.amount || 0), 0);
  const groups = [];
  for (const p of pays) {
    const last = groups[groups.length - 1];
    if (last && last.d.getTime() === p.d.getTime()) last.list.push(p.s); else groups.push({ d: p.d, list: [p.s] });
  }
  return `<p class="sumline">${t('nextTotal', { a: money(total), n: pays.length })}</p>
    ${groups.map(g => {
      const n = daysBetween(tdy, g.d);
      return `<div class="day-group">
        <h3 class="day-head"><span>${esc(fmtMD(g.d))}</span><span class="days ${n <= 3 ? 'soon' : ''}">${daysLabel(n)}</span>
          ${g.list.length > 1 ? `<span class="day-sum num">${money(g.list.reduce((a, s) => a + (+s.amount || 0), 0))}</span>` : ''}</h3>
        <ul class="pay-list">${g.list.map(s => `<li data-id="${esc(s.id)}" tabindex="0">
          ${avatar(s, 'sm')}
          <div class="nm"><b>${esc(s.name)}</b>
            <small>${esc(catName(s.category))} · ${cycleText(s)}${s.status === 'trial' ? ' · ' + t('trialToPaid') : ''}${s.payment ? ' · ' + esc(s.payment) : ''}</small></div>
          <span class="amt num">${money(s.amount)}</span>
        </li>`).join('')}</ul>
      </div>`;
    }).join('')}`;
}

function reviewHtml(st) {
  const list = [...st.rarely, ...st.sometimes].sort((a, b) =>
    (a.usage === 'rarely' ? 0 : 1) - (b.usage === 'rarely' ? 0 : 1) || monthly(b) - monthly(a));
  if (!list.length) return `<p class="muted" style="margin:0">${t('reviewNone')}</p>`;
  return `<ul class="review">${list.map(s => `
    <li data-id="${esc(s.id)}" tabindex="0">
      ${avatar(s, 'sm')}
      <div class="nm"><div>${esc(s.name)} <span class="usage ${s.usage}">${t(USAGE_KEY[s.usage])}</span></div>
        <small>${priceText(s)}</small>${usageInfoHtml(s)}</div>
      <div class="r"><div class="save-amt num">${t('perYearAmt', { a: money(monthly(s) * 12) })}</div>
        <button class="btn sm" data-cancel="${esc(s.id)}">${t('markCancel')}</button></div>
    </li>`).join('')}</ul>`;
}

function catTotals() {
  const m = {};
  items.filter(isActive).forEach(s => (m[s.category] = (m[s.category] || 0) + monthly(s)));
  return CATS.filter(c => m[c.id]).map(c => ({ ...c, v: m[c.id] })).sort((a, b) => b.v - a.v);
}
// カテゴリ別のドーナツグラフ（月額換算）と凡例
function donutHtml() {
  const cats = catTotals();
  const total = cats.reduce((a, c) => a + c.v, 0);
  if (!total) return `<p class="muted" style="margin:0">${t('treemapNone')}</p>`;
  const R = 70, SW = 26, C = 2 * Math.PI * R;
  const gap = cats.length > 1 ? 2 : 0; // 区切りのすき間
  let off = 0;
  const arcs = cats.map(c => {
    const len = (c.v / total) * C;
    const seg = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${c.color}" stroke-width="${SW}"
      stroke-dasharray="${Math.max(0.01, len - gap)} ${C}" stroke-dashoffset="${-off}"><title>${esc(catName(c.id))} ${money(c.v)}${t('perMonth')} (${pct(c.v / total)})</title></circle>`;
    off += len;
    return seg;
  }).join('');
  return `<div class="donut-wrap">
      <svg viewBox="0 0 200 200" role="img" aria-label="${esc(t('secCat'))}">
        <circle cx="100" cy="100" r="${R}" fill="none" style="stroke:var(--card-2)" stroke-width="${SW}"/>
        <g transform="rotate(-90 100 100)">${arcs}</g>
      </svg>
      <div class="donut-center"><small>${t('donutLabel')}</small><b class="num">${money(total)}</b></div>
    </div>
    <ul class="legend-list">${cats.map(c => `
      <li><span class="dot" style="background:${c.color}"></span><span class="lg-name">${esc(catName(c.id))}</span>
        <span class="lg-amt num">${money(c.v)}<small class="muted">${t('perMonth')}</small></span><span class="lg-pct num">${pct(c.v / total)}</span></li>`).join('')}
    </ul>`;
}

function insightHtml(st) {
  const tips = [];
  const groups = {};
  items.filter(isActive).forEach(s => (groups[s.category] = (groups[s.category] || []).concat(s)));
  for (const [cat, arr] of Object.entries(groups)) {
    if (arr.length >= 2 && ['video', 'music', 'cloud', 'ai', 'game', 'news'].includes(cat))
      tips.push(t('insDup', { cat: esc(catName(cat)), n: arr.length, a: money(arr.reduce((a, s) => a + monthly(s), 0)) }));
  }
  const yearly = items.filter(s => isActive(s) && s.cycle === 'year');
  if (yearly.length) tips.push(t('insYearly', { n: yearly.length, a: money(yearly.reduce((a, s) => a + (+s.amount || 0), 0)) }));
  const trials = items.filter(s => s.status === 'trial');
  if (trials.length) tips.push(t('insTrial', { n: trials.length }));
  const unused = items.filter(s => { const l = lastUsedMs(s); return isActive(s) && l != null && Date.now() - l > 30 * 86400000; });
  if (unused.length) tips.push(t('insUnused', { names: listJoin(unused.map(s => esc(s.name))) }));
  if (st.saveYear > 0) tips.push(t('insTenYears', { a: money(st.saveYear * 10) }));
  return tips.length ? `<ul class="notes">${tips.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="muted" style="margin:0">${t('insNone')}</p>`;
}

// 使用状況の補足表示（自動判定 or 「使った」の記録）
function usageInfoHtml(s) {
  if (s.pkg && s.auto && s.auto.checked) {
    return `<small class="uinfo">${s.auto.lastUsed ? t('autoUsage', { h: durationLabel(s.auto.totalMs || 0), when: agoLabel(s.auto.lastUsed) }) : t('autoNever')}</small>`;
  }
  const l = lastUsedMs(s);
  return l ? `<small class="uinfo">${t('lastUsed', { when: agoLabel(l) })}</small>` : '';
}

function listHtml() {
  const usageRank = { rarely: 0, sometimes: 1, often: 2 };
  const by = {
    monthly: (a, b) => isActive(b) - isActive(a) || monthly(b) - monthly(a),
    next: (a, b) => (nextPayment(a) || Infinity) - (nextPayment(b) || Infinity),
    usage: (a, b) => usageRank[a.usage] - usageRank[b.usage] || monthly(b) - monthly(a),
    category: (a, b) => CATS.indexOf(CAT[a.category]) - CATS.indexOf(CAT[b.category]) || monthly(b) - monthly(a),
  }[sortKey] || ((a, b) => monthly(b) - monthly(a));
  return `<div class="items">${[...items].sort(by).map(s => {
    const next = nextPayment(s);
    const url = safeUrl(s.url);
    const autoLinked = s.pkg && s.auto && s.auto.checked;
    const meta = [esc(catName(s.category)), cycleText(s)];
    if (next) meta.push(t('nextOn', { date: esc(fmtMDshort(next)) }));
    const badges = [
      s.status !== 'active' ? `<span class="badge ${s.status}">${t(STATUS_KEY[s.status])}</span>` : '',
      s.usage === 'rarely' ? `<span class="badge rarely">${t('uRarely')}</span>` : '',
      url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" data-link>${t('manage')}</a>` : '',
    ].join('');
    return `<div class="item ${isActive(s) ? '' : 'cancelled'}" data-id="${esc(s.id)}" tabindex="0">
      ${avatar(s)}
      <div class="item-main">
        <b class="item-name">${esc(s.name)}</b>
        <small class="item-meta">${meta.join(' · ')}</small>
        <div class="badges">${badges}</div>
        ${usageInfoHtml(s)}
      </div>
      <div class="item-amt">
        <b class="num">${money(s.amount)}</b>
        ${s.cycle !== 'month' ? `<small class="num">${t('monthlyEq', { a: money(monthly(s)) })}</small>` : ''}
        ${isActive(s) && !autoLinked ? `<button class="btn sm used" data-used="${esc(s.id)}">${t('usedBtn')}</button>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

// ---------------- 12ヶ月の支払い予定（月ごとの合計の折れ線グラフ）
function drawBars() {
  const el = $('bars');
  if (!el) return;
  const tdy = today();
  const months = Array.from({ length: 12 }, (_, i) => new Date(tdy.getFullYear(), tdy.getMonth() + i, 1));
  const data = months.map(m => {
    const from = m < tdy ? tdy : m, to = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    const byCat = {};
    items.forEach(s => paymentsBetween(s, from, to).forEach(() => (byCat[s.category] = (byCat[s.category] || 0) + (+s.amount || 0))));
    return { m, byCat, total: Object.values(byCat).reduce((a, v) => a + v, 0) };
  });
  const max = Math.max(...data.map(d => d.total), 1);
  const peak = data.reduce((a, d) => (d.total > a.total ? d : a), data[0]);
  // 折れ線グラフ（月ごとの合計）。目盛り線3本、点にカーソルを合わせると金額
  const W = 400, H = 210, L = 16, R = 16, T = 26, B = 26;
  const step = (W - L - R) / 11;
  const css = getComputedStyle(document.documentElement);
  const muted = css.getPropertyValue('--muted').trim(), accent = css.getPropertyValue('--accent').trim();
  const border = css.getPropertyValue('--border').trim(), card = css.getPropertyValue('--card').trim();
  const px = i => L + i * step;
  const py = v => H - B - (v / max) * (H - T - B);
  const pts = data.map((d, i) => [px(i), py(d.total)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${px(11).toFixed(1)},${H - B} L${px(0).toFixed(1)},${H - B} Z`;
  const grid = [0, 0.5, 1].map(f => {
    const y = H - B - f * (H - T - B);
    return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${border}" stroke-width="1" ${f ? 'stroke-dasharray="3 4"' : ''}/>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('secBars'))}">
    <defs><linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${accent}" stop-opacity=".22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}
    <path d="${area}" fill="url(#lineFill)"/>
    <path d="${line}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${data.map((d, i) => {
      const [x, y] = pts[i];
      const isPeak = d === peak && d.total > 0;
      const label = isPeak || i === 0; // 数字は今月と最も多い月だけ（重なりを防ぐ）
      return `<circle cx="${x}" cy="${y}" r="${isPeak ? 5 : 3.5}" fill="${isPeak ? accent : card}" stroke="${accent}" stroke-width="2"><title>${esc(fmtMonth(d.m))} ${money(d.total)}</title></circle>
        ${label && d.total ? `<text x="${Math.min(W - 18, Math.max(18, x))}" y="${y - 10}" text-anchor="middle" font-size="11" fill="${isPeak ? accent : muted}" font-weight="${isPeak ? 700 : 500}">${moneyShort(d.total)}</text>` : ''}
        <text x="${x}" y="${H - 8}" text-anchor="middle" font-size="11" fill="${muted}">${esc(fmtMonth(d.m))}</text>
        ${d.m.getMonth() === 0 && i > 0 ? `<text x="${x}" y="${T - 14}" text-anchor="middle" font-size="10" fill="${muted}">${d.m.getFullYear()}</text>` : ''}`;
    }).join('')}
  </svg>
  <p class="sumline">${t('barsPeak', { m: esc(fmtMonth(peak.m)), a: money(peak.total) })}</p>`;
}

// ================================================================ フォーム
const form = $('form');
const field = n => form.elements.namedItem(n);
let editingId = null;
const segVal = id => $(id).querySelector('.on')?.dataset.v;
function setSeg(id, v) { $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }

field('name').addEventListener('input', async () => {
  const p = PRESETS.find(x => presetName(x) === field('name').value.trim());
  if (!p) return;
  field('category').value = p[1];
  if (p[2] && Usage.available) {
    const apps = await Usage.listApps();
    if (apps.some(a => a.package === p[2])) field('pkg').value = p[2];
  }
});
['cycleSeg', 'statusSeg', 'usageSeg'].forEach(id => $(id).addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  setSeg(id, b.dataset.v);
  syncForm();
}));
function syncForm() {
  $('customWrap').hidden = segVal('cycleSeg') !== 'custom';
  field('cycleMonths').disabled = $('customWrap').hidden; // 隠れている欄は入力チェックの対象にしない
  const trial = segVal('statusSeg') === 'trial';
  $('dateLabel').textContent = trial ? t('fDateTrial') : t('fDate');
  $('dateHint').textContent = trial ? t('fDateHintTrial') : t('fDateHint');
}

async function fillAppPicker(selected) {
  $('appField').hidden = !Usage.available;
  if (!Usage.available) return;
  const apps = await Usage.listApps();
  const sel = field('pkg');
  sel.innerHTML = `<option value="">${esc(t('fAppNone'))}</option>` + apps.map(a => `<option value="${esc(a.package)}">${esc(a.label)}</option>`).join('');
  // 一覧にない（アンインストール済みなど）パッケージも選択状態を保つ
  if (selected && !apps.some(a => a.package === selected)) sel.insertAdjacentHTML('beforeend', `<option value="${esc(selected)}">${esc(selected)}</option>`);
  sel.value = selected || '';
}

function openForm(s) {
  editingId = s?.id || null;
  form.reset();
  $('formTitle').textContent = s ? t('formEdit') : t('formAdd');
  $('deleteBtn').hidden = !s;
  field('name').value = s?.name || '';
  field('category').value = s?.category || 'video';
  field('amount').value = s?.amount ?? '';
  field('cycleMonths').value = s?.cycleMonths || 3;
  field('date').value = s?.date || fmtISO(today());
  field('payment').value = s?.payment || '';
  field('url').value = s?.url || '';
  field('memo').value = s?.memo || '';
  form.querySelector('details').open = !!(s && (s.payment || s.url || s.memo));
  setSeg('cycleSeg', s?.cycle || 'month');
  setSeg('statusSeg', s?.status || 'active');
  setSeg('usageSeg', s?.usage || 'often');
  syncForm();
  fillAppPicker(s?.pkg || '');
  formOpener = document.activeElement;
  $('modalBg').classList.add('open');
  setTimeout(() => (s ? field('amount') : field('name')).focus(), 50);
}
let formOpener = null;
function closeForm() {
  if (!$('modalBg').classList.contains('open')) return;
  $('modalBg').classList.remove('open');
  if (formOpener && document.contains(formOpener)) formOpener.focus();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const old = items.find(x => x.id === editingId);
  const pkg = Usage.available ? field('pkg').value : (old?.pkg || '');
  const s = {
    id: editingId || uid(),
    name: field('name').value.trim().slice(0, 100),
    category: CAT[field('category').value] ? field('category').value : 'life',
    amount: Math.min(1e9, Math.max(0, roundAmt(field('amount').value))),
    cycle: segVal('cycleSeg'),
    cycleMonths: Math.min(60, Math.max(1, Math.round(+field('cycleMonths').value || 1))),
    status: segVal('statusSeg'),
    date: field('date').value,
    usage: segVal('usageSeg'),
    payment: oneLine(field('payment').value, 100),
    url: safeUrl(field('url').value.trim()).slice(0, 500),
    memo: multiLine(field('memo').value.trim(), 1000),
    pkg,
    lastUsed: old?.lastUsed || '',
    auto: old && old.pkg === pkg ? old.auto : null,
    // 解約予定に変えたら今日、元から解約予定なら既存の日を保持、それ以外に戻したら消す
    cancelledAt: segVal('statusSeg') !== 'cancelling' ? '' : old?.status === 'cancelling' && old.cancelledAt ? old.cancelledAt : fmtISO(today()),
  };
  if (!s.name || !parseDate(s.date)) return;
  const i = items.findIndex(x => x.id === s.id);
  if (i >= 0) items[i] = s; else items.push(s);
  saveItems();
  closeForm();
  render();
  toast(i >= 0 ? t('tSaved') : t('tAdded', { name: s.name }));
  if (pkg) refreshUsage();
});
$('deleteBtn').onclick = () => {
  const s = items.find(x => x.id === editingId);
  if (!s || !confirm(t('cDelete', { name: s.name }))) return;
  items = items.filter(x => x.id !== editingId);
  // 解約済みの実績は削除しても残す
  if (s.cancelledAt && s.sample == null) {
    const k = cleanSaved(s);
    if (k) { saved.push(k); saveSaved(); }
  }
  saveItems(); closeForm(); render();
  toast(t('tDeleted'));
};
$('modalBg').addEventListener('click', e => { if (e.target === $('modalBg') || e.target.closest('[data-close]')) closeForm(); });

// ================================================================ まとめて登録（初回のかんたん入力）
// 手順1で候補を選び、手順2で金額と支払日だけ入れて一度に登録する。料金は国や時期で変わるので候補には持たせない
const QUICK_FIRST = { ja: ['U-NEXT', 'ABEMA'], ko: ['TVING', 'Melon'], 'zh-CN': ['iQIYI', 'Tencent Video', 'Bilibili'], 'zh-TW': ['KKBOX', 'iQIYI'],
  pt: ['Globoplay'], fr: ['Canal+'], de: ['RTL+'], id: ['Vidio'], vi: ['FPT Play'], th: ['TrueID'] }; // 言語ごとに先に出す地域のサービス
let quick = null; // { step, sel: Set<key>, custom: [{ key, name }], vals: { key: { amount, cycle, day, usage } } }
let quickBusy = false;

function quickPresets() {
  const first = QUICK_FIRST[lang] || [];
  const rank = p => (first.includes(p[0]) ? first.indexOf(p[0]) : first.length);
  return PRESETS.map((p, i) => ({ key: 'p' + i, p })).sort((a, b) => rank(a.p) - rank(b.p));
}
function quickEntry(key) {
  if (key[0] === 'p') { const p = PRESETS[+key.slice(1)]; return p ? { key, name: presetName(p), category: p[1], pkg: p[2] } : null; }
  const c = quick.custom.find(x => x.key === key);
  return c ? { key, name: c.name, category: 'life', pkg: '' } : null;
}
// 選んだものを、手順1の並び順（カテゴリ順 → その他）で返す
function quickSelected() {
  const order = CATS.flatMap(c => quickPresets().filter(x => x.p[1] === c.id).map(x => x.key)).concat(quick.custom.map(c => c.key));
  return order.filter(k => quick.sel.has(k)).map(quickEntry).filter(Boolean);
}
// 金額の入力値 → 今の通貨の桁で丸めた金額（空欄・不正・0 は 0）
function quickAmt(v) {
  const n = +v;
  return v !== '' && Number.isFinite(n) ? Math.min(1e9, Math.max(0, roundAmt(n))) : 0;
}
// 支払日 D → 今日より後で最初に来る D 日（その月に D 日が無ければ最終日）。空欄なら今日
// 支払日 D（1〜31日）から、契約の起点日を決める
// 月払い: D 日がある直近の月（過去でもよい）を起点にして、短い月の末日で D の情報が消えないようにする
// 年払い: 今日以降で最初に来る D 日（その月に無ければ月末）
function quickDate(v, cycle = 'month') {
  const tdy = today();
  const n = Math.round(+v);
  if (v === '' || !Number.isFinite(n)) return tdy;
  const day = Math.min(31, Math.max(1, n));
  const y = tdy.getFullYear(), m = tdy.getMonth();
  if (cycle === 'month') {
    for (let k = 0; k < 12; k++) {
      if (new Date(y, m - k + 1, 0).getDate() >= day) return new Date(y, m - k, day);
    }
  }
  const on = mm => new Date(y, mm, Math.min(day, new Date(y, mm + 1, 0).getDate()));
  return on(m) >= tdy ? on(m) : on(m + 1);
}

let quickOpener = null;
function openQuick() {
  quickOpener = document.activeElement;
  quick = { step: 1, sel: new Set(), custom: [], vals: {} };
  renderQuick();
  $('quickBg').classList.add('open');
  setTimeout(() => $('quickBody').querySelector('.chip')?.focus(), 50);
}
function closeQuick() {
  if (!quick) return;
  $('quickBg').classList.remove('open'); quick = null;
  if (quickOpener && document.contains(quickOpener)) quickOpener.focus();
}

function renderQuick() {
  const body = $('quickBody');
  if (quick.step === 1) {
    const chip = (key, name) => `<button type="button" class="chip" data-qkey="${esc(key)}" aria-pressed="${quick.sel.has(key)}">${esc(name)}</button>`;
    const groups = CATS.map(c => ({ c, list: quickPresets().filter(x => x.p[1] === c.id) })).filter(g => g.list.length);
    body.innerHTML = `<p class="q-step">${t('quickStep1')}</p>
      ${groups.map(g => `<div class="q-group" role="group" aria-label="${esc(catName(g.c.id))}">
        <h3>${esc(catName(g.c.id))}</h3><div class="chips">${g.list.map(x => chip(x.key, presetName(x.p))).join('')}</div></div>`).join('')}
      <div class="q-group" role="group" aria-label="${esc(t('quickOther'))}">
        <h3>${t('quickOther')}</h3>
        ${quick.custom.length ? `<div class="chips">${quick.custom.map(c => chip(c.key, c.name)).join('')}</div>` : ''}
        <div class="q-other">
          <input id="quickOtherIn" maxlength="100" autocomplete="off" placeholder="${esc(t('quickOtherPh'))}" aria-label="${esc(t('quickOther'))}">
          <button type="button" class="btn" data-qother>${t('quickOtherAdd')}</button>
        </div>
      </div>
      <div class="modal-foot">
        <span class="q-count" id="quickCount" aria-live="polite"></span>
        <div class="spacer"></div>
        <button type="button" class="btn" data-close>${t('cancel')}</button>
        <button type="button" class="btn primary" data-qnext>${t('quickNext')}</button>
      </div>`;
    quickCount();
    return;
  }
  const seg = (cls, label, v, opts) => `<div class="seg ${cls}" role="group" aria-label="${esc(label)}">${opts.map(([val, key]) =>
    `<button type="button" data-v="${val}" class="${val === v ? 'on' : ''}" aria-pressed="${val === v}">${t(key)}</button>`).join('')}</div>`;
  body.innerHTML = `<p class="q-step">${t('quickStep2')}</p>
    <div class="q-rows">${quickSelected().map(r => {
      const v = quick.vals[r.key] || {};
      return `<div class="q-row" data-qrow="${esc(r.key)}">
        <div class="q-name"><span class="dot" style="background:${CAT[r.category].color}"></span><b>${esc(r.name)}</b>
          <button type="button" class="btn icon ghost" data-qdel="${esc(r.key)}" aria-label="${esc(t('quickRemove', { name: r.name }))}">${ICON.x}</button></div>
        <div class="q-fields">
          <label class="q-f"><span>${t('quickAmount')} (${esc(currency)})</span>
            <input name="amount" type="number" inputmode="decimal" min="0" max="1000000000" step="any" value="${esc(v.amount ?? '')}" placeholder="${esc(t('fAmountPh'))}"></label>
          <div class="q-f"><span>${t('fCycle')}</span>${seg('q-cyc', t('fCycle'), v.cycle || 'month', [['month', 'cMonth'], ['year', 'cYear']])}</div>
          <label class="q-f"><span>${t('quickDay')}</span>
            <input name="day" type="number" inputmode="numeric" min="1" max="31" step="1" value="${esc(v.day ?? '')}" placeholder="${esc(t('quickDayPh'))}"></label>
          <div class="q-f q-use"><span>${t('fUsage')}</span>${seg('q-usage', t('fUsage'), v.usage || 'often', [['often', 'uOften'], ['sometimes', 'uSometimes'], ['rarely', 'uRarely']])}</div>
        </div>
      </div>`;
    }).join('')}</div>
    <small class="hint">${t('quickDayHint')}</small>
    <p class="q-note" id="quickNote" aria-live="polite"></p>
    <div class="modal-foot">
      <button type="button" class="btn" data-qback>${t('quickBack')}</button>
      <div class="spacer"></div>
      <button type="button" class="btn" data-close>${t('cancel')}</button>
      <button type="button" class="btn primary" data-qsave>${t('quickSave')}</button>
    </div>`;
  quickNote();
}
function quickCount() {
  $('quickCount').textContent = t('quickSelected', { n: quick.sel.size });
  $('quickBody').querySelector('[data-qnext]').disabled = !quick.sel.size;
}
// 手順2の入力を読み取り（戻ったときに残すため quick.vals にも控える）
function quickRead() {
  return [...$('quickBody').querySelectorAll('[data-qrow]')].map(row => {
    const key = row.dataset.qrow;
    const v = {
      amount: row.querySelector('[name=amount]').value, cycle: row.querySelector('.q-cyc .on')?.dataset.v || 'month',
      day: row.querySelector('[name=day]').value, usage: row.querySelector('.q-usage .on')?.dataset.v || 'often',
    };
    quick.vals[key] = v;
    return { ...quickEntry(key), ...v };
  }).filter(r => r.name);
}
function quickNote() {
  const rows = quickRead();
  const skip = rows.filter(r => !quickAmt(r.amount)).length;
  const none = skip === rows.length;
  $('quickNote').textContent = none ? t('quickNone') : skip ? t('quickSkip', { n: skip }) : '';
  $('quickBody').querySelector('[data-qsave]').disabled = none;
}
function quickAddOther() {
  const inp = $('quickOtherIn');
  const name = oneLine(inp.value, 100);
  if (!name) return inp.focus();
  // 候補と同じ名前なら候補を選ぶ。入力済みの名前なら同じものを選び直す
  let key = quickPresets().find(x => presetName(x.p) === name)?.key || quick.custom.find(c => c.name === name)?.key;
  if (!key) { key = 'c' + quick.custom.length; quick.custom.push({ key, name }); }
  quick.sel.add(key);
  renderQuick();
  $('quickOtherIn').focus();
}
async function quickSave() {
  if (!quick || quickBusy) return;
  const rows = quickRead().filter(r => quickAmt(r.amount));
  if (!rows.length) return;
  quickBusy = true;
  try {
    const apps = Usage.available && rows.some(r => r.pkg) ? await Usage.listApps() : [];
    if (!quick) return; // 待っている間に閉じた
    const seen = new Set(items.map(i => i.id));
    const added = rows.map(r => cleanItem({
      id: uid(), name: r.name, category: r.category, amount: quickAmt(r.amount),
      cycle: r.cycle === 'year' ? 'year' : 'month', cycleMonths: 1, status: 'active', date: fmtISO(quickDate(r.day, r.cycle === 'year' ? 'year' : 'month')),
      usage: has(USAGE_KEY, r.usage) ? r.usage : 'often', payment: '', url: '', memo: '',
      pkg: r.pkg && apps.some(a => a.package === r.pkg) ? r.pkg : '', lastUsed: '', auto: null,
    }, seen)).filter(Boolean);
    if (!added.length) return;
    items = items.concat(added);
    saveItems();
    closeQuick();
    render();
    toast(t('tQuickAdded', { n: added.length }));
    if (added.some(s => s.pkg)) refreshUsage();
  } finally { quickBusy = false; }
}

// 入力が多いので、背景のクリックでは閉じない（✕・キャンセル・Esc で閉じる）
$('quickBg').addEventListener('click', e => {
  if (!quick) return;
  if (e.target.closest('[data-close]')) return closeQuick();
  const chip = e.target.closest('[data-qkey]');
  if (chip) {
    const k = chip.dataset.qkey;
    if (quick.sel.has(k)) quick.sel.delete(k); else quick.sel.add(k);
    chip.setAttribute('aria-pressed', String(quick.sel.has(k)));
    return quickCount();
  }
  if (e.target.closest('[data-qother]')) return quickAddOther();
  if (e.target.closest('[data-qnext]')) {
    if (!quick.sel.size) return;
    quick.step = 2; renderQuick();
    $('quickBody').querySelector('[name=amount]')?.focus();
    return;
  }
  if (e.target.closest('[data-qback]')) {
    quickRead(); quick.step = 1; renderQuick();
    $('quickBody').querySelector('[data-qnext]')?.focus();
    return;
  }
  const del = e.target.closest('[data-qdel]');
  if (del) {
    quickRead();
    const keys = [...$('quickBody').querySelectorAll('[data-qdel]')].map(b => b.dataset.qdel);
    const idx = keys.indexOf(del.dataset.qdel);
    quick.sel.delete(del.dataset.qdel);
    if (!quick.sel.size) quick.step = 1; // 全部外したら選ぶ画面に戻る
    renderQuick();
    const rows = $('quickBody').querySelectorAll('.q-row input[name=amount]');
    (quick.step === 2 ? rows[Math.min(idx, rows.length - 1)] : $('quickBody').querySelector('.chip'))?.focus();
    return;
  }
  const sb = e.target.closest('.q-row .seg button');
  if (sb) {
    sb.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === sb); b.setAttribute('aria-pressed', String(b === sb)); });
    return;
  }
  if (e.target.closest('[data-qsave]')) quickSave();
});
$('quickBg').addEventListener('input', () => { if (quick && quick.step === 2) quickNote(); });
$('quickBg').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target.id === 'quickOtherIn') { e.preventDefault(); quickAddOther(); }
});

// ================================================================ 使用状況の自動判定（Android アプリ版のみ）
async function refreshUsage() {
  if (!Usage.available) return;
  permState = { granted: await Usage.hasPermission(), checked: true };
  const linked = items.filter(s => s.pkg);
  if (!permState.granted || !linked.length) { render(); return; }
  const usage = await Usage.getUsage([...new Set(linked.map(s => s.pkg))], 30);
  let changed = 0;
  for (const s of linked) {
    const u = usage[s.pkg] || { totalMs: 0, lastUsed: 0 };
    const level = usageLevel(u);
    if (level !== s.usage) changed++;
    s.usage = level;
    s.auto = { totalMs: u.totalMs || 0, lastUsed: u.lastUsed || 0, checked: Date.now() };
  }
  saveItems();
  render();
  if (changed) toast(t('tUsageUpdated', { n: changed }));
}

// ================================================================ メニュー（バックアップ・カレンダー）
// Android アプリ版では WebView がファイルのダウンロードに対応していないため、一時ファイルを作って「共有」で渡す
let nativeFS = null, nativeShare = null;
async function download(name, text, type) {
  const cap = window.Capacitor;
  if (cap && cap.isNativePlatform && cap.isNativePlatform()) {
    try {
      nativeFS ||= cap.registerPlugin('Filesystem');
      nativeShare ||= cap.registerPlugin('Share');
      const { uri } = await nativeFS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
      await nativeShare.share({ title: name, files: [uri] });
    } catch { /* 共有をキャンセルした場合も含む */ }
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJSON() {
  download(`lifepartner-backup-${fmtISO(today())}.json`, JSON.stringify({ app: 'subsc', version: 1, currency, exported: new Date().toISOString(), items, saved }, null, 2), 'application/json');
  toast(t('tBackup'));
}
function exportCSV() {
  // = + - @ などで始まる文字は Excel が計算式として実行するので、先頭に ' を付けて文字として扱わせる
  const q = v => {
    let s = String(v ?? '');
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [t('csvHead').split('|')]
    .concat(items.map(s => [s.name, catName(s.category), s.amount, cycleText(s), roundAmt(monthly(s)), t(STATUS_KEY[s.status]), t(USAGE_KEY[s.usage]),
      nextPayment(s) ? fmtISO(nextPayment(s)) : '', s.payment, s.memo]));
  download(`lifepartner-${fmtISO(today())}.csv`, '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
}
// カレンダー形式（RFC 5545）。29〜31日払いは「その月の最終日を超えない日」に、長い行は75バイトで折り返す
function exportICS() {
  const act = items.filter(s => isActive(s) && anchor(s));
  if (!act.length) return toast(t('tIcsNone'));
  const icsDate = d => fmtISO(d).replace(/-/g, '');
  const escI = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\r\n?|\n/g, '\\n');
  const enc = new TextEncoder();
  const fold = line => {
    const out = []; let cur = '', bytes = 0;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n ');
  };
  const lastDays = day => (day >= 29 ? `;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = act.flatMap(s => {
    const base = anchor(s);
    const start = s.status === 'trial' ? base : nextPayment(s) || base;
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const rule = s.status === 'trial' ? '' :
      s.cycle === 'week' ? 'RRULE:FREQ=WEEKLY' :
      s.cycle === 'year' ? `RRULE:FREQ=YEARLY;BYMONTH=${base.getMonth() + 1}${lastDays(base.getMonth() === 1 ? base.getDate() : 0)}` :
      `RRULE:FREQ=MONTHLY;INTERVAL=${s.cycle === 'custom' ? s.cycleMonths : 1}${lastDays(base.getDate())}`;
    const title = s.status === 'trial' ? t('icsTrial', { name: s.name, a: money(s.amount) }) : t('icsPay', { name: s.name, a: money(s.amount) });
    return ['BEGIN:VEVENT', `UID:${s.id}@subsc-app`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(start)}`, `DTEND;VALUE=DATE:${icsDate(end)}`, rule,
      `SUMMARY:${escI(title)}`, `DESCRIPTION:${escI(`${priceText(s)}${s.memo ? '\n' + s.memo : ''}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escI(title)}`, `TRIGGER:-P${s.status === 'trial' || s.usage === 'rarely' ? 3 : 1}D`, 'END:VALARM',
      'END:VEVENT'].filter(Boolean);
  });
  const all = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//lifepartner//EN', 'CALSCALE:GREGORIAN', ...lines, 'END:VCALENDAR'];
  download('lifepartner-calendar.ics', all.map(fold).join('\r\n') + '\r\n', 'text/calendar');
  toast(t('tIcs'));
}
function importJSON(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      const list = Array.isArray(data) ? data : data.items;
      if (!Array.isArray(list)) throw new Error();
      // 外部から渡されたファイルの可能性もあるので、すべての値を検証してから取り込む。金額はファイル側の通貨の桁で丸める
      const cur = CURRENCIES.includes(data.currency) ? data.currency : currency;
      const seen = new Set();
      const clean = list.map(s => cleanItem(s, seen, cur)).filter(Boolean).map(s => ({ ...s, auto: null }));
      fillCancelledAt(clean);
      // 実績を含まない古いバックアップでは、今の実績を残す
      const cleanSavedArr = !Array.isArray(data) && Array.isArray(data.saved) ? cleanSavedList(data.saved, cur) : null;
      if (!confirm(t('cImport', { n: clean.length, m: items.length }))) return;
      items = clean;
      if (cleanSavedArr) { saved = cleanSavedArr; saveSaved(); }
      if (cur !== currency) { currency = cur; pref.set('currency', currency); pref.set('currencyManual', '1'); applyStaticText(); }
      saveItems(); render(); refreshUsage();
      toast(t('tRestored', { n: clean.length }));
    } catch { alert(t('importErr')); }
  };
  r.readAsText(file);
}
function loadSample() {
  if (items.length && !confirm(t('cSample'))) return;
  const tdy = today();
  const d = (offset, back = 0) => { const x = new Date(tdy); x.setDate(x.getDate() + offset); return fmtISO(addMonths(x, -back)); };
  const names = sampleNames(lang);
  const sample = SAMPLE_DEF.map(([, category, cycle, status, offset, back, usage], i) => ({
    id: uid(), name: names[i], category, amount: sampleAmount(i), cycle, cycleMonths: 1, status, date: d(offset, back), usage,
    payment: '', url: '', memo: '', pkg: '', lastUsed: '', auto: null, cancelledAt: '', sample: i,
  }));
  items = items.concat(sample);
  saveItems(); render();
  toast(t('tSample'));
}

$('importFile').addEventListener('change', e => { if (e.target.files[0]) importJSON(e.target.files[0]); e.target.value = ''; });
// 通貨を変える。サンプルは金額も合わせ、自分で入れたデータがあるときは「換算されない」ことを知らせる
function setCurrency(c) {
  if (!CURRENCIES.includes(c) || c === currency) return;
  currency = c;
  pref.set('currency', c);
  syncSamples();
  saveItems();
  if (items.some(s => s.sample == null) || saved.length) toast(t('tCurChanged', { c }));
}
$('langSel').addEventListener('change', e => {
  lang = e.target.value;
  pref.set('lang', lang);
  syncSamples();
  // 自分で入れた契約があるときは、金額の意味が変わってしまうので通貨は切り替えない
  if (!pref.get('currencyManual') && !items.some(s => s.sample == null) && !saved.length) setCurrency(LANG_CUR[lang]);
  saveItems();
  applyStaticText(); render();
});
$('curSel').addEventListener('change', e => {
  pref.set('currencyManual', '1');
  setCurrency(e.target.value);
  applyStaticText(); render();
});
function act(name) {
  // メニューから開いたフォームを閉じたら、追加ボタンにフォーカスを戻す
  const fromFab = document.activeElement && document.activeElement.closest('#fabMenu');
  closeFab();
  if (fromFab) $('fab').focus();
  if (name === 'add') openForm();
  if (name === 'quick') openQuick();
  if (name === 'sample') loadSample();
  if (name === 'export') exportJSON();
  if (name === 'csv') exportCSV();
  if (name === 'ics') exportICS();
  if (name === 'import') $('importFile').click();
  if (name === 'perm') Usage.openSettings();
  if (name === 'permLater') { pref.set('permLater', String(Date.now())); render(); }
  if (name === 'clear' && confirm(t('cClear'))) { items = []; saved = []; saveSaved(); saveItems(); render(); toast(t('tCleared')); }
}

// ================================================================ イベント
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) return act(a.dataset.act);
  const c = e.target.closest('[data-cancel]');
  if (c) {
    const s = items.find(x => x.id === c.dataset.cancel);
    if (s) {
      const prev = s.status;
      s.status = 'cancelling'; s.cancelledAt = fmtISO(today());
      saveItems(); render();
      // 押し間違いに備えて、約8秒「元に戻す」を出す（ボタンにフォーカスを移し、触れている間は消さない）
      toast(t('tCancelMarked', { name: s.name }), {
        ms: 8000, label: t('undo'), focus: true,
        onAction() {
          const cur = items.find(x => x.id === s.id);
          if (!cur) return;
          cur.status = prev; cur.cancelledAt = '';
          saveItems(); render(); toast(t('tUndone'));
          $('main').querySelector(`[data-cancel="${CSS.escape(cur.id)}"]`)?.focus(); // 元のボタンにフォーカスを戻す
        },
      });
    }
    return;
  }
  const u = e.target.closest('[data-used]');
  if (u) {
    const s = items.find(x => x.id === u.dataset.used);
    if (s) { s.lastUsed = fmtISO(today()); saveItems(); render(); toast(t('tUsed', { name: s.name })); }
    return;
  }
  const so = e.target.closest('[data-sort]');
  if (so) { sortKey = so.dataset.sort; pref.set('sort', sortKey); render(); $('main').querySelector(`[data-sort="${sortKey}"]`)?.focus(); return; }
  if (e.target.closest('[data-link]')) return;
  const row = e.target.closest('#main [data-id]');
  if (row) openForm(items.find(x => x.id === row.dataset.id));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('fabMenu').hidden) { closeFab(); $('fab').focus(); return; }
    if (!$('toast').hidden && $('toast').contains(document.activeElement)) { clearTimeout(toastT); hideToast(); return; }
    closeForm(); closeQuick();
  }
  // 一覧の行はキーボード（Enter / Space）でも編集を開ける
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('#main [data-id][tabindex]')) {
    e.preventDefault();
    const s = items.find(x => x.id === e.target.dataset.id);
    if (s) openForm(s);
  }
});
// 設定画面で許可して戻ってきたとき、アプリを開き直したときに再判定
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshUsage(); });

// 短いお知らせ。opts.label と opts.onAction を渡すと操作ボタン付きで表示し、opts.ms で表示時間を変えられる
let toastT;
function toast(msg, opts = {}) {
  const el = $('toast');
  el.textContent = '';
  const text = document.createElement('span');
  text.textContent = msg;
  el.appendChild(text);
  el.classList.toggle('has-action', !!opts.label);
  if (opts.label && opts.onAction) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-btn'; b.textContent = opts.label;
    b.addEventListener('click', e => {
      e.stopPropagation();
      clearTimeout(toastT); el.hidden = true;
      opts.onAction();
    });
    el.appendChild(b);
  }
  el.hidden = false;
  toastMs = opts.ms || 2600;
  clearTimeout(toastT);
  toastT = setTimeout(hideToast, toastMs);
  if (opts.focus) el.querySelector('.toast-btn')?.focus({ preventScroll: true });
}
let toastMs = 2600;
function hideToast() {
  const el = $('toast');
  const hadFocus = el.contains(document.activeElement);
  el.hidden = true;
  if (hadFocus) $('main').focus({ preventScroll: true }); // フォーカスが行き場を失わないように
}
// マウスやフォーカスがお知らせの上にある間は消さない
['mouseenter', 'focusin'].forEach(ev => $('toast').addEventListener(ev, () => clearTimeout(toastT)));
['mouseleave', 'focusout'].forEach(ev => $('toast').addEventListener(ev, () => { clearTimeout(toastT); if (!$('toast').hidden) toastT = setTimeout(hideToast, toastMs); }));

// 日付が変わったら再計算（開きっぱなし対策）
let lastDay = fmtISO(today());
setInterval(() => { if (fmtISO(today()) !== lastDay) { lastDay = fmtISO(today()); render(); } }, 60_000);

// オフライン対応（Web で公開したときのみ。アプリ版やローカル確認では使わない）
if ('serviceWorker' in navigator && location.protocol === 'https:' && !Usage.available && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

applyStaticText();
render();
refreshUsage();
