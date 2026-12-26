# skincare-routine 專案規則

此為獨立的 GitHub Pages 靜態 Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，按順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 狀態。
- App 交付內容修改後執行 `node tools/prepare-preview.mjs` 準備版號並重建 `offline.html`，再跑 `node --test tools/verify.mjs` 與無頭瀏覽器煙霧測試。
- 取得授權前不自行 `git push` 或發布。新 App 首發遵守 **GH 單線解耦規範**：完成驗收、本機 `git commit`、填妥 `tools/directory-names.json` 與 `docs/HANDOFF.md`、登記 Local `catalog.mjs` 並釋放鎖，統一由「GH 發布員」單線建倉與 Pages 發布。

## 本專案特有規格與例外

- **產品定位**：早晚護膚順序與成分衝突（Skincare Routine，Top 100 #070），對標 Picky / Skincare Routine 的 80/20 純淨無廣告版。
- **地區分類**：**(C) 可泛化工具**（無硬法規／地區限定，不標記 `data-region`）。
- **分享按鈕歸類（R053）**：純個人日常護理紀錄工具，個人清單隱私優先不寫入網址；純淨工具連結分享鈕收折於「？」說明頁頂端（不佔主頁）。
- **頂列減肥（R100）**：語言切換選單收於「？」頂端，主頁頂列僅留產品名、`v001 · Beta by TaiOne` 與 `?`。
- **Beta 試作標記**：`version.js` 維持標準 `v001`，頁首低調顯示 `v001 · Beta by TaiOne`；Beta 期提供完整繁中（`zh-TW`）與英文（`en`）雙語 UI，轉正（移除 `Beta`）前再依規範補齊 18 語系 UI 並通過 Persona QA。`tools/directory-names.json` 已填妥完整 18 語系名稱。
- **資料與隱私**：100% 純前端、`localStorage` 保存（帶 `schemaVersion: 1`），無後端、無廣告、無醫療診斷宣稱（附免責聲明）。紀錄型工具提供一鍵 JSON 備份匯出／匯入還原。
- **歷史封存白名單**：`tools/history.mjs` 除 `#feedback` 外亦精確放行 R042 的 `#otherApps` 靜態連結，確保未來升版封存相容。
