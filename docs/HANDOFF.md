# skincare-routine 專案交接

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**（未建立 GitHub 遠端、未推送、未修改 `webApps` 公開清單）

## 目標與使用情境
- 來源：9 人陪審團公投榜 Top 100 **#070｜早晚護膚順序與成分衝突 Skincare Routine**（對標 Picky / Skincare Routine）。
- 80/20 核心：成分分析鎖訂閱且廣告導購氾濫 → 純前端離線排定早晚保養步驟與刷酸輪休週期，自動檢查 A 醇／酸類／維 C／藍銅胜肽／BPO 疊擦衝突與質地順序。
- 目標裝置：全裝置 RWD（行動裝置優先 `390×844`，桌面 `1280×800` 雙欄並排檢查面板）。
- 地區歸類：**(C) 可泛化工具**（無地區限制，不標記 `data-region`）。

## 使用者已確認的偏好、專案例外及原因
- 本次明確授權：直接依專業判斷完成實作、自動化測試驗收、本機 Git 首次提交、填妥多語目錄名稱與交接文件（標註待 GH 發布）、登記 Local 清單並釋放鎖，嚴守「新 App 首發 GH 單線解耦」不執行 `gh repo create` / `gh-throttle`。
- 版號與試作標記：`version.js` 為 `v001`；頁首低調顯示 `v001 · Beta by TaiOne`（純文字、不可點擊）。
- R053 分享歸類：純個人護理紀錄工具，個人清單不寫進網址，純淨工具連結分享按鈕放在「？」頂端。
- R100 頂列減肥：語言切換收於「？」頂端，僅保留在地名稱、`v001 · Beta by TaiOne` 與 `?`。
- Beta 語系：介面提供完整 `en` + `zh-TW` 雙語（不混半翻譯），`locales.js` 保留範本 18 語系通用欄位，`tools/directory-names.json` 填妥完整 18 語系名稱。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css`：無印風格溫潤低彩度 RWD（米白 `#f6f4ef` + 鼠尾草綠 `#3a5a4a`），三段式導覽（步驟 / 週期 / 成分庫），原生 `<dialog>` + Top Layer Popover `#toast`（含 Undo 按鈕）。
- `conflicts.js`：16 種活性成分分類、雙向衝突／注意／協同規則表、質地順序（rank 1..8）、AM/PM 防曬與光敏提醒、3 套 Skin Cycling 模板、預設示範清單（含晚間 BHA + Retinoid 真實衝突示範）。
- `app.js`：狀態管理、`localStorage` 安全讀寫（鍵 `skincare-routine.state.v1` / `skincare-routine.language`，帶 `schemaVersion: 1`、損毀 JSON 自動還原）、一鍵 JSON 匯出／匯入還原、4 秒 Undo Toast、全域錯誤逃生橫幅。
- `locales.js`：範本 18 語系通用欄位 + 完整 `en` / `zh-TW` 雙語 UI 文案。
- `site.js` / `download.js` / `versions.js` / `sw.js`：沿用 `webapp-kit` 標準架構（GoatCounter `/skincare-routine/` 線上統計、瀏覽器自動查版與主畫面手動更新雙快取隔離、`Ctrl/⌘+S` 離線下載、按需歷史版本）。
- `icons/app-{180,192,512}.png`：由 `tools/icons.mjs` 自行繪製的極簡滴管水滴與循環弧線圖示。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/prepare-preview.mjs`（內部呼叫 `tools/offline.mjs`）產生，內聯 `style.css`、`version.js`、`locales.js`、`conflicts.js`、`app.js` 及完整 MIT 授權，保留 `#feedback` 與 `#otherApps` 靜態連結（`tools/history.mjs` 同步放行兩者白名單），不含統計腳本、SW 或外部資源。
- 詳見 `docs/RIGHTS.md` 與 `LICENSE`（MIT, © 2026 TaiOne）。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-26 開工前已讀取 `C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`，並寫入 `docs/WEBAPP-RULES.md` 規則快照。
- 無需回改 `webapp-kit` 共用規範。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 測試清單（`webapp-kit/webApps.html`）**：將於交付步驟執行 `node tools/catalog.mjs --add skincare-routine` 與 `--refresh` 登記。
- **GitHub 公開目錄（`webApps`）**：**待 GH 發布員處理**（建倉、推送、啟用 Pages 後投遞 `directory-queue`）。
- 建議公開清單 18 語名稱已填妥於 `tools/directory-names.json`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址（待 GH 發布員建立）
- 預期儲存庫：`peterkuo/skincare-routine`（公開，分支 `main`，Pages 來源 `main` 根目錄）
- 預期正式網址：`https://peterkuo.github.io/skincare-routine/`
- 建議英文 About：`Offline AM/PM skincare layering planner, skin cycling schedule, and active ingredient conflict checker. No login, no ads.`
- 目前狀態：**僅本機 `git init` (`main`) 首次提交，尚未建倉與推送。**

