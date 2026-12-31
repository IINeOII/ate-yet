#!/usr/bin/env node
/**
 * 抽核：地圖上的免費資源，此刻真的能用嗎？（audit/README.md 有完整方法）
 *
 * 用法（只需要 Node.js 18 以上）：
 *   node scripts/audit.mjs frame [--dir 資料夾]   下載已發佈網站的免費資源（或讀 --dir），寫 audit/frame.ndjson 與 audit/strata.csv
 *   node scripts/audit.mjs sample                 依「來源 × 類別」分層抽 150 筆（固定亂數種子，可重現），寫 audit/sample.csv
 *   node scripts/audit.mjs osm-now                抽到的 OSM 地點，向 OSM 官方 API 查現在的狀態（還在嗎、最後編輯時間），寫 audit/osm-now.json
 *   node scripts/audit.mjs score                  讀 audit/verify.csv（人工查證結果，再用 audit/todo.csv 填好的列覆蓋），算準確率、信賴區間與分層表，寫 audit/RESULTS.md
 *
 * 只看免費資源圖層：題目是「免費資源能不能用」，平價圖層另外處理。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBrowserScripts, root } from "./lib.mjs";
import { parseCsv } from "./gov-lib.mjs";

const OUT = path.join(root, "audit");
const SEED = "2026-12-15";
const TOTAL = 150;

// ── 小工具 ──
/** 可重現的亂數（mulberry32，種子取字串雜湊） */
export function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows, cols) => [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";

/** 一筆地點屬於哪個來源：政府資料集編號、合作團體（p1…）或 osm */
export const sourceOf = (p) => (p.i[0] === "g" ? (p.g || [p.i.slice(1).split("-")[0]])[0] : "osm");

/**
 * 分層配置：每層配 √N 比例（在「每層都看得到」和「整體估計夠準」之間折衷），每層至少 2 筆，層內不足就全取。
 * 回傳 { 層名: 抽幾筆 }，總和 = total（母體不足時為母體數）
 */
export function allocate(sizes, total = TOTAL, min = 2) {
  const keys = Object.keys(sizes).filter((k) => sizes[k] > 0);
  const n = Object.fromEntries(keys.map((k) => [k, Math.min(sizes[k], min)]));
  let left = Math.min(total, keys.reduce((s, k) => s + sizes[k], 0)) - Object.values(n).reduce((a, b) => a + b, 0);
  while (left > 0) {
    // 下一筆給「目前配到的 ÷ √N」最低、而且還沒抽完的層
    const open = keys.filter((k) => n[k] < sizes[k]);
    if (!open.length) break;
    open.sort((a, b) => n[a] / Math.sqrt(sizes[a]) - n[b] / Math.sqrt(sizes[b]) || a.localeCompare(b));
    n[open[0]]++; left--;
  }
  return n;
}

/** Wilson 區間（比例 p、樣本 n，95%） */
export function wilson(x, n, z = 1.96) {
  if (!n) return [NaN, NaN];
  const p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - r) / d), Math.min(1, (c + r) / d)];
}

/**
 * 分層加權估計：每層的比例依母體大小加權；變異數含有限母體校正。
 * strata: [{ N, n, x }] → { p, lo, hi }（95%，常態近似，界在 0–1）
 */
export function stratified(strata, z = 1.96) {
  // 一筆都查不到的層不能估：權重只在「有查到」的層之間分配，另外回傳這些層佔母體多少（cover）
  // 層內查得到的不到一半，查得到的那幾筆就不是隨機的（例如 OSM 廁所只有對得上官方名冊的才查得到，一定「對」），也不估
  const usable = (h) => h.n > 0 && h.n >= (h.u || 0);
  strata = strata.map((h) => (usable(h) ? h : { ...h, n: 0 }));
  const all = strata.reduce((s, h) => s + h.N, 0);
  const N = strata.reduce((s, h) => s + (h.n ? h.N : 0), 0);
  if (!N) return { p: NaN, lo: NaN, hi: NaN, cover: 0 };
  let p = 0, v = 0;
  for (const h of strata) {
    if (!h.n) continue;
    const ph = h.x / h.n, W = h.N / N;
    p += W * ph;
    // n=全取時 fpc=0；樣本比例 0 或 1 時改用 (x+0.5)/(n+1) 估變異數，避免區間寬度變成 0
    const pv = h.x === 0 || h.x === h.n ? (h.x + 0.5) / (h.n + 1) : ph;
    v += W * W * (1 - h.n / h.N) * pv * (1 - pv) / Math.max(h.n - 1, 1);
  }
  const se = Math.sqrt(v);
  return { p, lo: Math.max(0, p - z * se), hi: Math.min(1, p + z * se), cover: N / all };
}

