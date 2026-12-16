#!/usr/bin/env node
/**
 * 對照實驗：座標補齊的順序（ADR 0003）。
 * 用中華郵政「全國營業據點」（data.gov.tw 5950，郵局自己公布的座標）當標準答案，
 * 比較「充電站資料集（28592）裡的郵局」用三種方法拿到的座標離正確位置多遠：
 *   資料集座標、OSM 同地址、OSM 同名稱（import-gov.mjs 實際用的比對函式）
 *
 * 用法：node scripts/audit-coords.mjs 28592.csv 5950.csv osm-lookup.ndjson > audit/coords.md
 */
import fs from "node:fs";
import { parseCsv, pickCoords } from "./gov-lib.mjs";
import { readLookup, unique, addrKey, addrTail, nameKey } from "./import-gov.mjs";

const [chargeFile, postFile, lookupFile] = process.argv.slice(2);
const read = (f) => parseCsv(fs.readFileSync(f, "utf8").replace(/^﻿/, ""));
const meters = ([a, b], [c, d]) => Math.hypot((a - c) * 111_000, (b - d) * 111_000 * Math.cos((a * Math.PI) / 180));
const norm = (s) => String(s || "").replace(/\s/g, "").replace(/台/g, "臺");

const post = new Map();
for (const r of read(postFile)) {
  const c = pickCoords({ 緯度: r["緯度"], 經度: r["經度"] });
  if (c) post.set(norm(r["局名"]), { c, addr: `${r["縣市"]}${r["鄉鎮市區"]}${r["地址"]}` });
}
const lookup = await readLookup(lookupFile);

const res = { 資料集座標: [], "OSM 同地址": [], "OSM 同名稱": [] };
let n = 0;
const both = []; // 資料集座標和 OSM 地址都有時，兩者誰比較準
// 三種順序，每筆最後採用哪個座標
const ORDERS = {
  "A 現行：資料集座標優先": (d, o) => d || o,
  "B OSM 地址優先": (d, o) => o || d,
  "C 資料集座標優先，但和 OSM 地址差超過 100 公尺時改用 OSM 地址": (d, o) => (d && o && meters(d, o) > 100 ? o : d || o),
};
const final = Object.fromEntries(Object.keys(ORDERS).map((k) => [k, []]));
for (const r of read(chargeFile)) {
  const truth = post.get(norm(r["充電站名稱"]));
  if (!truth) continue;
  n++;
  const addr = r["地址"];
  const m = {
    資料集座標: pickCoords({ 緯度: r["緯度"], 經度: r["經度"] }),
    "OSM 同地址": unique(lookup.byAddr.get(addrTail(addr)), addr, true),
    "OSM 同名稱": unique(lookup.byName.get(nameKey(r["充電站名稱"])), addr, false),
  };
  for (const [k, c] of Object.entries(m)) if (c) res[k].push(meters(c, truth.c));
  for (const [k, f] of Object.entries(ORDERS)) { const c = f(m["資料集座標"], m["OSM 同地址"]); if (c) final[k].push(meters(c, truth.c)); }
  if (m["資料集座標"] && m["OSM 同地址"]) both.push([meters(m["資料集座標"], truth.c), meters(m["OSM 同地址"], truth.c)]);
}

const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const pct = (a, lim) => (a.length ? ((a.filter((x) => x <= lim).length / a.length) * 100).toFixed(1) + "%" : "—");
const lines = [
  "## 座標補齊方法對照（標準答案：中華郵政營業據點座標）", "",
  `對到郵局的充電站 ${n} 筆。OSM 比對只在六都範圍內做（import-gov.mjs 的 CITY_BOX）。`, "",
  "| 方法 | 有座標 | 中位數誤差 | 90 百分位 | 50 公尺內 | 100 公尺內 | 300 公尺外 |", "|---|---:|---:|---:|---:|---:|---:|",
];
for (const [k, a] of Object.entries(res))
  lines.push(`| ${k} | ${a.length}（${((a.length / n) * 100).toFixed(0)}%） | ${Math.round(q(a, 0.5))} m | ${Math.round(q(a, 0.9))} m | ${pct(a, 50)} | ${pct(a, 100)} | ${a.length ? ((a.filter((x) => x > 300).length / a.length) * 100).toFixed(1) + "%" : "—"} |`);
const better = both.filter(([d, o]) => d < o).length;
lines.push("", `兩種都有的 ${both.length} 筆：資料集座標比較近 ${better} 筆、OSM 地址比較近 ${both.length - better} 筆；` +
  `資料集座標中位數誤差 ${Math.round(q(both.map((x) => x[0]), 0.5))} m，OSM 地址 ${Math.round(q(both.map((x) => x[1]), 0.5))} m。`, "");
lines.push("### 三種補齊順序：每筆最後採用的座標離正確位置多遠", "", "| 順序 | 中位數 | 90 百分位 | 50 公尺內 | 300 公尺外 |", "|---|---:|---:|---:|---:|");
for (const [k, a] of Object.entries(final)) lines.push(`| ${k} | ${Math.round(q(a, 0.5))} m | ${Math.round(q(a, 0.9))} m | ${pct(a, 50)} | ${((a.filter((x) => x > 300).length / a.length) * 100).toFixed(1)}% |`);
console.log(lines.join("\n"));