## 如何查核線上版本與本機待發布內容
- 發布前本機版號為 `v001`（頁首顯示 `v001 · Beta by TaiOne`）。
- GH 發布員完成推送與 Pages 部署後，核對 `version.js`、`offline.html` 與首頁實際載入，並同步 `webApps` 目錄及刷新 Local 清單。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/skincare-routine/`，僅 `https://peterkuo.github.io` 頂層線上開啟計一次；單元測試已驗證參數隔離。
- Google Search Console 與 Sitemap：待 GH 發布員上線後按既有流程補驗。

## 已測項目與結果、實機待測項目
- **靜態與單元測試（`node --test tools/verify.mjs`）**：**19/19 PASS**（無重複 HTML id、無寫死根路徑、18 語系通用欄位 + 完整 `en`/`zh-TW` 雙語鍵值、`conflicts.js` 衝突／注意／協同／同瓶複合酸／順序／缺防曬／輪休過濾單元測試、`offline.html` 一致性與白名單、`fixedHTML()` 封存驗證、GoatCounter 參數隔離、SW 與 manifest、`preview.mjs` 放行清單、18 語系 `directory-names.json`、零孤兒互動控件、全 JS 語法解析）。
- **靜態地雷掃描（`webapp-kit/tools/stability-lint.mjs skincare-routine`）**：**PASS（0 error, 0 warn）**。
- **無頭 Edge CDP 真實瀏覽器煙霧測試**（測完已刪除暫存腳本與截圖）：**17 checks PASS，0 `console.error` / `pageerror` / HTTP ≥ 400**。
  - 桌面 `1280×800` 與手機 `390×844` 無水平溢位、核心按鈕 ≥ 44×44px 且中心點 Hit-Test 通過。
  - 頁首低調顯示 `v001 · Beta by TaiOne`，雙語切換 `en` ↔ `zh-TW` 即時更新標題／`#feedback`／`html.lang`。
  - 核心流程走通：初始 PM 示範衝突 → 一鍵暫停化解衝突 → `#toastUndo` 復原衝突 → 新增自訂步驟並重整 `localStorage` 還原 → 週期 14 天排程與切換模板 → 成分庫兩兩互查與搜尋。
  - 損毀 `localStorage` 容錯重載恢復正常不白屏。
  - `file://` 實開 `offline.html` 載入並正常互動（含衝突偵測與 16 種成分庫）。
  - 視覺肉眼檢核：確認桌面雙欄與手機單欄（衝突卡置頂）質感協調、對比清晰、無廉價 emoji。
- **實機待測項目**：iPhone / iPad Safari 加入主畫面、頂端安全區清晰度、螢幕鍵盤遮擋與捲動、Android Chrome 安裝與多份捷徑行為。

## 已知限制與下一步
- **已知限制**：Beta 版 UI 僅提供 `en` / `zh-TW` 雙語；其他瀏覽器語系自動退回英文 UI（但 `tools/directory-names.json` 已齊全 18 語系）。本工具僅供一般保養參考，不構成醫療診斷；處方級外用／口服藥物請遵醫囑。
- **待實機測試**：iPhone / iPad Safari 加入主畫面、頂端安全區清晰度、螢幕鍵盤輸入遮擋與捲動、Android Chrome 安裝與多份捷徑行為。
- **下一步**：由 **GH 發布員**單線建倉、推送、啟用 Pages、線上驗收與投遞 `directory-queue`。日後轉正（移除 `Beta`）前補齊 18 語系 UI 並執行 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T15:20:14.834Z
- **GitHub 儲存庫**：https://github.com/peterkuo/skincare-routine（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/skincare-routine/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs skincare-routine --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 2 P0/P1 修繕（v002 · Beta，2026-12-27）
- **修復 `LIVE_HIDDEN_BUG`（R105）**：於 `style.css` 新增全域 `[hidden] { display: none !important; }`，解決 `#stepDeleteBtn.btn-danger-ghost` 穿透顯示。
- **移除 2 處原生對話框（R099）**：`app.js` 匯入備份與恢復預設兩處 `window.confirm()` 改為自訂 `<dialog id="confirmDialog">`；`#helpDialog` 移至 `<dialog>` 首位（R168）。
- **放大手機觸控熱區**：`.btn-inline` 與手機 `.mini-btn`／`.filter-chip`／`.ing-toggle` 全擴至 `≥44×44px`（`smallCount` 由 7 降至 `0`）。
- **消除 Beta 雙語 `i18n-missing-key` 雜訊**：`locales.js` 針對非 `en`/`zh-TW` 的 16 語系自動補齊缺少的應用程式鍵（保留各語系原生共用殼層字串），`stability-lint` 由 2,003 error 降至 0 error / 0 warn。
- **驗收**：`verify.mjs` 19/19、`stability-lint` 0 error / 0 warn、`stability-smoke` 8/8 gates；已封存 `history/v001.html`。
