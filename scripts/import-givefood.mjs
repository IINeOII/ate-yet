#!/usr/bin/env node
/**
 * 倫敦試點：把 Give Food 的英國食物銀行名錄（CC BY 4.0，CONSTRAINTS.md C25）轉成 build-tiles.mjs --gov 讀得懂的格式。
 *
 * 用法：node scripts/import-givefood.mjs 輸出.json 資料夾
 *   資料夾裡要有 locations.geojson（發放點）和 foodbanks.geojson（機構），
 *   來源 https://github.com/givefood/data
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBrowserScripts } from "./lib.mjs";

const W = loadBrowserScripts("docs/js/categories.js");
const SOURCE = { name: "Give Food", url: "https://www.givefood.org.uk/", kind: "directory" };
// 學校只發給自己的學生家庭；Multibank 是供貨給其他團體的倉庫：一般人去了領不到（規則 9）
const NOT_PUBLIC = /\bschool\b|multibank/i;

export function importGiveFood(locations, foodbanks) {
  const hasLocations = new Set(locations.features.map((f) => f.properties.foodbank_slug));
  // 有發放點的機構，機構本身的地址常是辦公室或倉庫（2026-12-28 抽查 Hackney），所以只放發放點
  const orgs = foodbanks.features.filter((f) => !hasLocations.has(f.properties.slug));
  const places = [], excluded = [];
  const add = (f, id, name) => {
    const x = f.properties, [lng, lat] = f.geometry?.coordinates || [];
    if (W.pilotAt(lat, lng)?.id !== "london") return;
    if (W.SENSITIVE_NAME.test(`${name} ${x.address}`) || NOT_PUBLIC.test(name)) { excluded.push(name); return; }
    const p = {
      i: `ggf-${id}`, a: +lat.toFixed(6), o: +lng.toFixed(6), c: "food", n: name, g: ["givefood"],
      d: String(x.address || "").split(/\s*[\r\n]+\s*/).filter(Boolean).join(", "), p: x.telephone, r: 2,
      w: /^https:\/\/www\.givefood\.org\.uk\//.test(x.url) ? x.url : "",
    };
    for (const k of Object.keys(p)) if (!p[k]) delete p[k];
    places.push({ layer: "free", p });
  };
  for (const f of locations.features) add(f, `${f.properties.foodbank_slug}/${f.properties.slug}`, f.properties.name);
  for (const f of orgs) add(f, f.properties.slug, f.properties.full_name);
  return { generatedAt: new Date().toISOString(), sources: { givefood: { ...SOURCE, places: places.length } }, places, excluded };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [out, dir] = process.argv.slice(2);
  if (!dir) { console.error("用法：node scripts/import-givefood.mjs 輸出.json 資料夾"); process.exit(1); }
  const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const result = importGiveFood(load("locations.geojson"), load("foodbanks.geojson"));
  if (!result.places.length) { console.error("Give Food 沒有任何倫敦的地點，檔案格式可能改了"); process.exit(1); }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(result));
  console.log(`Give Food 倫敦食物銀行 ${result.places.length} 筆；不放上地圖 ${result.excluded.length} 筆：${result.excluded.join("、") || "無"}`);
}
