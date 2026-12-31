import { loadBrowserScripts } from "./lib.mjs";

const { PILOTS } = loadBrowserScripts("docs/js/categories.js");

// 覆蓋率報告使用的預設區域：[南, 西, 北, 東]
export const AREAS = {
  台北: [24.96, 121.45, 25.21, 121.67],
  新北: [24.67, 121.28, 25.30, 122.01],
  桃園: [24.59, 120.98, 25.12, 121.48],
  台中: [24.00, 120.46, 24.45, 121.45],
  台南: [22.88, 120.03, 23.41, 120.66],
  高雄: [22.47, 120.17, 23.47, 121.05],
  萬華: [25.01, 121.48, 25.05, 121.51],
  台北車站: [25.035, 121.505, 25.06, 121.53],
  倫敦: PILOTS.find((x) => x.id === "london").box,
};

// 英文別名（Windows 命令列或 CI 不方便打中文時用）
export const ALIAS = {
  taipei: "台北", "new-taipei": "新北", taoyuan: "桃園", taichung: "台中",
  tainan: "台南", kaohsiung: "高雄", wanhua: "萬華", "taipei-station": "台北車站", london: "倫敦",
};
