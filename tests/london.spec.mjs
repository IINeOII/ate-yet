/**
 * 倫敦試點與英文介面（adr/0005）
 */
import { test, expect } from "@playwright/test";
import { mockNetwork, collectErrors } from "./fixtures/mock.mjs";
import { LOCATIONS, FOODBANKS } from "./fixtures/givefood.mjs";
import { buildTiles } from "../scripts/build-tiles.mjs";
import { importGiveFood } from "../scripts/import-givefood.mjs";

const el = (id, tags, lat = 51.508, lon = -0.128) => ({ type: "node", id, lat, lon, tags });
const OSM = [
  el(1, { amenity: "drinking_water", name: "Fountain", "name:zh": "噴泉", "addr:housenumber": "12", "addr:street": "Strand", "addr:city": "London" }),
  el(2, { amenity: "toilets", fee: "yes" }),
  el(3, { shop: "convenience", name: "7-Eleven" }),
  el(4, { amenity: "social_facility", social_facility: "shelter", "social_facility:for": "homeless", name: "Night shelter" }),
  el(5, { amenity: "social_facility", social_facility: "food_bank", name: "OSM food bank" }),
  el(6, { tourism: "hostel", name: "YHA London Test" }),
  el(7, { tourism: "hostel", name: "Church Army Hostel for Women" }),
  el(8, { tourism: "hostel", name: "St Mungo's" }),
];
const gov = () => importGiveFood(LOCATIONS, FOODBANKS);
const all = (files, layer) => [...files].filter(([k]) => k.startsWith(layer + "/")).flatMap(([, v]) => v);

test.describe("倫敦資料", () => {
  test.skip(({ isMobile }) => isMobile, "和畫面尺寸無關，只跑一次");

  test("只收白名單類別：沒有台灣超商折扣、街友與婦女宿舍；台灣的同類地點不受影響", async () => {
    const taiwan = [el(3, { shop: "convenience", name: "7-Eleven" }, 25.0478, 121.517), el(8, { tourism: "hostel", name: "背包客棧" }, 25.0478, 121.517)];
    const files = await buildTiles(OSM), tw = await buildTiles(taiwan);
    expect(all(files, "free").map((p) => p.i).sort()).toEqual(["n1", "n2"]);
    expect(all(files, "cheap").map((p) => p.i)).toEqual(["n6"]);
    expect(all(tw, "cheap").map((p) => p.c).sort()).toEqual(["rescue", "stay"]);
  });

  test("地址用英文順序，名稱用當地語言", async () => {
    const [p] = all(await buildTiles([OSM[0]]), "free");
    expect(p.d).toBe("12 Strand, London");
    expect(p.n).toBe("Fountain");
  });

  test("Give Food：只收倫敦；辦公室、學校、婦女庇護不放；網址只接受 Give Food 的", () => {
    const { places, excluded, sources } = gov();
    expect(places.map((x) => x.p.i)).toEqual(["ggf-test/hall", "ggf-solo"]);
    expect(places[0].p).toMatchObject({ c: "food", d: "Test Hall, 1 Test Street, London, WC2N 0AA", r: 2 });
    expect(places[1].p.w).toBeUndefined();
    expect(excluded).toHaveLength(2);
    expect(sources.givefood).toMatchObject({ kind: "directory", places: 2 });
  });
});

const open = async (page, options = {}) => {
  await mockNetwork(page, options);
  const files = await buildTiles(OSM, "2026-12-28T00:00:00Z", gov());
  if (options.london) await page.route("**/data/osm/**", (r) => {
    const data = files.get(new URL(r.request().url()).pathname.split("/data/osm/")[1]);
    data ? r.fulfill({ json: data }) : r.fulfill({ status: 404, body: "" });
  });
  await page.goto("/index.html");
  await expect(page.locator("#peek button").first()).toBeVisible();
};
/** 畫面上看得到的中文 */
const chinese = (page) => page.evaluate(() => {
  const text = document.body.innerText + [...document.querySelectorAll("[aria-label],[placeholder]")].map((e) => e.getAttribute("aria-label") || e.placeholder).join("\n");
  return text.split("\n").filter((x) => /[\u4e00-\u9fff]/.test(x) && x.trim() !== "中文");
});

test.describe("英國的手機", () => {
  test.use({ locale: "en-GB", timezoneId: "Europe/London" });

  test("從倫敦開始、介面全是英文；食物銀行提醒先聯絡並標示出處", async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, { london: true });
    await expect.poll(() => page.evaluate("window.__app.state.places.free.size")).toBe(5); // 4 筆倫敦＋1 筆共用測試資料
    expect(await page.evaluate("window.__app.map.getCenter().lat")).toBeGreaterThan(51);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.locator("#openList").click();
    await expect(page.locator("#plist [data-may-refer]").first()).toBeVisible();
    expect(await chinese(page)).toEqual([]);

    await page.locator("#plist button", { hasText: "Hall, Test Foodbank" }).click();
    await expect(page.locator("#detail")).toContainText("referral or voucher");
    await expect(page.locator('#detail [data-source="directory"] a')).toHaveAttribute("href", "https://www.givefood.org.uk/");
    await expect(page.locator("#detail [data-referral]")).toHaveCount(0); // 沒有公告佐證，不寫「要先評估」
    expect(await chinese(page)).toEqual([]);

    await expect.poll(() => page.evaluate("!!window.__app.state.dataInfo")).toBe(true);
    for (const kind of ["about", "support", "partner", "feedback"]) {
      await page.evaluate((k) => window.__app.openModal(k), kind);
      await expect(page.locator("#modalTitle")).toBeVisible();
      if (kind === "about") {
        await expect(page.locator("#modalBody")).toContainText("999");
        await expect(page.locator("#modalBody")).not.toContainText("1957");
        await expect(page.locator('#modalBody [data-source="directory"]')).toContainText("CC BY 4.0");
        await expect(page.locator('#modalBody [data-source="gov"]')).toHaveCount(0);
      }
      expect(await chinese(page), kind).toEqual([]);
      await page.locator("#modalClose").click();
    }
    await page.evaluate(() => window.__app.openModal("report", { lat: 51.5, lng: -0.12 }));
    await expect(page.locator("#f-name")).toBeVisible();
    await expect(page.locator("#f-price")).toHaveCount(0); // 價格單位是新台幣
    expect(await chinese(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test("選單可以切換語言，重新打開還記得", async ({ page }) => {
  await open(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  await page.locator("#menuBtn").click();
  await page.locator("#langBtn").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('[role="tab"][data-layer="free"]')).toContainText("Free help");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await page.evaluate("window.__app.map.getCenter().lat")).toBeLessThan(26); // 台灣時區仍從台北開始
});

for (const locale of ["zh-TW", "en-GB"]) test.describe(`窄螢幕 ${locale}`, () => {
  test.use({ locale, viewport: { width: 320, height: 640 } });
  test("選單鈕不會被圖層切換鈕擠出畫面 [B17]", async ({ page }) => {
    await open(page);
    const box = await page.locator("#menuBtn").boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  });
});
