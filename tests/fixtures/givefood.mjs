// Give Food 名錄的測試資料：欄位和 2026-12-31 下載的真實檔案相同
const point = (lat, lng, properties) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties });
const url = "https://www.givefood.org.uk/needs/at/";

export const LOCATIONS = { features: [
  point(51.5085, -0.1265, { name: "Hall, Test Foodbank", slug: "hall", foodbank_slug: "test", address: "Test Hall\r\n1 Test Street \nLondon\r\nWC2N 0AA", telephone: "02000000000", url: url + "test/hall/" }),
  point(53.4808, -2.2426, { name: "Manchester, Other Foodbank", slug: "m", foodbank_slug: "other", address: "Manchester", url: url + "other/m/" }), // 不在倫敦
  point(51.51, -0.12, { name: "Women's Refuge, Safe Foodbank", slug: "w", foodbank_slug: "safe", address: "Shelter for women\r\nLondon", url: url + "safe/w/" }), // 敏感地點
] };
export const FOODBANKS = { features: [
  point(51.507, -0.129, { name: "Test", full_name: "Test Foodbank", slug: "test", address: "Office", url: url + "test/" }), // 有發放點：機構地址是辦公室，不放
  point(51.506, -0.125, { name: "Solo", full_name: "Solo Foodbank", slug: "solo", address: "Solo Church\r\nLondon", telephone: "02000000001", url: "javascript:alert(1)" }),
  point(51.505, -0.124, { name: "St X Primary School", full_name: "St X Primary School Foodbank", slug: "x", address: "London", url: url + "x/" }), // 只發給自己的學生
] };