// ── frame：取得母體 ──
async function frame(dir) {
  const W = loadBrowserScripts("docs/js/config.js", "docs/js/categories.js");
  const base = W.APP_CONFIG.dataFallbackUrl;
  const get = async (rel) => {
    if (dir) return JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8"));
    const res = await fetch(`${base}/${rel}`, { headers: { "User-Agent": "AteYet-audit/1.0 (+https://github.com/IINeOII/ate-yet)" }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`${rel}：HTTP ${res.status}`);
    return res.json();
  };
  const index = await get("index.json");
  const points = [];
  for (const key of Object.keys(index.cells.free)) for (const p of await get(`free/${key}.json`)) points.push(p);
  points.splice(0, points.length, ...points.filter((p) => !W.pilotAt(p.a, p.o))); // 這套抽核方法只針對台灣；試點城市另外查
  points.sort((a, b) => a.i.localeCompare(b.i) || a.c.localeCompare(b.c));
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "frame.ndjson"), points.map((p) => JSON.stringify(p)).join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "frame-meta.json"), JSON.stringify({ from: dir || base, generatedAt: index.generatedAt, osmTimestamp: index.osmTimestamp, gov: index.gov, fetchedAt: new Date().toISOString(), points: points.length }, null, 2));
  const sizes = strataSizes(points);
  fs.writeFileSync(path.join(OUT, "strata.csv"), toCsv(Object.entries(sizes).map(([k, N]) => ({ stratum: k, N })), ["stratum", "N"]));
  console.log(`免費資源 ${points.length} 筆（資料建置於 ${index.generatedAt}），${Object.keys(sizes).length} 層`);
}

const stratumOf = (p) => `${sourceOf(p)}|${p.c}`;
function strataSizes(points) {
  const s = {};
  for (const p of points) s[stratumOf(p)] = (s[stratumOf(p)] || 0) + 1;
  return Object.fromEntries(Object.entries(s).sort());
}
const readFrame = () => fs.readFileSync(path.join(OUT, "frame.ndjson"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

// ── sample：分層抽樣 ──
export function drawSample(points, total = TOTAL, seed = SEED) {
  const by = {};
  for (const p of points) (by[stratumOf(p)] ||= []).push(p);
  const n = allocate(Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])), total);
  const out = [];
  for (const k of Object.keys(n).sort()) {
    const r = rng(`${seed}|${k}`);
    const list = [...by[k]].sort((a, b) => a.i.localeCompare(b.i));
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    for (const p of list.slice(0, n[k])) out.push({ stratum: k, N: by[k].length, n: n[k], p });
  }
  return out;
}

function sample() {
  const meta = JSON.parse(fs.readFileSync(path.join(OUT, "frame-meta.json"), "utf8"));
  const src = (id) => (id === "osm" ? "OpenStreetMap" : meta.gov?.sources?.[id]?.name || id);
  const rows = drawSample(readFrame()).map(({ stratum, N, n, p }) => {
    const [s, c] = stratum.split("|");
    const osm = p.i[0] !== "g" ? `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[p.i[0]]}/${p.i.slice(1)}` : "";
    return {
      id: p.i, stratum, N, n, source: src(s), category: c, name: p.n || "", address: p.d || "", phone: p.p || "",
      opening: p.h || "", conditions: p.e || "", lat: p.a, lng: p.o, link: osm || (s === "osm" ? "" : meta.gov?.sources?.[s]?.url || ""),
    };
  });
  fs.writeFileSync(path.join(OUT, "sample.csv"), "﻿" + toCsv(rows, ["id", "stratum", "N", "n", "source", "category", "name", "address", "phone", "opening", "conditions", "lat", "lng", "link"]));
  console.log(`抽出 ${rows.length} 筆 → audit/sample.csv`);
}

