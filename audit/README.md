# 抽核：地圖上的免費資源此刻能不能用

結果看 [REPORT.md](REPORT.md)。這份說明怎麼重做。

## 檔案

| 檔案 | 怎麼來的 |
|---|---|
| `frame.ndjson`、`frame-meta.json`、`strata.csv` | `node scripts/audit.mjs frame`：下載已發佈網站的免費圖層（抽樣母體） |
| `sample.csv` | `node scripts/audit.mjs sample`：固定種子分層抽 150 筆 |
| `osm-now.json`、`osm-meta.json` | `osm-now`／`osm-meta`：向 OSM API 查目前的標籤和最後編輯時間 |
| `raw/` | 機關原始資料，`probe-gov.mjs --save` 下載，`*.meta.json` 記下載時間與網址 |
| `coords.md` | `node scripts/audit-coords.mjs`：座標方法對照（ADR 0003） |
| `osm-census.csv` | OSM 安全住所、社福、就業每一筆的舊類別與新規則結果（ADR 0004） |
| `compare/` | 衛福部社福中心名錄與比對結果 |
| `verify.csv` | 人工查證結果，每列有狀態、證據連結、備註、查證日期 |
| `todo.csv` | 還沒查證的，交給人打電話或到現場 |
| `SCORE.md` | `node scripts/audit.mjs score` 自動產生 |
| `usability/` | 真機可用性測試腳本與紀錄表 |

## 在 GitHub 上重跑（不用自己的電腦連政府網站）

這個環境連不上 data.gov.tw，所以下載都交給 GitHub Actions「抽核免費資源」（`.github/workflows/audit.yml`）：

1. 改 `audit/request.txt`：`steps:` 寫要跑的步驟（`frame sample osm-now osm-meta datasets coords`），`datasets:` 寫要下載的資料集編號。
2. 推到 `claude/` 或 `audit/` 開頭的分支。工作流程跑完會把結果提交回同一個分支。

## 補查證

1. 打開 `todo.csv`（Excel 可以直接開），依 `how` 欄去查。
2. `status` 填：可用、須先評估、已變動、已消失、不符、無法查證。`map_warns`：地圖有沒有寫「要先評估」（是／否）。`evidence` 填你看到的依據（網址，或「2026-12-20 電話，接聽者說…」），`checked` 填日期。
3. 存檔後跑 `node scripts/audit.mjs score`，`SCORE.md` 會用你填的結果重算。填了 status 的列會覆蓋 `verify.csv` 的同一筆。

## 估計方法

- 每層的比例用 Wilson 95% 信賴區間；整體依各層母體大小加權，含有限母體校正。
- 一層裡查不到的比查得到的多，這層不算進估計（避免「只查得到對的」造成高估），表格會寫「代表母體的 x%」。
- 另外列出「查不到的全當錯／全當對」兩個極端，看結論對查不到的部分有多敏感。
