/**
 * 抽核的統計（scripts/audit.mjs）：數字錯了，報告的結論就錯了
 */
import { test, expect } from "@playwright/test";
import { wilson, stratified, score, drawSample } from "../scripts/audit.mjs";

test.describe("抽核統計", () => {
  test.skip(({ isMobile }) => isMobile, "和畫面尺寸無關，只跑一次");

  test("Wilson 區間：0/2 和 2/2 不會縮成一個點，也不會超出 0–1", () => {
    const [lo0, hi0] = wilson(0, 2), [lo2, hi2] = wilson(2, 2);
    expect(lo0).toBe(0);
    expect(hi0).toBeCloseTo(0.658, 3);
    expect(lo2).toBeCloseTo(0.342, 3);
    expect(hi2).toBe(1);
  });

  test("查得到的不到一半的層不估：避免只查得到對的造成高估", () => {
    const r = stratified([{ N: 900, n: 1, x: 1, u: 9 }, { N: 100, n: 10, x: 5, u: 0 }]);
    expect(r.p).toBeCloseTo(0.5, 5);
    expect(r.cover).toBeCloseTo(0.1, 5);
  });

  test("「須先評估」地圖有寫才算正確；無法查證不進分母", () => {
    const v = [
      { stratum: "a", N: "10", status: "須先評估", map_warns: "是" },
      { stratum: "a", N: "10", status: "須先評估", map_warns: "否" },
      { stratum: "a", N: "10", status: "無法查證" },
    ];
    const { strata } = score(v);
    expect(strata[0]).toMatchObject({ n: 2, x: 1, u: 1 });
  });

  test("固定種子抽樣可以重現", () => {
    const pts = Array.from({ length: 200 }, (_, i) => ({ i: "n" + i, c: i % 3 ? "water" : "hygiene" }));
    const ids = (s) => s.map((x) => x.p.i).join();
    expect(ids(drawSample(pts, 20, "x"))).toBe(ids(drawSample(pts, 20, "x")));
  });
});