// ── osm-now：抽到的 OSM 地點現在的狀態 ──
// OSM API 使用規範：自訂 User-Agent、不大量請求（這裡每秒 1 筆、最多百來筆）
async function osmNow() {
  const rows = parseCsv(fs.readFileSync(path.join(OUT, "sample.csv"), "utf8").replace(/^\uFEFF/, "")).filter((r) => r.link.includes("openstreetmap.org"));
  const out = {};
  for (const r of rows) {
    const [, type, id] = r.link.match(/org\/(\w+)\/(\d+)/);
    const res = await fetch(`https://api.openstreetmap.org/api/0.6/${type}/${id}.json`, { headers: { "User-Agent": "AteYet-audit/1.0 (+https://github.com/IINeOII/ate-yet)" }, signal: AbortSignal.timeout(30_000) }).catch((e) => ({ status: 0, e }));
    if (res.status === 410) out[r.id] = { deleted: true };
    else if (res.ok) { const e = (await res.json()).elements[0]; out[r.id] = { version: e.version, timestamp: e.timestamp, tags: e.tags }; }
    else out[r.id] = { error: res.status || String(res.e) };
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  fs.writeFileSync(path.join(OUT, "osm-now.json"), JSON.stringify(out, null, 1));
  console.log(`查了 ${rows.length} 筆 OSM 地點 → audit/osm-now.json`);
}

// ── osm-meta：全部 OSM 免費資源的最後編輯時間、版本、完整標籤（批次查詢，約 20 個請求） ──
async function osmMeta() {
  const ids = { node: [], way: [], relation: [] };
  for (const p of readFrame()) if (p.i[0] !== "g") ids[{ n: "node", w: "way", r: "relation" }[p.i[0]]].push(p.i.slice(1));
  const out = {};
  for (const [type, list] of Object.entries(ids)) {
    const uniq = [...new Set(list)];
    for (let k = 0; k < uniq.length; k += 400) {
      const url = `https://api.openstreetmap.org/api/0.6/${type}s.json?${type}s=${uniq.slice(k, k + 400).join(",")}`;
      const res = await fetch(url, { headers: { "User-Agent": "AteYet-audit/1.0 (+https://github.com/IINeOII/ate-yet)" }, signal: AbortSignal.timeout(120_000) });
      if (!res.ok) { console.error(`${type} ${k}：HTTP ${res.status}`); continue; }
      for (const e of (await res.json()).elements) out[type[0] + e.id] = { v: e.version, t: e.timestamp, visible: e.visible !== false, tags: e.tags };
      await new Promise((ok) => setTimeout(ok, 2000));
    }
  }
  fs.writeFileSync(path.join(OUT, "osm-meta.json"), JSON.stringify(out));
  console.log(`OSM 現況 ${Object.keys(out).length} 筆 → audit/osm-meta.json`);
}

// ── score：彙整查證結果 ──
// verify.csv 的 status：可用｜須先評估｜已變動｜已消失｜不符｜無法查證
//   不符：地點在，但不是地圖說的那種資源（例如把長照機構標成社福服務）
// 兩種「準」：
//   正確：地圖說的和現實一致（可用；或須先評估而且地圖已經寫明要先評估，map_warns=是）
//   可直接去：可用（走進去就拿得到）
export const LABELS = ["可用", "須先評估", "已變動", "已消失", "不符", "無法查證"];
export const isCorrect = (r) => r.status === "可用" || (r.status === "須先評估" && r.map_warns === "是");
export const isWalkIn = (r) => r.status === "可用";

/** 依層彙整；ok(r) 決定「算成功」的條件 */
export function score(verify, ok = isCorrect) {
  const strata = {};
  for (const r of verify) {
    const h = (strata[r.stratum] ||= { stratum: r.stratum, N: +r.N, n: 0, x: 0, u: 0, counts: {} });
    h.counts[r.status] = (h.counts[r.status] || 0) + 1;
    if (r.status === "無法查證") { h.u++; continue; } // 不猜：不算進分母，另外列清單、另外算最好與最壞情況
    h.n++;
    if (ok(r)) h.x++;
  }
  const list = Object.values(strata);
  const est = stratified(list);
  // 敏感度：把「無法查證」全當成功（最好）或全當失敗（最壞）
  const best = stratified(list.map((h) => ({ ...h, n: h.n + h.u, x: h.x + h.u })));
  const worst = stratified(list.map((h) => ({ ...h, n: h.n + h.u })));
  return { strata: list, est, best, worst };
}

function scoreCmd() {
  const read = (f) => (fs.existsSync(path.join(OUT, f)) ? parseCsv(fs.readFileSync(path.join(OUT, f), "utf8").replace(/^\uFEFF/, "")) : []);
  // todo.csv 是交給人打電話、跑現場的清單；填了 status 的列蓋過 verify.csv 同 id 的列
  const done = new Map(read("todo.csv").filter((r) => r.status).map((r) => [r.id, r]));
  const verify = read("verify.csv").map((r) => (done.has(r.id) ? { ...r, ...done.get(r.id) } : r));
  const bad = verify.filter((r) => !LABELS.includes(r.status));
  if (bad.length) { console.error("status 只能是：" + LABELS.join("、") + "；有問題的：" + bad.map((r) => r.id).join("、")); process.exit(1); }
  const pct = (v) => (Number.isFinite(v) ? (v * 100).toFixed(1) + "%" : "—");
  const line = (name, { est, best, worst }) => `| ${name} | **${pct(est.p)}**（${pct(est.lo)}–${pct(est.hi)}），代表母體的 ${pct(est.cover)} | ${pct(worst.p)} | ${pct(best.p)} |`;
  const correct = score(verify, isCorrect), walk = score(verify, isWalkIn);
  const total = verify.length, unv = verify.filter((r) => r.status === "無法查證").length;
  const rows = ["| 層（來源｜類別） | 母體 | 抽 | 可用 | 須先評估（地圖有寫／沒寫） | 已變動 | 已消失 | 不符 | 無法查證 | 正確率（95% Wilson，只算查得到的） |", "|---|---:|---:|---:|---|---:|---:|---:|---:|---|"];
  for (const h of correct.strata.sort((a, b) => b.N - a.N)) {
    const c = (k) => h.counts[k] || 0;
    const warned = verify.filter((r) => r.stratum === h.stratum && r.status === "須先評估" && r.map_warns === "是").length;
    const [lo, hi] = wilson(h.x, h.n);
    rows.push(`| ${h.stratum} | ${h.N} | ${h.n + h.u} | ${c("可用")} | ${c("須先評估")}（${warned}／${c("須先評估") - warned}） | ${c("已變動")} | ${c("已消失")} | ${c("不符")} | ${c("無法查證")} | ${h.n ? `${pct(h.x / h.n)}（${pct(lo)}–${pct(hi)}）` : "—"} |`);
  }
  const by = (key) => {
    const g = {};
    for (const r of verify) (g[key(r)] ||= []).push(r);
    return Object.entries(g).map(([k, list]) => { const s = score(list, isCorrect); return `| ${k} | ${list.length} | ${list.filter((r) => r.status !== "無法查證").length} | ${s.est.cover ? `${pct(s.est.p)}（${pct(s.est.lo)}–${pct(s.est.hi)}）` : "查不到"} |`; });
  };
  const md = [
    "# 抽核結果（自動產生：node scripts/audit.mjs score）", "",
    `抽 ${total} 筆，查得到 ${total - unv} 筆，查不到 ${unv} 筆（待查清單在 audit/todo.csv，填好 status 後重跑這個指令）。比例都依各層母體大小加權。`, "",
    "| 指標 | 只算查得到的（95% 信賴區間） | 查不到的全當錯 | 查不到的全當對 |", "|---|---|---|---|",
    line("正確率：地圖說的和現實一致", correct), line("可直接去：走進去就拿得到", walk), "",
    "## 依來源", "", "| 來源 | 抽 | 查得到 | 正確率 |", "|---|---:|---:|---|", ...by((r) => r.source), "",
    "## 依類別", "", "| 類別 | 抽 | 查得到 | 正確率 |", "|---|---:|---:|---|", ...by((r) => r.category), "",
    "## 分層明細", "", ...rows, "",
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "SCORE.md"), md);
  console.log(md);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [cmd, ...rest] = process.argv.slice(2);
  const d = rest.indexOf("--dir");
  if (cmd === "frame") await frame(d >= 0 ? rest[d + 1] : null);
  else if (cmd === "sample") sample();
  else if (cmd === "osm-now") await osmNow();
  else if (cmd === "osm-meta") await osmMeta();
  else if (cmd === "score") scoreCmd();
  else { console.error("用法：node scripts/audit.mjs frame|sample|score"); process.exit(1); }
}
