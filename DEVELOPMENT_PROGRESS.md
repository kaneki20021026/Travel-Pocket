# Cheap.com（原 Travel Pocket）— 開發進度與新對話交接紀錄

> 最新進度請見文末第 72 節（2026-12-10 電子票券與附件顯示範圍）；拆檔結構與回歸測試見第 31 節。歷史功能狀態以最新節及 main 為準。

> 更新日期：2026-12-10
> GitHub Repository：[`kaneki20021026/Travel-Pocket`](https://github.com/kaneki20021026/Travel-Pocket)  
> 分支：`main`  
> 主要程式：`index.html`、`assets/css/app.css`、`assets/js/*.js`、`sw.js`
> 文件用途：記錄目前已確認的功能、近期修改、未驗證項目，以及下一次對話的接續方式。

## 1. 專案定位及已確認要求

**Cheap.com**（原顯示名稱：Travel Pocket）是以手機、尤其 iPhone Safari / 加入主畫面（Home Screen）使用為主的日本旅行 HTML/PWA 工具。GitHub repository 仍為 `kaneki20021026/Travel-Pocket`，歷史程式內部儲存鍵及檔名沿用 Travel Pocket，以保護既有資料。

- 已分離 HTML、CSS、JavaScript：`index.html` 為頁面骨架，樣式及腳本位於 `assets/css/`、`assets/js/`；完整結構見第 31.2 節。
- 採用手機本機儲存旅程資料，以及 JSON 匯出備份／匯入還原；不以雲端帳號同步為必要功能。
- 主要底部分頁：**首頁、行程、附近、收據、其他**。
- 視覺方向：淺藍色、液態玻璃（glass / blur）、精準的 iPhone 安全區和元素對齊。
- 使用者要求：每次只修改指定範圍；保留其餘 UI、圖示、功能與資料。
- 一般工作流程：讀取 GitHub `main` 最新 `index.html`、相關 `assets/` 檔案及 `sw.js` → 找到相關程式 → 最小幅度修改 → 檢查 JavaScript 語法 → commit 到 GitHub → 回覆 commit SHA。
- 若使用者要求「先預覽／先展示」，**先在對話提供可互動 HTML 原型，取得確認後才修改 GitHub**。

## 2. 最近已完成修改（由舊到新）

| Commit（短碼） | 內容 |
| --- | --- |
| `4d3a39f` | 修正五天天氣預報 UV 太陽 SVG 原本被寫死為藍色的問題，以及當時無法顯示的箭嘴；調整卡片樣式。 |
| `51b17d8` | 按要求移除天氣卡片展開箭嘴；UV 數字與 UV Icon 統一橙色。 |
| `1166004` | 將五天天氣的 UV、降雪、降雨、最高／最低標題對齊到同一水平列。 |
| `51e385d` | 曾加入根據 UV、降雨、溫度數值改變顏色的功能。 |
| `aa7f80c` | **依使用者最新決定撤銷動態顏色**，恢復固定配色。此決定應維持，除非使用者再次要求。 |
| `32116a4` | 將航班日期（去程 `2027/01/09`）移到「航班動態」標題右側，並隨去程／回程切換。 |
| `4b01aad` | 加入底部五分頁 **330ms 柔和磁吸導覽列**：左右拖曳、放手吸附、點擊切換；無明顯彈跳。 |
| `3ae12f7` | 防止長按底部導覽列時選取文字、選取或拖曳 Icon，以及減少 iOS 長按選單。 |
| `49ea5b8` | 修正按「去程／回程」時 Google Maps 地圖反覆重新載入：改為局部更新航班卡片，不再整頁 `render()`。 |
| `b7c6100` | 首頁及附近地圖預載並常駐 DOM，切頁／天氣更新不再反覆重建 iframe；30 分鐘按需刷新、GPS 位移約 180 米刷新，定位重新檢查節流至 5 分鐘。 |
| `7bcdf8a` | 設定與備份：去程／回程航班編號和出發日期改為同一行，兼顧較窄 iPhone 螢幕。 |
| `4eddc80` | 「設定與工具」快捷選單移除重複的酒店設定、JSON 匯出、JSON 匯入、重新詢問權限入口；功能集中至「設定與備份」。 |
| `72903a5` | 所有彈窗與全螢幕收據照片的關閉按鈕統一為無邊框 X 圖示，保留原有關閉事件。 |
| `025d15e` | App 顯示名稱由 Travel Pocket 改為 **Cheap.com**：頁面品牌、瀏覽器標題、iPhone Home Screen 預設標題與彈窗標題。儲存鍵、資料格式及 repo 名稱不變。 |
| `4036c1e` | 左上角改為使用者確認的 A「飛行軌跡」48px SVG、無背景；品牌名稱小數點曾設深藍色。 |
| `6d9011f`、`51986f4`、`a5510c3`、`ef8fa3c` | 品牌字色的多輪試驗：白字／白點、描邊等；**最終以 `ef8fa3c` 為準**，Cheap.com 包含「.」一律為純深藍色 `#173E62`、**無文字描邊**。 |
| `c00e438` | 「設定與備份」最上方加入 48px 飛行軌跡 Icon＋Cheap.com 文字、右側無邊框 X。 |
| `a15c2f0` | 「行程管理」與「其他管理」頂部亦使用相同品牌 Icon＋名稱和 X。 |
| `5b17ce4` | 「行程管理」改為頂部品牌列固定、`.tp26m-modal-scroll` 區塊獨立上下滑動；日期橫向滑動及編輯邏輯保留。 |
| `451c8c1` | 針對 iPhone Home Screen 關閉設定彈窗後狀態列仍深藍的回報，加入 `#tpPwaStatusGuard` 相容性嘗試；**實機修正效果待使用者驗證，不可當作已確認解決**。 |

**注意：** 上述為當時的修改 commit，後續其他提交可能已改變程式。每次開始工作，必須重新讀取最新 `main`，不要以舊 SHA 或本文件作為實際原始碼。

## 3. 現有主要功能及技術安排

### 3.1 首頁

- 天氣卡片可點擊展開／收起未來五天天氣預報。
- 預報欄位包含日期、天氣狀況、UV、降雪、降雨、最高／最低溫度。
- UV 數字及太陽 Icon 使用一致橙色；降雪、降雨與溫度使用原本固定配色，**不要恢復按數值自動變色**。
- 天氣卡片**沒有展開箭嘴**，但仍可點擊展開／收起。
- 預報使用 Open-Meteo。現有程式在缺少獨立降雪機率資料時顯示 `0%`；**此數值是 UI fallback，不代表實際預報降雪機率為零**。若未來改善資料準確度，應先向使用者說明方案。
- 首頁包含 Google Maps 附近預覽（iframe）；切換航班資料不應使其重新載入。
- 航班動態有去程／回程、日期、航班號、機場、時間、閘口、展開資訊及 AeroDataBox API／快取邏輯。
- 已確認航班預設資料（以實際最新程式為準）：
  - 去程：`CX584`，`2027/01/09`，HKG → CTS，10:25 → 16:00。
  - 回程：`CX587`，`2027/01/16`，CTS → HKG，19:05 → 23:55。
- 切換去程／回程及展開航班資訊，現在透過 `tpFlightUpdateCard()` 局部替換 `.tp-flight`，避免重建首頁地圖 iframe。
- 航班 API 非同步查詢完成時，亦改為局部更新航班卡片；不要不必要地恢復整頁 `render()`。

### 3.2 底部磁吸導覽列

- 五個分頁：首頁、行程、附近、收據、其他。
- 已確認的方案是 **330ms 柔和減速動畫**，不是有明顯彈跳的 spring 效果。
- 支援點擊切換，以及在導覽列左右拖動後磁吸至最近的分頁。
- 保留原有底部 dock 的位置、高度、圓角、液態玻璃背景及 iPhone safe-area 安排。
- 已加入 `user-select:none`、`-webkit-touch-callout:none` 等，避免長按選取文字或 Icon。
- 相關程式名稱：`tp-nav-magnet`、`tpNavSetMagnet()`、`tpNavEnableSwipe()`。
- **實機待確認：** 手指拖曳的連續性、放手吸附位置、點擊／滑動事件衝突，以及不同 iPhone 螢幕尺寸上的對齊。

### 3.3 其他分頁

- 行程：管理旅行日程、日期及行程卡片。
- 附近：附近探索及 Google Maps iframe 預覽、地點類別和 Google Maps 搜尋入口。
- 收據：旅行收據／開支相關功能。
-  其他：**電子票券與預約資料、旅行清單 Checklist、我的常用連結**及相關管理；原本「收藏／連結」的導覽命名已改為「其他」，圖示為網格。詳細最新實作請參閱第 8 節。

## 4. 最新問題及解法

### 問題：每次點擊「去程／回程」，地圖重新載入

**根本原因：** 原本航班按鈕事件直接呼叫 `render()`，該函式會重建 `#screen` 全部 HTML；首頁 Google Maps iframe 被銷毀再建立，因而刷新。

**已採取的修正：**

1. 新增 `tpFlightUpdateCard()`。
2. 去程、回程、展開／收起事件只更新 `.tp-flight` 卡片。
3. 航班 API 查詢完成亦改為更新航班卡片。
4. 避免這些航班專用事件觸發首頁 Google Maps iframe 重建。

**尚待確認：** 部署後在 iPhone Safari／Home Screen 實際連續切換去程／回程，檢查地圖是否保持原本狀態。

### 4.1 新增：首頁／附近地圖 iframe 保留及預載（2026-11-18）

- **原因：** 舊版 `render()` 每次 `#screen.innerHTML` 全量替換，除了航班切換外，切換任何分頁及天氣、GPS 的刷新都會銷毀 iframe。
- **修正：** `tpMapEnsurePanels()` 建立常駐的首頁、附近及其他內容容器；`tpMapMorph()` 僅更新所需 DOM，刻意保留兩個 Google Maps iframe 及原本的瀏覽上下文。隱藏頁面以 `hidden` 切換，iframe 不從 DOM 移除。
- **預載：** GPS 可用時，首頁與附近兩幅 Google Maps 地圖均以 `loading="eager"` 建立，即使另一分頁尚未打開也會先載入。
- **更新策略：** `TP_MAP_REFRESH_MS=30*60*1000`。已載入地圖在頁面切換時重用；超過 30 分鐘，於返回該地圖頁、render 或 App 返回前景時按需刷新；不設每幾秒強制刷新，避免使用者正在瀏覽時畫面跳動。
- **即時更新：** 分類切換或相對上次地圖定位已移動至少 `TP_MAP_MOVE_METERS=180` 米時，更新 Google Maps iframe 位置／分類。位移距離為兩個 GPS 座標的直線距離，非步行距離。
- **GPS：** 背景返回時的最短重新定位間隔由 60 秒調整為 5 分鐘；手動更新定位仍可立即執行。
- **驗證：** 更新前完成 JavaScript 語法檢查，GitHub commit `b7c6100`。**尚未在 iPhone Safari / Home Screen 實機驗證**切頁、地圖互動及不同裝置記憶體管理；Google 地圖 iframe 的第三方載入限制亦無法由此程式強制解除。
- **後續限制：** 目前地圖仍採用 Google Maps 的非官方 legacy `output=embed` 網址，不保證 Google 永遠允許其嵌入；請勿將其視為受官方 SLA 支援的地圖 API。

### 4.2 品牌及設定／管理彈窗（2026-11-18 至 19）

- **現用名稱：** `Cheap.com`，HTML `<title>`、iOS `apple-mobile-web-app-title`、首頁品牌及彈窗品牌已同步更新；GitHub 儲存庫名稱仍為 `Travel-Pocket`。
- **首頁品牌 Icon：** 48 × 48px 的 A「飛行軌跡」SVG（紙飛機＋虛線軌跡），**透明無背景／無邊框／無陰影**。目前 `Cheap.com` 全部字母與「.」均使用純深藍色 `#173E62`；不使用文字描邊。副標題「旅行行程 · 地圖 · 天氣 · 其他」保留既有配色。
- **彈窗頂部：** 「設定與備份」、「行程管理」、「其他管理」均有相同的 48px 品牌 Icon 和 Cheap.com 名稱；右側 X 按鈕無邊框。其他普通編輯彈窗沿用原本標題配置。
- **行程管理滑動：** `openModal()` 對 `manageTripPanel()` 使用 `.tp26m-modal-scroll` 捲動容器；`.tp26m-top` 與分隔線在容器之外，固定頂部；僅內容向上／下滑動。這是模仿「設定與備份」標題固定的效果。尚需在 iPhone 確認長行程、日期橫向拖曳與彈窗高度。
- **設定與備份：** 去程／回程航班號和日期在同一行。酒店設定、匯出 JSON、匯入 JSON、重新詢問定位權限已在此頁面，右上角「設定與工具」選單不再重複提供上述四項入口。資料本身未刪除。
- **統一 X：** 彈窗及收據大圖的關閉圖示已統一，點按範圍 40px；原有關閉功能仍保留。

### 4.3 iPhone Home Screen 頂部狀態列顏色殘留（最近回報）

- **使用者真機回報：** iPhone 加入 Home Screen 後，打開再關閉「設定與備份」，最上方 iOS 狀態列有時保持**深藍色**，即使首頁已回復淺藍背景。使用者提供的截圖可見頂部狀態列色塊與主頁背景不一致。
- **程式現況：** `#overlay .modal-back` 使用深藍遮罩 `rgba(40,79,116,.78)`；開啟彈窗時 `body.modal-open` 隱藏主頁 `.header` 和 `.nav`，關閉時 `closeModal()` 移除 overlay 內容及 `modal-open` 類別。
- **已提交嘗試（`451c8c1`）：** 在 `index.html` 加入僅適用 `html.tp-home-screen` 的 `#tpPwaStatusGuard` 色彩參考元素，使用 `#B9D5EE`。此元素採 `background-clip:text`，**並非保證能被 iOS 系統狀態列取樣的可見背景層**；目前沒有真機證據證明有效。
- **重要：這個問題尚未標記為「已修復」。** 應先讓使用者在 iPhone Home Screen App 關閉重開、打開／關閉設定與備份、行程管理、其他管理後驗證。如仍存在，優先調查 iOS WebKit 狀態列合成／`apple-mobile-web-app-status-bar-style`／overlay 層的方案；任何可見上方背景補丁都應先預覽，避免重現使用者此前不喜歡的頂部背景或安全區位移。
- **不得隨意改動：** 首頁／PWA 額外 top padding（26px）、底部導覽 dock 或先前已確認的淺藍背景。

### 4.4 Open-Meteo 連線問題及天氣容錯（尚未修改主程式）

- 使用者曾遇到「天氣暫時無法載入 · 連線逾時」，亦曾透過不同地點的 Open-Meteo 測試網址取得正常回應；**未有證據證實香港或日本被地區封鎖**。
- 使用者觀察到 VPN 有時造成失敗、但 VPN 開啟時也可能正常；只能判斷為可能的間歇性網絡／VPN／API 路由問題，不可斷言原因已確認。
- **現有主程式** `fetchWeather()` 使用 Open-Meteo，`AbortController` 的逾時仍為 **12,000ms（12 秒）**，`cache:'no-store'`。此前討論過的 **20 秒逾時、失敗後重試一次、15 分鐘快取、顯示上次成功資料及最後更新時間** 仍屬**建議方案，未獲明確授權提交，也未在 GitHub 實作**。
- 曾製作獨立的 Open-Meteo 測試 HTML 用於手機網絡診斷；它**不是 Cheap.com 主程式的一部分**，也沒有加入 GitHub。對話內嵌測試出現 3ms 連線失敗時，不能當作 Open-Meteo 故障證據。

### 4.5 當時程式快照及驗證狀態（歷史紀錄；最新見第 8 節）

- 本文件更新前已重新讀取 `main/index.html`，內容 blob SHA：`d872b9bb694ddb679a7ab78262b6f33f9f9da6f0`；該版本包含上述品牌、行程管理獨立滾動及狀態列修正嘗試。
- 本次只更新 `DEVELOPMENT_PROGRESS.md`，**未修改 `index.html`**。
- 過去修改已做 JavaScript 語法檢查；沒有可聲稱的完整 iPhone Home Screen 實機測試。新問題應依使用者最新截圖／實機回報處理。

## 5. 下一次開發時注意

1. **先讀最新 GitHub 原始碼**：`kaneki20021026/Travel-Pocket` → `main` → `index.html`。
2. 先檢查現有 CSS 是否有多層 `!important` 覆寫；不要只新增一條無效 CSS。
3. 修改天氣 SVG 顏色時留意 SVG `symbol` 內可能寫死 `stroke`，外層 CSS 未必能覆蓋。
4. 切換航班卡片時避免全頁重新渲染，以免 iframe 刷新；保留首頁／附近地圖的持久 iframe 機制。
5. 底部 dock 需要維持已確認的 330ms 柔和磁吸效果及禁止長按選取。
6. 保留 Home Screen／Safari 不同 safe-area 設定，避免頂部或底部出現遮擋與空白；**最近的 iOS 頂部深藍色狀態列殘留仍待實機驗證，勿直接宣稱修復完成。**
7. 修改後至少做 JavaScript 語法檢查；如無實機測試能力，明確標示「尚未實機驗證」。
8. GitHub commit 成功不等於 GitHub Pages 已部署完成；如用戶反映看不到更新，應檢查部署與瀏覽器快取。
9. 使用者偏好繁體中文（香港），簡潔說明修改範圍、結果及 commit。
10. 不要在使用者只要求預覽時擅自提交程式。

## 6. 品牌改名階段交接狀態（歷史紀錄；最新進度見第 8 節）

- 本文件建立時已讀取 `main/index.html`，確認程式包含 `tp-nav-magnet`、`tpFlightUpdateCard()` 及 `weatherForecastHtml()`。
- **最新產品名稱為 Cheap.com**；首頁、設定與備份、行程管理及其他管理已使用所確認的飛行軌跡品牌設計（純深藍文字）。
- **最新程式修改為 `451c8c1`**：嘗試處理 iPhone Home Screen 關閉彈窗後頂部深藍狀態列殘留，尚待實機驗證。此前 `5b17ce4` 已固定行程管理頂部 Logo 並獨立滾動內容。
- 首頁／附近地圖 iframe 預載及按需刷新（`b7c6100`）與航班局部更新（`49ea5b8`）仍應保留。
- 本文件只是進度紀錄，不代表已對所有功能進行端到端測試。
- **下一次對話可直接說：**「繼續 Cheap.com（原 Travel Pocket），先讀取 GitHub `main` 最新 `index.html` 和 `DEVELOPMENT_PROGRESS.md`，按照我下一個要求修改，其他 UI 不變。」

---
_本紀錄由 ChatGPT 根據開發對話及 GitHub 程式整理；每次仍須核對 `main` 最新版本。_

## 7. 全站視覺統一：首頁玻璃延伸（2026-11-19）

- 使用者已在互動預覽選定「首頁玻璃延伸」，採逐頁套用。
- 第一階段 `db321a6`：每日行程卡片、日期列及時間格統一玻璃表面、深藍文字和字級。使用者回覆「沒有問題，可以繼續套用」，授權繼續其餘頁面。
- 第二階段 `f77b551`：附近、收據（包括匯率計算機）、其他、設定與備份、行程／連結管理及編輯彈窗統一樣式。以 `--cheap-*` 變數集中管理玻璃、內層表面、陰影、深藍主色及藍灰輔助文字。
- 主要操作與選取狀態採深藍色；刪除／錯誤保留紅色語意。輸入欄位使用相同底色、邊框、圓角及 16px 字體。小型日期、計算機與排序控制保留適合原有尺寸的字級。
- 新樣式限定於附近、收據、其他及 `#overlay`；首頁和已確認的行程頁樣式不變。只新增 CSS，沒有改動 JavaScript、資料儲存、事件、地圖 iframe、導覽列、彈窗高度／捲動或 PWA 安全區。
- 彈窗保持原有不透明淺藍底，內層卡片採玻璃樣式；未改動頂部狀態列相容性處理，該問題仍不能標記為已修復。
- 驗證：JavaScript 語法通過，確認第二階段所有腳本與修改前逐字相同；新增樣式括號配對檢查通過。本機 HTTP 預覽因環境不允許監聽連線未能啟動，瀏覽器亦不允許 file URL，未完成瀏覽器或 iPhone 實機視覺驗證。需留意窄螢幕、長文字和設定表單顯示。

## 8. 「其他」頁面：電子票券、旅行清單及統一液態玻璃（2026-11-19）

### 8.1 相關 GitHub 提交

| Commit | 內容 |
| --- | --- |
| `141808d` | 為「其他」頁面加入電子票券／預約資料與旅行清單的功能及互動設計，包含本機持久化及 JSON 備份／還原資料。 |
| `df05b5a` | 補上新增區塊所需的 SVG Icon（票券與清單），避免正式頁面顯示空白圖示。 |
| `f42e547` | 將「其他」頁面兩個新增區塊與原有液態玻璃風格統一，並把「我的常用連結」標題及其下方連結合併成同一張玻璃卡片。**這是本節撰寫時最新確認的 `index.html` 程式提交。** |

最新 `index.html` 檔案 blob SHA（本節更新時讀取）：`5e0cec62faa189af28efaae8111997411700013d`。往後仍應重新讀取 GitHub `main`，不可假定 SHA 永久不變。

### 8.2 最新已確認的「其他」頁面 UI

使用者先在 ChatGPT 對話互動 HTML 原型反覆確認設計，之後才授權更新 GitHub：

1. **三個主要區塊**：電子票券與預約資料、旅行清單 Checklist、我的常用連結；每個區塊延用 Cheap.com 已定義的淺藍色液態玻璃視覺，包括透明／模糊、玻璃邊框、圓角、內部表面及柔和陰影。盡量沿用 `--cheap-glass`、`--cheap-inner` 等共用設計變數，避免新增卡片與其他頁面在材質和字體上不一致。
2. **常用連結合併**：「我的常用連結」標題及下方所有網站放入**同一張玻璃卡片**，不再每一項連結都各自使用外層玻璃卡片；各連結以同一個卡片內的列及輕量分隔線排列。保留原本已儲存的連結名稱、網址、備註、可點擊開啟、網站 favicon 及備用 Icon，不得替換為原型中的示範網站。
3. **一致的區塊標題 Icon**：三個標題均使用相近的方圓角玻璃 Icon 容器、尺寸、線條及左右間距，連結區標題參考其他卡片的 Icon。
4. **旅行清單收合狀態**：保留兩項依分類及事項順序排列的未完成待辦；勾選後補上下一項，不要每勾一項就直接跳分類。當前第一項待辦所屬的**分類名稱標籤位於「旅行清單 Checklist」標題同一行右邊、展開箭嘴左邊**；不顯示「目前分類」前綴、圓點或獨立的一行。完成當前分類後標籤自動切換至下一個未完成分類。
5. **旅行清單展開狀態**：一體式玻璃分類工具列、同一行對齊的編輯按鈕，視窗寬度對應同時顯示四個分類；左右滑動切換更多分類，支援分類新增、刪除及長按拖曳排序。編輯模式的分類名稱直接垂直置中，**沒有文字上方的兩條拖曳提示短線**。
6. **清單待辦**：白色內層卡片、非黑色的未選 Checkbox、文字保持足夠深的藍灰色；最底部常駐一條與其他待辦相同的**白色空白輸入列**，提示詞「輸入新事項…」，**不要虛線框、不要「＋」符號、不要額外「新增」按鈕**。輸入 Enter 或離開欄位時新增項目。
7. **刪除操作**：待辦事項垃圾桶、分類編輯模式右上角「×」與票券刪除操作採紅色提示，**刪除按鈕不要外框**；其他操作保留既有藍色系。
8. **電子票券／預約資料**：可新增、檢視、修改、刪除項目；名稱、類型、備註、圖片／QR Code 截圖，不要求日期或預約編號。票券資料及圖片需隨本機資料和 JSON 備份一併保存；圖片上傳須考慮 iPhone 瀏覽器的空間限制。

### 8.3 資料、程式結構及驗證

- 頁面入口為 `linksPage()`；外層主要標記為 `.tp-other-root`，功能區塊為 `.tp-other-card`、分類區為 `.tp-other-toolbar`，合併連結區為 `.tp-other-links`。
- 旅行清單由 `tpOtherChecklist()` 存取 `data.travelChecklist`；票券由 `tpOtherTickets()` 存取 `data.travelTickets`。儲存使用既有 `persist()`，透過既有 JSON 備份／還原流程處理整體資料；保留原本的 `data.favs` 常用連結資料。
- 圖片載入／縮圖處理函式為 `tpOtherReadPhoto()`；應繼續避免超大圖片耗盡本機儲存配額。
- `f42e547` 確認只改動 `index.html`，將常用連結合併為單一卡片並調整玻璃樣式。更新本紀錄前，重新讀取 `main/index.html` 並執行 JavaScript 語法解析，**PASS**；確認共用玻璃變數、合併連結版面、票券與清單函式、票券圖片處理和相應 SVG Icon 均可在原始碼找到。
- **上述是原始碼及靜態檢查，不等於完成 iPhone Safari／Home Screen 的視覺及端到端功能測試。** 尤其應實機核對玻璃模糊與透明度、三張卡片的一致性、長名稱換行、分類拖曳、圖片上傳與 JSON 還原、連結開啟、部署後快取。
- 其他頁面（首頁、行程、附近、收據、設定與備份）、330ms 磁吸導覽列、地圖 iframe 保留策略、Home Screen safe-area 及既有本機資料格式應保持不變；不要為了微調「其他」頁面而重寫全站。
- 此次只更新 `DEVELOPMENT_PROGRESS.md`，不對 `index.html` 作額外修改。

### 8.4 下次對話建議起點

> 繼續 Cheap.com，先讀取 GitHub `kaneki20021026/Travel-Pocket` 的 `main/index.html` 及 `DEVELOPMENT_PROGRESS.md`。目前「其他」頁面已經完成新增票券／旅行清單，以及 `f42e547` 的液態玻璃統一和常用連結合併。接下來按照我的新要求繼續，其他頁面及原有資料不變；先預覽的要求使用對話互動 HTML。

## 8. 其他頁面：電子票券、Checklist 與液態玻璃統一（2026-11-19）

### 8.1 目前最新 GitHub 狀態（已讀取確認）

- Repository：`kaneki20021026/Travel-Pocket`，分支 `main`，單檔前端 `index.html`。
- 本段更新前最新 **程式** commit：[`f42e547`](https://github.com/kaneki20021026/Travel-Pocket/commit/f42e547aa9f52123d42ec71d665de83fcd2e3350)，內容為「Unify Other page with existing liquid glass and group saved links into one card」。
- 本段核對 `index.html` blob SHA：`5e0cec62faa189af28efaae8111997411700013d`。舊的第 4.5、6 節為歷史紀錄；**以本節及最新 `main/index.html` 為準**。
- 相關近期 commits：[`141808d`](https://github.com/kaneki20021026/Travel-Pocket/commit/141808dc9d957288f7a35154a3bc03d49c34afe4) 加入「其他」頁的票券及 Checklist 互動與本機資料；[`df05b5a`](https://github.com/kaneki20021026/Travel-Pocket/commit/df05b5a15c392a8857cf9b126a5773176e845405) 補齊票券與清單 SVG Icon；[`f42e547`](https://github.com/kaneki20021026/Travel-Pocket/commit/f42e547aa9f52123d42ec71d665de83fcd2e3350) 套用使用者確認的新玻璃風格及整合連結。
- 此次依要求**只更新 `DEVELOPMENT_PROGRESS.md`**，不再改動 `index.html`。

### 8.2 「其他」頁面：已確認的最新 UI

版面順序：
1. 「電子票券與預約資料」獨立可展開玻璃卡片。
2. 「旅行清單 Checklist」獨立可展開玻璃卡片。
3. 「我的常用連結」**標題與實際已儲存的所有連結合併成同一張玻璃卡片**（不再出現標題獨立、每條連結各一張外層卡片的效果）。

**統一液態玻璃：**

- 三個外層區塊均沿用 Cheap.com 已有的 `--cheap-glass`、`--cheap-inner`、`--cheap-border`、`--cheap-shadow` 等視覺變數，並使用相同的模糊、半透明、亮邊、圓角及層次；不得再讓新區塊變成不一致的實心灰白卡片。
- 三個標題 Icon 采用相同尺寸及圓角半透明背景；常用連結標題使用「連結」Icon，其他兩個分別使用「票券」及「清單」Icon。
- 「我的常用連結」仍使用既有 `data.favs`、`normalizeLinkUrl()`、`siteFavicon()`、`linkFaviconError()`，各行連結保留網站圖示、名稱、輔助文字及開啟連結行為；**不可以把預覽用的假連結加入正式資料**。
- 頁面程式重點：`linksPage()`、`tpOtherWidgets()`；樣式集中於 `.tp-other-root` 作用域，盡量不要改動其他分頁 CSS。

**旅行清單 Checklist（已確認）：**

- 收合狀態直接顯示依分類順序排列的 **兩項未完成事項**，每勾選一項即補入下一項；先完成同分類再順序移往後續分類，不應每次勾選都強制換分類視圖。
- 收合時**分類名稱小標籤放在「旅行清單 Checklist」標題同一行的右側、展開箭嘴之前**；只顯示「行李／出發前」等名稱，不加「目前分類」字樣、不獨立佔一行。標籤由第一個待辦事項所屬分類自動更新；展開時隱藏標題標籤。
- 展開後有一條對齊的一體式玻璃分類工具列，**同時可見四格分類**；左右滑動並磁吸分格，右側編輯 Icon 垂直對齊。
- 編輯分類時顯示「＋」新增分類、紅色「×」刪除；分類文字上方**不要**拖曳短線。可長按分類名稱拖動排序。
- 事項以白色、實線圓角卡片呈現；底部最後一列永遠是同樣白色樣式的**「輸入新事項…」**空白 Checkbox 事項，**無虛線框、無「＋」Icon、無額外「新增行李事項」表單和新增按鈕**； Enter／完成或失焦可儲存。
- 待辦 Checkbox 未選取時為白底淺藍框。刪除用紅色 Icon／淡紅底，**不要按鈕外邊框**。保留深藍文字，避免低對比的淺灰字。
- 分類排序、勾選、刪除、增加事項的功能不可因樣式微調而失效。

**電子票券與預約資料（已確認）：**

- 可收合／展開、新增、選取查看、編輯、刪除票券；類型包含酒店、交通、景點門票、航班、其他。
- 輸入欄位為**名稱、類型、選填備註、選填票券／QR Code 圖片**；使用者已指定**不需要日期或預約編號**。
- 圖片可從手機選取；目前程式嘗試縮圖及壓縮後存成 Data URL。票券初始為空，不要灌入預覽中虛構的酒店／JR 車票。
- 刪除票券維持紅色提示語意，保留資料處理功能。

### 8.3 儲存、備份及相容性

- 繼續使用原有 `data` 狀態及 `persist()` 保存，不新增強制帳號或雲端同步。
- 清單資料欄位：`data.travelChecklist`（`categories`、`tasks`）；票券資料欄位：`data.travelTickets`，包含選填圖片的 Data URL。
- JSON 匯出依原本對整個 `data` 物件序列化的方式，涵蓋上述欄位；匯入後應確認 UI 正常還原，尤其圖片容量與舊資料相容性。注意瀏覽器儲存容量有限，大圖可能無法成功保存；重要票券請另存原圖。
- 舊有資料儲存鍵、行程、收據、地圖、航班、連結資料不可因新頁面被重設。保留現有網址及 GitHub 名稱。
- 正式實作不必帶入對話 HTML 原型中的示範連結／示範票券。程式碼目前對全新 Checklist 會建立預設範例事項；若使用者要求空白起始清單，再另外討論變更，勿擅自清除既有資料。

### 8.4 驗證結果及未完成驗證

- 已檢查 `main/index.html`，確有三張卡片、新的連結整合、`tpOtherWidgets()`、`tpOtherReadPhoto()`、`travelChecklist`、`travelTickets` 及必要 SVG Icon；當次讀取版本的整體 JavaScript **語法檢查通過**。
- GitHub `f42e547` 已更動正式頁面的結構與玻璃樣式，但**未有真機 Safari / iPhone Home Screen 的逐像素驗證**；不能聲稱與對話預覽百分之百一致。
- 仍需在實際 iPhone 測試：玻璃背景與首頁是否一致；窄螢幕文字／標籤／分類列是否對齊；長按排序與橫向捲動是否衝突；同分類待辦補位；新增事項的 iOS 鍵盤完成鍵；圖片上傳及重新開啟；重新整理後本機儲存；JSON 匯入／匯出還原（尤其票券圖片）；原有連結開啟及網站 favicon fallback。
- 原本已記錄的 **iOS Home Screen 頂部深藍狀態列殘留**及其他實機未驗證事項，亦未因本次功能更新而自動視為解決。

### 8.5 下一次對話的接續方法

> 「繼續 Cheap.com。請先讀取 GitHub `main/index.html` 與 `DEVELOPMENT_PROGRESS.md` 最新內容；目前『其他』頁面已加入電子票券、旅行清單和統一液態玻璃的常用連結卡片。按照我的下一個要求修改，其他 UI、功能、資料及備份不變。」

**如果使用者輸入 `/html`：** 先在 ChatGPT 對話內展示可操作的互動 HTML 預覽；除非使用者明確表示可套用，否則不要修改 GitHub。使用者要求直接套用時再操作 GitHub 並回報 commit，區分「程式檢查」與「實機驗證」。



## 9. 設定與備份：表單一致性、航班 Icon 與預設收合（2026-11-20）

> **目前程式基準：** GitHub `main/index.html`，本次讀取的 blob SHA：`fb783aaa38a0da7450c6a7c5517e3ca8877f2be7`。此節是最新設定頁進度，前面歷史快照及舊版設定 UI 描述不能取代此節。此更新只修改本 MD，未修改 `index.html`。

### 9.1 已完成的設定頁調整

- **版面結構：**「設定與備份」以三個可展開區塊呈現：① 航班動態設定（RapidAPI · 去程及回程）、② 酒店設定（酒店資料及 Google Maps）、③ 類型及預設開啟方式（地圖服務及定位權限）；下方另有獨立「資料備份與還原」卡片。
- **預設狀態：** 三個 `details.tp-settings-accordion` **全部預設收合**，使用者點擊才展開。已在最新 `settingsPanel()` 核對三個 `details` 均無 `open` 屬性。最後相關程式 commit `2090c5f`。
- **航班動態設定標題 Icon：** 使用者在互動預覽選定 **B · 飛機起飛**；正式頁已替換為起飛 SVG（`e1b66bb`）。航班表單內的「去程航班」與「回程航班」則分別使用**起飛**和**降落**飛機 SVG（`b2dd56d`），風格及尺寸保持一致。
- **航班表單：** RapidAPI API Key 使用單一白色輸入框，眼睛 Icon 內嵌右側，可切換顯示／隱藏；Key 只儲存在瀏覽器本機，不包含在 JSON 備份。去程、回程各有航班編號和日期，兩欄寬度 **50:50**（`1afbac4`）；按鈕包括儲存航班設定、測試去程查詢、刪除 API Key。保留原本 RapidAPI 資料查詢邏輯。
- **酒店表單：** 酒店名稱、地址、選填 Google Maps 連結、儲存酒店設定；原有資料與提交行為保留。
- **導航偏好：** 車站、美食、景點各自的開啟方式下拉選單；「定位權限」與「儲存偏好」兩個按鈕並排。
- **輸入尺寸統一：** 為設定頁增加限定於 `.tp-settings-ios` 的 CSS，普通輸入框、下拉選單及日期外框統一 **44px**，輸入圓角 **11px**、按鈕圓角 **12px**，欄位標籤 12px、普通輸入文字 14px；統一酒店表單、導航偏好及備份按鈕間距。相關 commit `5c389e3`。iOS 原生日期控件仍須實機檢查。
- **備份卡片：** 只保留「匯出 JSON」與「匯入 JSON」兩個並排按鈕；移除「還原示範資料」按鈕（`b01d542`），並移除「行程、分類、旅行清單、電子票券（包括圖片）、偏好、酒店及常用連結均儲存在此裝置，請定期備份。」說明段落（`0380b92`）。「匯出 JSON」按鈕顏色與「儲存偏好」一致，使用 **#2878C5** 藍色、白色文字（`3fb9f46`）；「匯入 JSON」保持白底藍字。
- **液態玻璃視覺：** 延續淺藍背景、半透明卡片、深藍文字、統一圓角和內部淺藍表單區；避免額外巢狀白色卡片及 API Key／日期雙層邊框。此前曾有用戶 iPhone 截圖指出正式頁和對話預覽不一致，已進行局部修正（例如 `51bdc0c`），**不應聲稱已完全逐像素一致**。

### 9.2 重要開發注意事項

1. **不要覆蓋已確認設定：** 三個分類預設收合、起飛標題 Icon、去程起飛／回程降落 Icon、航班編號與日期等寬、API Key 眼睛按鈕內嵌、JSON 按鈕配置及 `#2878C5` 主色。
2. **CSS 技術債：** `index.html` 內有多段不同時期的設定頁 CSS 與 `!important` 覆寫。後續若再遇到高低不一、日期裁切或錯位，應先檢查最終 cascade 和 iOS 控件，而不是持續堆疊互相矛盾的規則。建議在獲得授權時整理成一組一致的 scoped 樣式。
3. **資料保護：** 單檔 PWA、瀏覽器本機儲存及 JSON 匯入／匯出策略維持不變。移除「還原示範資料」是移除**介面按鈕**，不代表刪除現有用戶資料或重寫儲存格式。
4. **驗證界限：** 本次只核對 GitHub 原始碼及更新進度文件；**未進行 iPhone Safari / Home Screen 實機視覺測試或完整端到端操作驗證**。GitHub commit 成功也不保證 GitHub Pages 已完成部署或用戶裝置快取已刷新。
5. **互動預覽：** 使用者輸入 `/html` 時先提供 ChatGPT 對話內可點選／切換的預覽，**未經明確授權不可改 GitHub**；只有使用者確認套用時才修改正式 `index.html`。

### 9.3 下一次對話的接續指令

> 繼續 Cheap.com（GitHub：`kaneki20021026/Travel-Pocket`）。請先讀取 `main/index.html` 和 `DEVELOPMENT_PROGRESS.md` 最新內容。設定與備份已統一欄位尺寸、航班編號和日期 50:50、起飛／降落 Icon、JSON 備份按鈕及三分類預設收合。按我下一項要求繼續；保留其他 UI、功能及本機資料。若我輸入 `/html`，先展示互動預覽，不要直接提交。


---

## 10. 2026-11-22 最新進度：常用連結編輯視窗與 Icon 預覽

**專案：** Cheap.com（原 Travel Pocket）｜`kaneki20021026/Travel-Pocket`｜`main`｜主要程式 `index.html`。

### 10.1 已提交至 GitHub 的修改

- **編輯連結視窗更緊湊：** 移除額外的全站標題及分隔線，縮短標籤、輸入框、備註和操作按鈕的間距。保留連結名稱、網站網址、自訂 Icon 圖片網址、備註、還原及儲存連結。
- **取消上傳圖片介面：** 移除「上傳圖片」按鈕與檔案選擇輸入；仍可貼上自訂圖片 URL，並即時預覽。舊連結已有的 `iconData` 資料保留，並未執行資料遷移或刪除。
- **Icon 預覽改為行內：** 不再獨立顯示大型「Icon 預覽」卡片；小預覽圖示直接置於圖片網址輸入框左邊，同一行顯示。
- **Icon 預覽尺寸與輸入框一致：** 預覽框為 **40 × 40px**、**11px 圓角**、**1px `#cbdfee` 淺藍邊框**、半透明白色背景 `#ffffffc9`；圖片置中，圖片顯示 28 × 28px，備用 SVG 22 × 22px。
- **移除「使用自訂圖片網址」狀態文字：** 不再向使用者呈現該文字；保留 Icon 載入及錯誤回退邏輯。
- **視覺一致性：** 延續淺藍液態玻璃、深藍 `#173e62`、欄位和按鈕 11px 圓角的設計方向。此項為**編輯連結視窗的局部一致性調整**，不代表已完成全站樣式驗收。

### 10.2 對應程式提交

- `861b67f` — Icon 即時預覽與深藍上傳按鈕（歷史版本）。
- `50ceac4` — 移除圖片上傳介面，Icon 預覽縮小並改為圖片網址旁行內顯示。
- `4b69f71` — 移除「使用自訂圖片網址」文字。
- `d1fe189` — 統一 Icon 預覽框與右側輸入框的高度、邊框、背景及圓角。

### 10.3 設計規則與未完成事項

- 根目錄 `STYLE.md` 已記錄**目標規則**：全站按鈕 11px 圓角、普通刪除操作採無背景無邊框的垃圾桶 Icon，API 拆除與確認刪除可例外。**這些全站規則尚未宣稱全面套用或驗收。**
- 不要因移除上傳按鈕而清空舊有 `iconData`；保持本機儲存與 JSON 備份相容。
- 編輯連結的 Icon 優先次序仍應維持：既有上傳圖片資料／自訂圖片 URL／網站 favicon／備用地球圖示；未來若要改優先次序，需另行確認。
- GitHub 原始碼修改已提交，但**未完成 iPhone Safari／Home Screen PWA 實機視覺驗收**，也未驗證 GitHub Pages 部署及用戶端快取。
- 使用者輸入 `/html` 時，先在對話提供可操作的互動 HTML 預覽；**未獲明確同意不要修改 GitHub**。

### 10.4 下次對話接續指令

> 繼續 Cheap.com（`kaneki20021026/Travel-Pocket`）。請讀取 GitHub `main` 的 `index.html`、`STYLE.md` 和 `DEVELOPMENT_PROGRESS.md` 最新版本。編輯連結視窗已移除圖片上傳，採 40px 行內 Icon 預覽並與圖片網址輸入框保持相同高度、11px 圓角、邊框及背景；「使用自訂圖片網址」文字已移除。保留原有本機資料、其他頁面和功能。按我的下一項要求繼續；`/html` 僅預覽，除非我明確要求更新 GitHub。


---

## 11. 2026-11-22 進度存檔：Icon 預覽及首頁／附近地圖同步

### 11.1 最新已實作內容（`main/index.html`）

- **常用連結編輯視窗 Icon 預覽框：** 由 40px 逐步調整至最終 **48px 闊度**，`flex:0 0 48px` 防止被右側網址欄壓縮；高度以 flex stretch 對齊右側輸入框實際高度，並非固定 48px 高。維持 11px 圓角、圖片置中、半透明白底，邊框改為 **`#b8cfdd`**。其餘連結資料及功能不變。
- **首頁與附近探索地圖同步：** 兩頁共用同一 `category` 分類、`loc` 定位及 `experimentalGoogleEmbedUrl()` URL 產生器，並以 `tpMapSharedState` 協調更新。原有 GPS 移動門檻 180m、30 分鐘更新間隔維持。
- **地圖預載與切頁：** 首頁 `iframe.home-map-iframe` 及附近探索 `iframe#googleMapFrame` 各自常駐其頁面 panel；切換分頁時由 `tpMapMorph()` 保留 iframe DOM／瀏覽上下文，避免因一般重新渲染而重載。分類或定位更新時，`tpSyncMapPreloads()` 令兩個 iframe 的地圖 URL 保持一致。
- **修復 iPhone 捲動延遲：** 曾在 commit `40cb04b` 嘗試以 **單一固定定位 iframe** 在兩個頁面之間移動；iOS 上下滑動時，`scroll` + `requestAnimationFrame` 定位會落後原生捲動。已在 **`648b732`** 撤回固定浮層方案，恢復地圖 iframe 直接嵌入各自卡片，讓瀏覽器原生捲動。**目前為兩個 iframe 共用地圖狀態及預載機制，不是單一 iframe**；此為解決捲動延遲的刻意取捨。
- **原有版面：** 首頁保留較矮地圖，附近探索保留較大地圖；不更動其他頁面及本機儲存格式。

### 11.2 重要 GitHub commits

| Commit | 內容 |
| --- | --- |
| `72ca1d8` | Icon 預覽框高度跟隨 iPhone 右側輸入欄 |
| `03eff2b` | 預覽框闊度 44px，邊框 `#b8cfdd` |
| `d9c0cf7` | 預覽框闊度 46px |
| `8935694` | **最終預覽框闊度 48px** |
| `40cb04b` | 歷史測試：單一固定 iframe 跨頁共用（引起捲動延遲） |
| `648b732` | **目前版本：各頁原生嵌入 iframe、共用同步／預載狀態，修正捲動延遲架構** |

### 11.3 驗證限制及後續注意

- GitHub `index.html` 已提交至 `main`；**尚未完成 iPhone Safari / Home Screen PWA 實機驗證**。尤其需測試上下滑動、兩頁切換、分類同步、GPS 更新、Google Maps iframe 互動、重新整理後顯示，以及 GitHub Pages 部署／快取。
- Google Maps 使用的是非正式的 legacy embed URL（`maps.google.com/maps?output=embed`）；第三方 iframe 的實際顯示和操作受 Google 及 Safari 限制。
- 文件第 10 節所記載的 **40px 預覽框為當時歷史狀態**，以本節的 **48px** 為準。
- `STYLE.md` 仍是**目標設計規範**，不能視為全站已完成樣式驗收；繼續修改時避免新增互相覆蓋的 CSS。
- 保護本機資料、JSON 匯入／匯出、行程、收據及既有連結 `iconData`；只按使用者明確要求修改 GitHub。

### 11.4 新對話交接指令

> 繼續 Cheap.com（GitHub：`kaneki20021026/Travel-Pocket`，`main`）。先讀取最新 `index.html`、`DEVELOPMENT_PROGRESS.md` 及 `STYLE.md`。連結編輯的 Icon 預覽框已改為 **48px 闊**、高度跟隨輸入框、11px 圓角、`#b8cfdd` 邊框。首頁與附近探索地圖目前採 **兩個常駐 iframe + 共用分類、定位、預載／更新狀態**，以避免單一 fixed iframe 在 iPhone 捲動延遲。最新程式 commit `648b732`。下一步按我的指示修改；保留其他 UI、功能、本機資料；輸入 `/html` 時先展示互動預覽，未明確授權不得改 GitHub。


---

## 12. 2026-11-23 最新進度交接：獨立常用連結卡片、主題設定待套用

> **請先閱讀新進度快照 [`PROGRESS_2026-11-23.md`](./PROGRESS_2026-11-23.md)。** 以下為摘要；先前第 8、10、11 節是歷史紀錄，不代表目前「我的常用連結」最新 UI。

- 最新已核對的程式基準：`main` commit **`5db6ab9`**；「我的常用連結」目前是**各連結獨立圓角卡片**（間距 9px，13px 圓角），保留現有 favicon、連結資料與開啟功能。
- 主題設定已加入六種顏色、主題深淺、玻璃／線框切換、透明度、卡片深淺、線框顏色及 0–5px 粗幼控制，但**除主題顏色及深淺部分效果外，主要仍只影響小型即時預覽，並未完整套用全站**。
- 最新版本 `d5688c9` **已移除模糊度滑桿**，仍保留原玻璃模糊；勿按舊討論錯誤宣稱模糊度滑桿現存。
- **後續待實作：** 玻璃透明度／卡片深淺真正作用於首頁、行程、附近、收據、其他及設定；線框模式移除玻璃高亮和模糊、改純白卡片及 Icon 底框、依設定使用黑／灰／主題／白色線框和指定粗幼，底部 330ms 磁吸導覽改為協調線框風格；持久儲存並確保全站與預覽同步。
- 本次**只提交進度文件**，沒有修改 `index.html` 或宣稱上述全站主題功能已完成。GitHub Pages / iPhone 實機效果亦未在本次驗證。

**下一次對話：**「繼續 Cheap.com，讀取 GitHub 最新 `main/index.html`、`DEVELOPMENT_PROGRESS.md` 和 `PROGRESS_2026-11-23.md`；常用連結已改獨立圓角卡片，主題設定 UI 有了但全站玻璃／線框功能尚未套用。從此版本繼續，保留其他功能及資料。」

## 13. 2026-11-23 全站主題材質更新

程式基準為 [417fc90](https://github.com/kaneki20021026/Travel-Pocket/commit/417fc90a81083268101ede74eb2ff914d54f55d9)。此節取代第 12 節及當日較早快照中「材質控制只作用於預覽」的描述。

- 線框模式沿用現有卡片及底部導覽列，使用純白背景、預設 1px 黑框，移除玻璃高光、模糊及陰影。邊框顏色及 0–5px 粗幼控制已接到實際介面，線條向內繪製。導覽列沿用 330ms 磁吸動畫。
- 玻璃模式沿用原有預設材質。透明度、卡片深淺及重新加入的模糊度滑桿已接到卡片樣式。
- 外觀設定儲存在現有 cheap-theme-v1 偏好中，可讀取舊版顏色與深淺設定。「我的常用連結」沿用獨立圓角卡片。
- 已核對 GitHub 上的 index.html 與測試版一致，並檢查腳本語法、舊設定讀取及重新載入後的偏好還原。
- 待驗證 GitHub Pages 部署、iPhone 主畫面模式各分頁及設定視窗的實際效果，尤其是黑色主題搭配白卡時的文字對比、原有無框元素及導覽列滑動效果。

---

## 14. 2026-11-23 最新開發進度：主題材質、內層卡片與首頁時間格

> **目前正式程式基準：** [`f7ce560`](https://github.com/kaneki20021026/Travel-Pocket/commit/f7ce56070baaefb0a1a9e7f5d9091be5e9d6f9d1)；`main/index.html` blob SHA：`d502c7ea56ee4724959be95759709532c709e8a7`（本節更新時已重新讀取）。前文第 12 節與 `PROGRESS_2026-11-23.md` 是較早快照，**不能再將全站材質控制記為只影響小型預覽**。實際狀態一律以最新 `main/index.html` 為準。

### 14.1 已提交的近期變更（依時間順序）

| Commit | 已修改內容 |
| --- | --- |
| `f5f2180` | 恢復玻璃風格原有反光與白色外層玻璃邊框，移除不符合預期的黑色邊框。 |
| `f9e8bd7` | 調整首頁快捷按鈕，使其維持原有玻璃漸層，而非被主題底色覆蓋。 |
| `cf6e18c`、`57047fa`、`e070a8c` | 每日行程玻璃表面及內層卡片依主題設定調整；內層底色變淺，增加外層與內層區分。 |
| `ef4d881` | 使用者在互動預覽選定 **方案 B：柔和藍灰內層邊框**；新增 `--cheap-inner-edge`、`--cheap-inner-edge-shadow`，為行程、收據及其他巢狀元素提供細邊框。 |
| `cd826c8` | 擴大方案 B 至「其他」、收據、附近、設定與行程管理等內層區塊及部分 Icon 容器。 |
| `75656e4` | 初次嘗試為日圓／港元匯率欄位及已儲存連結 Icon 加邊框；使用者回報看不到分別。 |
| `dac3f5a` | 改用「其他」頁實際的 `.tp-other-link-favicon` 選取器，並加強匯率輸入區塊外框；此前使用的 `.saved-link-icon` 並非該頁實際的連結 Icon。 |
| `ac7a1f2` | 按使用者回報灰框太粗，將上述新增邊框由 **2px 降至 1px**，不透明度由 **52% 降至 38%**。 |
| `f7ce560` | 首頁「今日行程」左側時間方格 `.home-timeline .trip-timeline-time` 改用**固定淺白色玻璃漸層**，避免背景跟隨主題色變化；保留尺寸、圓角及時間軸。 |

### 14.2 目前已確認的視覺方向

- **最小修改原則：** 保留現有卡片結構、位置、大小、圓角、液態玻璃反光與模糊效果，不重新設計組件。
- **玻璃／線框分離：** 新增的方案 B 邊框及首頁時間格背景使用玻璃模式限定選取器（例如 `html[data-glass-tuned]`、`html[data-material="glass"]`）；線框模式沿用原本的獨立材質設定。黑色玻璃主題僅是線框位置的參考，不代表只能使用黑色主題。
- **外層與內層區分：** 外層玻璃卡片維持白色高光邊框；內層區塊採較淺的背景與柔和藍灰線條，避免使用與主題背景過於接近的填色。
- **匯率輸入框：** 對應 `#fxv6-jpybox`、`#fxv6-hkdbox` 的**外層方格**，不要為內部 `input` 再加一圈邊框；保持日圓／港元切換及清除功能。
- **常用連結 Icon：** 「其他」頁實際使用 `.tp-other-root .tp-other-link-favicon`；舊的 `.saved-link-card .saved-link-icon` 僅作相容覆蓋，不應錯誤當作唯一實際選取器。保留網站 favicon 顯示及原有連結資料。
- **首頁今日行程時間：** `.home-timeline .trip-timeline-time` 的背景固定為淺白色玻璃漸層；不要與每日行程頁的 `.trip-timeline:not(.home-timeline)` 規則混淆。時間文字及時間軸點線不在此次背景修改範圍內。
- **邊框粗幼偏好：** 使用者已明確指出新加的 2px 灰邊框太粗，最新採 1px／38% 的較柔和邊框；後續勿無故恢復粗灰框。

### 14.3 驗證狀態與未完成事項

- 本節已重新讀取 GitHub `main/index.html` 和本進度文件，確認最新程式包含首頁時間格中性背景及匯率／常用連結 Icon 邊框規則。過去提交有進行 JavaScript 語法檢查。
- **未完成 iPhone Safari／Home Screen 實機驗證**：需確認主題切換後各分頁背景與內層邊界清晰度、深色主題文字對比、玻璃與線框切換、首頁時間格固定底色、匯率欄位及連結 Icon 的實際外框。
- **GitHub Pages 部署與快取未在本次驗證**。若使用者表示「沒有分別」，先核對部署版本、PWA/Safari 快取、CSS 最終 cascade 及實際 DOM class，避免只加猜測性 CSS。
- `index.html` 存在多段歷史 CSS 和 `!important`；若將來再微調，應檢查規則優先次序及是否被其他樣式覆寫。
- 原有 iPhone Home Screen 頂部狀態列殘留等舊問題，仍不可因本次主題修改而宣稱已解決。
- **本次只更新 `DEVELOPMENT_PROGRESS.md`，不改 `index.html`、用戶本機資料或現有功能。**

### 14.4 下一次對話交接指令

> 繼續 Cheap.com（`kaneki20021026/Travel-Pocket`，`main`）。請先讀最新 `index.html`、`DEVELOPMENT_PROGRESS.md` 及必要時 `STYLE.md`。最新主程式提交 `f7ce560`：玻璃外層反光保留、內層採方案 B 柔和藍灰細框；匯率 JPY／HKD 方格及「其他」頁常用連結 Icon 使用較幼的 1px 邊框；首頁今日行程時間方格採固定淺白色玻璃背景。保留其他 UI、行程、收據、票券、Checklist、連結及 JSON 備份資料。輸入 `/html` 時只提供對話內互動預覽，未獲明確授權不要修改 GitHub。每次開發均重新核對最新 commit，不要沿用本節的歷史 SHA。

---

## 15. 2026-11-24 最新交接：主題微調、時間軸及日圓匯率計算機

> 最新程式 commit：[595c201](https://github.com/kaneki20021026/Travel-Pocket/commit/595c201ab8d7093e91be959b8da9d54f75f74000)；本次讀取 main/index.html blob SHA：`0e871ef29f6670fc7bd1a168ffc4b1d439b3a08f`。第 14 節及較早快照保留作歷史紀錄。

### 15.1 近期提交及最終設定

| Commit | 內容 |
| --- | --- |
| `2da9914`、`5ddc900`、`7af42fd`、`efeb87e`、`62ee185`、`e5695ba`、`6307291` | 多輪修正玻璃主題滑桿外圍橢圓框；將 range 排除於一般設定輸入框邊框／陰影規則，最後作最小 CSS 清理。 |
| `3ca99b0`、`fadd5c9`、`18fc174`、`d801705` | 淺藍文字多輪調色，最終線框為 #1D6BA5，玻璃為 #2674AE；不要恢復全站自動白字試驗。 |
| `497635c` | 卡片深淺滑桿 100% 對應原 80% 上限（cardDepth/125）。 |
| `83c7f51` | 線框主題深淺滑桿 0–100% 對應原 20–100%，玻璃不變。 |
| `cc7dc7d` | 淺藍玻璃 100% 背景端點 #E4F1FF，避免過白。 |
| `d2a5b12` | 黑色線框白底卡片的灰色文字及圖示改為純黑。 |
| `08832a6`、`bb82fd1` | 黑色線框邊框選項黑底白字、天氣雲內白色、時間軸白色中心及黑線，時間格線框向內避免裁剪；修正偽元素選取器。 |
| `0cdc741` | 黑色線框 Checklist checkbox 內部白色，勾號黑色。 |
| `c524300` | 其他線框主題時間軸卡片黑框、圓點跟隨主題色、連接線黑色。 |
| `dea973a` | 所有線框主題時間軸連接線 2px 改 1px。 |
| `9a504a2`、`3d78556` | 玻璃匯率功能鍵先試主題色，最終使用方案 A「冰透白」。 |
| `d8e4f81`、`defe365` | 線框匯率 JPY/HKD 外框黑色，全部鍵盤補黑框；輸入外框粗幼跟隨 --material-width，預設 1px。 |
| `595c201` | 每次點擊底部收據分頁（包括已在該頁再次點擊）重設匯率計算機。 |

### 15.2 匯率計算機最終行為與實作

- 玻璃模式：AC、刪除等 utility 鍵使用 97.5% 白色＋2.5% 主題 action 色；運算及切換鍵使用 95.5% 白色＋4.5% 主題 action 色。CSS color-mix，限定 html[data-material="glass"] #screen #fxv6。保留數字、等號原有樣式及文字顏色。
- 線框模式：.fxv6-field（含 active）黑色外框，border-width:var(--material-width,1px)，移除原有額外陰影；所有 .fxv6-key 補黑色 1px border。不要改內部 input 或玻璃模式。
- 點擊底部收據按鈕時，在 document click handler 的 dataset.page 分支、render() 前重設 tpFx：source='JPY'、raw='10000'、firstEntry=true、selectionMade=false，呼叫 tpFxReset() 清除運算狀態。tpFxInit()/tpFxRender() 重繪，港元按目前匯率換算；匯率快取、收據及其他資料不變。這是點擊分頁時重設，不是每次 render 或匯率更新都重設。
- 相關程式：receiptPage()、tpFx、tpFxInit()、tpFxRender()、tpFxReset()、tpFxRate()；鍵盤 .fxv6-key，輸入外殼 .fxv6-field。

### 15.3 後續注意及驗證

- 本次重新讀取 main 的程式與近期提交，只更新本 Markdown 文件，不修改 index.html。
- 近期修正已核對 GitHub 提交及限定修改範圍；未完成 iPhone Safari／Home Screen 實機驗收、完整功能回歸測試或 Pages 部署快取核對。
- 優先檢查線框時間軸圓點、1px 連接線、匯率輸入框粗幼設定及全部功能鍵邊框；玻璃冰透白在各主題的效果；收據分頁重點擊後 JPY 10,000、HKD 自動換算及運算清除。
- 保留地圖 iframe 預載、330ms 磁吸導覽、既有本機資料及 JSON 備份。CSS 需先檢查 cascade、@layer 和實際 DOM；不要重寫無關組件。

### 15.4 下次對話接續

> 繼續 Cheap.com，先讀 GitHub main 最新 index.html、DEVELOPMENT_PROGRESS.md（第 15 節）及必要時 STYLE.md。保留現有玻璃／線框主題、冰透白匯率鍵盤、黑色細框、時間軸及收據分頁重設邏輯。按新要求最小修改；/html 只作對話內可操作的互動預覽，未明確授權不更新 GitHub。


---

## 16. 2026-11-24 最新交接：香蕉貓 Home Screen Icon 與管理視窗安全區

> 最新功能程式基準：[b371f39](https://github.com/kaneki20021026/Travel-Pocket/commit/b371f39d1b878250e8a08eedfef3b52083a286fe)；main/index.html blob SHA：`319338766cfc035fd02223877b849d5becab58f9`。第 15 節的主題、時間軸、匯率計算機設定繼續保留。

### 16.1 本輪提交

| Commit | 內容 |
| --- | --- |
| [b463b0b](https://github.com/kaneki20021026/Travel-Pocket/commit/b463b0b2efd03586414d157ad6957d8792afd003) | 使用者提供的爆哭香蕉貓站在藍白客機上方圖片，作為 iPhone Home Screen Icon；新增根目錄 apple-touch-icon.png（180 × 180px）及 HTML apple-touch-icon 標籤。 |
| [c86adf7](https://github.com/kaneki20021026/Travel-Pocket/commit/c86adf703d674b8c412cec47eb6ebc469b76ced7) | Home Screen 模式下三個管理視窗不再延伸至底部安全區，增加底部預留空間。 |
| [b371f39](https://github.com/kaneki20021026/Travel-Pocket/commit/b371f39d1b878250e8a08eedfef3b52083a286fe) | 保留下方留白，增加上方留白，管理視窗開啟時同步 iOS 狀態列與遮罩顏色，關閉後恢復主題色。使用者回覆「可以了」，確認此次 iPhone 顯示修正符合要求。 |

### 16.2 最終設計與實作

- Home Screen Icon 使用使用者選定的原圖構圖、白底、黃色香蕉貓、兩道藍色眼淚及藍白客機，不改成 SVG 插畫。檔案 `apple-touch-icon.png`（blob SHA `e8b84b208210e8a44e0e57ac98f29be5e1185c7c`）；HTML head 使用 `<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">`。App 內部 48px 飛行軌跡品牌 Icon 及 Cheap.com 名稱不變。
- 管理視窗範圍：設定與備份（.tp-settings-modal）、其他 · 連結管理（.tp-links-manage-modal）、行程管理（.tp26m-modal:not(.tp26m-edit-modal)）。只修改 html.tp-home-screen 下的共用外層 .modal-back；不改普通 Safari 模式或一般編輯彈窗。
- 最終 top padding 為 safe-area-inset-top + 24px（max-height:650px 時 +18px）；bottom:0，底部維持 c86adf7 的 max(safe-area-inset-top, safe-area-inset-bottom, --tp-pwa-system-reserve) +10px（小高度 +6px）。勿再次恢復原有負 bottom inset 或縮減底部留白。
- syncViewport() 在 Home Screen 直向模式下計算 --tp-pwa-system-reserve，忽略較大的鍵盤造成的視窗縮減。保留各管理視窗的固定標題、內部獨立滾動及既有寬度。
- tpPwaSyncManagementStatus() 在 openModal()/closeModal()/tpThemeApply() 同步原生 theme-color 與 --tp-pwa-modal-status-color；body.tp-pwa-management-open 僅用於上述管理視窗。遮罩色由頁面色 22% 和 action 色 78% 混合。同步 html 背景及 #tpPwaStatusGuard，關閉或轉到普通編輯視窗時恢復原色。不要移除復原機制，以免重新出現狀態列深色殘留。
- 保留原有本機資料、JSON 備份、地圖 iframe 預載、330ms 磁吸導覽、主題設定和匯率計算機。後續只按指定範圍修改。

### 16.3 驗證狀態

- 使用者提供 Home Screen 實機截圖，指出初版底部太貼邊、第二版上下不對稱及頂部露出淺藍色區域。最終 b371f39 提交後使用者回覆「可以了」，本輪管理視窗留白及狀態列問題已獲使用者確認可接受；較早第 4.3 節的未解決描述屬歷史狀態，並非本輪最終結果。
- 最新 JavaScript 語法檢查已通過，已重新讀取 GitHub main/index.html 及圖示檔核對。未做全站自動回歸測試、所有主題/裝置尺寸測試或獨立 Pages 部署狀態核對；不要將局部實機確認擴大為全面驗收。Home Screen Icon 實際安裝顯示未獲獨立確認。
- 本次只更新 DEVELOPMENT_PROGRESS.md，不再修改 index.html 或圖示檔。

### 16.4 下次對話接續

> 繼續 Cheap.com，先讀 GitHub main 最新 index.html、DEVELOPMENT_PROGRESS.md（第 16 節及第 15 節）及必要時 STYLE.md。已選定爆哭香蕉貓站在飛機上的 Home Screen Icon；管理視窗頂部 +24px、底部留白保留、狀態列隨遮罩並於關閉後復原，使用者實機確認可以。保留既有主題、匯率、其他 UI、功能及本機資料。按新要求最小修改；/html 只作對話內互動預覽，未明確授權不更新 GitHub。


---

## 17. 2026-11-24 最新交接：航班動態排程、時鐘 Toast 與設定頁幼邊框

> 最新功能程式基準：[40c012d](https://github.com/kaneki20021026/Travel-Pocket/commit/40c012da9535456071645e810134a3f5f8338f29)；main/index.html blob SHA：`99f0d2cc280b45447d529d7046a2a835fd0ff429`。第 16 節保留香蕉貓 Icon 與已確認的 Home Screen 安全區修正，第 15 節保留主題及匯率設定。

### 17.1 本輪提交

| Commit | 內容 |
| --- | --- |
| [2142fff](https://github.com/kaneki20021026/Travel-Pocket/commit/2142fff29e447c7f1665a6b8680443d4ef89680c) | 實作免費方案導向的航班動態更新排程、去程／回程獨立快取、各自下次更新時間、立即更新按鈕；當日時間使用「今日 HH:mm」。修正航班日期 hidden input 取值；保留未改動航班的快取。移除 Powered by AeroDataBox 英文標語，航班編號旁保留低調的 AeroDataBox 來源連結。 |
| [37f8b52](https://github.com/kaneki20021026/Travel-Pocket/commit/37f8b52d6cc4874c505362eabfce6dccf3a24c30) | 早期方案將上次更新時間移至展開卡片底部，後被時鐘 Toast 取代。 |
| [64ee785](https://github.com/kaneki20021026/Travel-Pocket/commit/64ee7857a01984a0ec73f762763c9f5cabd12a5b) | 預訂參考編號上方的 CSS 留白由 margin 8px + padding 11px 減為 margin 3px + padding 4px；當時將更新文字淡化，後改用 Toast。保留縮減後的留白。 |
| [d802b38](https://github.com/kaneki20021026/Travel-Pocket/commit/d802b3839b08ec490a14c24eba7768ad98e4f2ac) | 使用者選擇 D6，沿用原有深藍色 Toast 並加入白色時鐘 Icon；移除卡片常駐更新時間。 |
| [40c012d](https://github.com/kaneki20021026/Travel-Pocket/commit/40c012da9535456071645e810134a3f5f8338f29) | 設定與備份頁面玻璃風格的按鈕統一補回 1px 主題表單幼邊框；限定設定 modal，不改其他頁面與線框風格。 |

### 17.2 航班排程與 API 額度

使用者使用 RapidAPI AeroDataBox 免費方案，要求去程與回程採相同的獨立排程，盡量減少 API 請求。

| 航班階段 | 自動查詢策略 |
| --- | --- |
| 起飛前超過 24 小時 | 不查詢 |
| 起飛前 24 小時 | 查詢一次並快取 |
| 起飛前 24–10 小時 | 保留快取，不定時查詢 |
| 起飛前 10–2 小時 | 每 60 分鐘 |
| 起飛前 2–1 小時 | 每 30 分鐘 |
| 起飛前最後 1 小時 | 每 10 分鐘 |
| 到達預定起飛時間但尚無起飛確認 | 依修訂起飛時間調整；如無確認，繼續每 10 分鐘，最多至已知起飛時間後 6 小時 |
| 已起飛、飛行中、已抵達、取消、轉降等終止狀態 | 停止自動查詢 |

- `tpFlightPlan()` 計算下一次查詢，`tpFlightDeparture()` 優先讀 API revisedTime/scheduledTime 的有效 UTC 或帶時區時間；原本航班 CX584（HKG–CTS，2027/01/09，10:25）和 CX587（CTS–HKG，2027/01/16，19:05）可使用原始時刻與出發地時區作為 fallback。其他新航班無可信起飛時間時，以手機本地航班日前一天午夜為首次查詢，之後依現有 fallback 排程重試，直至取得航班時間（最晚航班日後 48 小時停止）。這個例外與正常已知起飛時間的排程不同。
- `tpFlightAutoTick()` 每 30 秒檢查兩程是否到期，並在 pageshow/visibilitychange 回到前景時檢查；30 秒是本地排程檢查頻率，不是 API 查詢頻率。document.hidden 時不發起自動請求。純前端 PWA，關閉或背景暫停期間無保證定時執行；重新開啟後補查，不逐次補回錯過的查詢。
- `tpFlightMaybeRefresh(force,dir)` 保留既有每方向 pending 防重入、手動查詢最少 30 秒間隔、失敗自動重試 15 分鐘冷卻、前後約 365 日日期限制。快取鍵 `tp-flight-cache-v1`，以航班編號及日期組合比對，去／回程分開保存 fetchedAt 與 flight，讀取時剔除超過 7 天的資料；API Key `tp-aerodatabox-key` 只存本機，不納入 JSON 備份。新設定只清除不匹配航班的快取；防止舊請求覆蓋已變更設定或 API Key。
- 正常理想排程每程約 18 次查詢，來回約 36 次；延誤、失敗、手動更新、裝置數量、未取得時間時的 fallback 都可能令用量不同。先前估計來回 72 Units 是按每次 2 Units 的假設，不是實際帳戶扣減紀錄。程式未實作 RapidAPI 月額度計數或硬性預算上限，需以服務商最新方案及帳戶用量為準。

### 17.3 最終航班 UI 與 Toast

- 航班設定：去／回程各自日期下方有「下次更新」欄（data-flight-next），顯示日期時間、待更新、更新中、尚未設定 API Key 或已停止自動更新。使用 `tpFlightSyncSettings()` 更新文字而不重開設定 modal；可在下拉選單選擇去程／回程，按「立即更新」只查詢該方向。先儲存變更過的航班設定及 API Key 再更新。
- `tpFlightFormatUpdate(ts)` 按手機本地時區顯示「今日 HH:mm」；非當日使用 M/D HH:mm，跨年加年份，無有效快取則顯示「尚未更新」。
- 首頁不再有常駐的上次更新文字，不要把舊 .tp-flight-last-update 加回。只有展開航班卡片後，在航班狀態右側的 .tp-flight-status-tools 顯示 13px 線框時鐘（.tp-flight-clock-btn，24 × 26px 按鈕，72% 不透明度）；點擊 data-action="tpFlightLastUpdate" 呼叫 `tpFlightShowLastUpdate()`，讀取目前方向匹配的快取時間，不發起 API 請求。
- 沿用全站 `toast(t,flightClock=false)`：原有背景 #214E75、白色 12px 字、padding 11px 17px、圓角 12px、畫面底部向上 90px、3.5 秒自動消失。只有航班更新 Toast 傳入 true，透過 .tp-flight-toast-content 加入 14px 白色 SVG 時鐘，間距 6px；其他 Toast 保持純文字與舊樣式。切換去／回程或收合航班時清除該航班 Toast，不移除其他訊息。
- 使用者曾比較半透明淺灰色 Toast，最終明確選擇上一版深藍背景加時鐘 Icon，不要重新套用淺灰色。預訂參考編號上方縮減後的 7px CSS 留白保留。
- 資料來源：原右下角英文 Powered by AeroDataBox 已移除；有 API 航班資料時，航班編號旁仍顯示小型 AeroDataBox 連結，保留來源標示。實際免費方案授權須以服務商條款核對。

### 17.4 設定與備份頁面的幼邊框

- 最新 CSS 位於主 style 結尾，限定 `html[data-material="glass"] #overlay .modal.tp-settings-modal`。按鈕使用 `border:1px solid var(--cheap-field-border)!important`；預設淺藍主題取現有表單邊框 rgba(184,207,221,1)，其他主題跟隨 theme-edge-rgb。
- 覆蓋航班、酒店、定位及偏好、JSON 匯出匯入、風格切換、重設、日曆按鈕及右上角關閉按鈕；關閉／主題展開／重設圓角 10px，重設按鈕左右 padding 8px。
- 排除 .tp-theme-choice（原有圓形色樣選取環）、.tp-flight-date-trigger（外層日期框已有邊框）、.tp-settings-api-eye（僅補左分隔線）。避免雙重外框。不要修改滑桿 range 的原有無外框設計。線框模式的材質粗幼及顏色設定不變；不要將此規則擴展至其他 modal 或全站 button。

### 17.5 驗證與下一次接續

- 2142fff 的 JavaScript 語法及 10 項純邏輯測試通過；d802b38 的語法、去／回程及空快取 Toast 測試通過；本次已重新讀取最新 main/index.html 並檢查 JavaScript 語法。未使用真實 RapidAPI Key，不宣稱已驗證實際航空資料、月額度、iPhone 顯示或 Pages 部署。最新設定幼邊框尚待使用者手機驗收，與第 16 節已確認的管理頁留白區別記錄。
- 本次只更新 DEVELOPMENT_PROGRESS.md，保留 index.html、apple-touch-icon.png、用戶本機資料及其他功能。

> 繼續 Cheap.com，先讀 GitHub main 最新 index.html、DEVELOPMENT_PROGRESS.md（第 17、16、15 節）及必要時 STYLE.md。保留航班節省額度排程、下次更新及立即更新、展開後狀態旁時鐘與原版深藍 Toast、設定與備份的玻璃幼邊框。保留香蕉貓 Home Screen Icon、安全區、既有主題及匯率設定。每次最小範圍修改；/html 僅提供對話內可操作的預覽，未明確授權不要更新 GitHub。


---

## 18. 2026-11-28 最新交接：特別資訊單行排版、對應資訊連結與主題 Toast

> 最新功能程式基準：[3941e55](https://github.com/kaneki20021026/Travel-Pocket/commit/3941e5532559306b35495a5c4d87e2664741a6fe)；main/index.html blob SHA：`6d92e8532b7b51c217a7a84fdfeb5f49eed8d193`。第 17 節的航班更新排程、時鐘 Toast、設定頁幼邊框繼續保留。

### 18.1 特別資訊 UI

| Commit | 內容 |
| --- | --- |
| [f6769c6](https://github.com/kaneki20021026/Travel-Pocket/commit/f6769c6dcf541dda0abd96f0d0cb22237b2a6ce9) | 特別資訊的地震、暴雨、暴雪 SVG Icon 改用主題色，避免固定深灰色。 |
| [82c07b9](https://github.com/kaneki20021026/Travel-Pocket/commit/82c07b99df5a7259c7fef8213cb4a8c5d9b53ac3) | 增加特別資訊 Icon 的明確主題色 CSS，處理 WebKit/currentColor 繼承造成的顯示差異；只作用於特別資訊卡片。 |
| [19badb0](https://github.com/kaneki20021026/Travel-Pocket/commit/19badb0a9b065c1b203e003597abad33eb6cfabe) | 測試模式移除「【示範資料】」前綴，保留地震、暴雨、暴雪三種 demo。 |
| [a44c5c1](https://github.com/kaneki20021026/Travel-Pocket/commit/a44c5c1c2ea2188e17dbfc1375aec49c6ea4689c) | 修正警報 Icon 與向右箭嘴的排列，Icon 放在箭嘴左側，避免覆蓋箭嘴。 |
| [a0987f7](https://github.com/kaneki20021026/Travel-Pocket/commit/a0987f7e9ec1e6eaadef82faaa7edb6573fab12a) | 微調特別資訊單行間距：資訊文字與警報 Icon 增加少量距離，整體資訊組向左調整，Icon 與右箭嘴增加間距。 |
| [1a05100](https://github.com/kaneki20021026/Travel-Pocket/commit/1a05100698c84f66f12a31b63e5636ca75b36bfe) | 採用單行方案 A：警報 Icon 與資訊文字成組、右箭嘴獨立保留；特別資訊連結依取得資訊類型導向相應官方／地區資訊頁。 |

### 18.2 特別資訊資料與連結

- 特別資訊目前支援地震、暴雨、大雪／暴風雪等類型；demo 可用 `testSpecialInfo=demo-earthquake`、`demo-rain`、`demo-snow` 測試。
- 使用者要求按下特別資訊後應對應實際取得資訊的頁面，例如熊本地震應導向相應熊本／地震資訊，而非固定開啟同一個總列表。實際資料取得時應優先保留來源 API／官方資料所提供的事件或地區 URL；demo 則使用對應的測試 URL。
- demo 仍是測試資料，不代表當下真實警報；正式顯示不得把 demo 當成即時警報來源。

### 18.3 Toast 主題顏色

| 主題 | Toast 背景 |
| --- | --- |
| 淺藍 | `#214E75`（保留原版） |
| 粉紅 | `#93466D` |
| 奶油黃 | `#80601E` |
| 青蘋果 | `#366C3C` |
| 黑色 | `#292D35` |
| 白色 | `#59636E` |

- 只有淺藍主題保留原有深藍 Toast；其他主題依主題色調整背景，保留原有 Toast 大小、位置、圓角、顯示時間及 Icon 行為。
- 修改範圍只針對 Toast 顏色，不改特別資訊、航班、設定頁等其他 UI。

### 18.4 驗證與下一次接續

- 已重新讀取 GitHub main/index.html，確認上述特別資訊及 Toast 相關程式存在於目前主線；本次只更新開發進度文件。
- 已知限制：未使用真實 API／所有地區警報做全面回歸測試，未宣稱 GitHub Pages 已完成所有裝置的實機驗收。特別資訊 demo URL 僅供 UI／連結測試。

> 繼續 Cheap.com，先讀 GitHub main 最新 index.html、DEVELOPMENT_PROGRESS.md（第 18、17、16、15 節）及必要時 STYLE.md。保留特別資訊單行方案 A、Icon 在資訊文字前且位於右箭嘴左側、對應資訊連結、主題 Toast 顏色，以及既有航班排程、時鐘 Toast、設定頁幼邊框、香蕉貓 Home Screen Icon、安全區、主題及匯率功能。每次按要求最小範圍修改；/html 僅提供對話內互動預覽，未明確授權不要更新 GitHub。

---

## 19. 2026-11-29 酒店設定玻璃模式長方形陰影修正

- 使用者提供 iPhone 截圖：設定與備份展開酒店設定時，酒店名稱、地址及 Google Maps 連結的外層各有長方形陰影。
- 原因：Style B 共用玻璃幼邊框規則誤把無圓角的 `.tp-settings-ios .tp-settings-field` 排版容器納入 `--cheap-inner-edge-shadow`；輸入框本身另有既有樣式。
- [1e554a6](https://github.com/kaneki20021026/Travel-Pocket/commit/1e554a6e2a452d3ed096be1e65d85d8b2dd656f0)：只從上述共用選擇器清單移除 `.tp-settings-ios .tp-settings-field`，不修改輸入框、按鈕、表單間距、圓角、其他玻璃卡片、線框模式、HTML 或 JavaScript。
- 最新 index.html blob SHA：`6efaeb144754a0ce0581721e93954fe5a3ab2ad6`。已重新讀取 main 核對 SHA，確認只移除一項 CSS 選擇器、三個容器均屬酒店表單、兩個 script 區塊完全不變。未進行 iPhone Safari/PWA 實機測試或確認 Pages 部署；待使用者重新載入後驗收。

---

## 20. 2026-11-29 全站線框風格邊框覆蓋

- 使用者指出設定與備份展開表單、電子票券與預約資料及其他彈出／展開頁面仍有淺色邊框；已確認正式修改。
- [5043fd1](https://github.com/kaneki20021026/Travel-Pocket/commit/5043fd100ae086f31458e949408be666ccc7a560)：擴充 `cheap-material` CSS layer，使用現有 `--material-line`、`--material-width` 與內嵌 outline，避免因滑桿調整改變原有卡片及表單尺寸；預設黑色，保留灰／主題／白選項及 0–5px 滑桿。
- 涵蓋設定與備份（酒店、航班、日期彈出日曆、導航、備份）、電子票券的新增／編輯表單與詳情、清單、常用連結、行程管理、收據、附近分類及匯率計算機。補齊相關卡片、表單控制、已選取／主要操作按鈕與圖示框；原本無框的箭嘴、滑桿及隱藏欄位不加框。日期外殼和匯率外殼不重複畫內部輸入框。
- 展開及彈出內容原有單側分隔線跟隨框線顏色，維持最多 1px；同時間合併行程只保留外框與行間分隔。保留既有主題選取狀態、語意圖示及線框模式時間軸點／連線設計。
- 玻璃模式規則及第 19 節酒店外層陰影修正保留；HTML、JavaScript、儲存資料與 API 行為不變。最新 index.html blob：`0274902b1684a1fd0b1edf01785381a033b43ce1`。
- 已以程式確認修改只涉及 CSS、括號平衡、HTML 與兩個 script 區塊完全不變，並重新讀取 main 確認 SHA。尚未完成整站瀏覽器、iPhone Safari/PWA 實機測試及 GitHub Pages 部署驗證，不宣稱所有畫面均已驗收。

---

## 21. 2026-11-29 新增／編輯連結 Icon 欄位修正

- [43b05ef](https://github.com/kaneki20021026/Travel-Pocket/commit/43b05ef26bce971a0a11efeb0050b46da1a64770)：將 `.tp-link-clear-icon` 從共用線框選擇器移除，恢復原有無框文字按鈕；保留鍵盤焦點提示。
- 原因：`#linkIconStatus.sr-only` 缺少實際隱藏樣式，狀態文字佔用 flex 空間，令「貼上圖片網址」欄位縮短。新增限定連結編輯 modal 的視覺隱藏樣式，保留 aria-live 供輔助技術使用；無圖片時狀態改為空字串。Icon 預覽與網址輸入框組合填滿同一列，右端與其他輸入欄位對齊，保留左側 48px 預覽及原有功能。
- 最新 index.html blob：`54f84c3ed3514e92f1049f66e477fdc472ebd295`。三處精確替換，JS 僅改無圖片時的狀態文字；清除、預覽、儲存等流程未變。已重新讀取 main 核對 SHA；未進行 iPhone 實機或 Pages 部署驗證。

---

## 22. 2026-11-30 電子票券圖片選擇框：方案 A

- 使用者在 /html 預覽比較三款方案後，明確選擇 A 並要求更新 GitHub。
- [f75b5b4](https://github.com/kaneki20021026/Travel-Pocket/commit/f75b5b41f1a03965b448267b10db1c5b388b7382)：原生 file input 隱藏，改為整列可點擊的 64px 最小高度、11px 圓角選擇框，左側 38px 圖片 Icon／縮圖、中間文字、右側箭嘴。玻璃使用主題表單幼邊框，線框沿用 cheap-material 的顏色及粗幼設定。
- 選取後顯示縮圖及檔名，點擊可更換；無框紅色移除圖片文字只改表單草稿，既有圖片須儲存後才移除。保留原生手機圖片選擇器、原有 20MB 上限、1200px JPEG 壓縮及原有圖片儲存格式，未加入示範圖片功能。處理中防止儲存；請求編號防止取消或移除後較舊圖片讀取結果覆蓋草稿。
- 最新 index.html blob：`a1c05cc75a2e3ff623fa614ed7438d236566e26f`。兩個 JavaScript 區塊語法檢查通過；已重新讀取 main，七項純邏輯檢查通過（初始、既有縮圖、移除、重設、檔名轉義、處理中、取消令舊請求失效）。未進行 iPhone 真實圖片選擇或 Pages 部署驗證。

---

## 23. 2026-12-01 離線地圖替換及 APP 基礎離線快取

- 使用者要求沒有網絡時 Google Maps 改為顯示網站 Icon 照片；沿用原有 `apple-touch-icon.png`（香蕉貓飛機圖片），不改圖片檔。
- [887fb71](https://github.com/kaneki20021026/Travel-Pocket/commit/887fb71bf27f8a5282d73c90e3a99899d60b242f)：新增 `sw.js`，僅快取同作用域的 `index.html` 與網站 Icon。導航採網絡優先、失敗回退本機；不攔截外部地圖或 API，不遷移／清除 localStorage、IndexedDB。
- [ab9cd1f](https://github.com/kaneki20021026/Travel-Pocket/commit/ab9cd1ff8f94362c7d3f30ce90fd4925471e5276)：首頁及附近探索共用離線圖片元件，保持地圖區高度，附「離線模式 · 地圖暫不可用」。根據 navigator.onLine、online/offline 事件與回到前景時檢查，只切換地圖區及附近 Google Maps 外部連結狀態，不重新 render 整個 APP。連線恢復後重建地圖 iframe 並恢復原本預載邏輯；未定位仍沿用原提示。
- 首次須有網絡，Service Worker 安裝並快取成功後才可離線啟動；未新增 manifest 或天氣／特別資訊快取、未改航班更新排程。navigator.onLine 不能保證實際網際網絡可達，無法可靠偵測跨來源 iframe 載入失敗；瀏覽器亦可能清除快取。
- index.html blob：`fd311a4c289af7abca2b6fbc9db0aac3a03c8f3b`，sw.js blob：`36a52da79bab4736876cf3a2102ac8b0c98643a3`。已重新讀取 main，JavaScript 語法及五項地圖 HTML、四項連線切換模擬測試通過。未進行真實 Service Worker 安裝、GitHub Pages 部署、iPhone 飛行模式冷啟動等實機測試。

---

## 24. 2026-12-01 還原離線功能之前的版本

- 使用者要求還原上一版本；`index.html` 完整回復至 `a577d9e8c05b957a34adaf650c0dbcfa03dadd7c`（第 22 節方案 A），原始 blob `a1c05cc75a2e3ff623fa614ed7438d236566e26f`，撤回第 23 節的離線地圖、網絡狀態切換及 Service Worker 註冊。
- 保留 `sw.js` URL 作為一次性退役程式，無 fetch 攔截及新快取功能；已安裝舊 worker 的裝置上線取得更新後，僅刪除此作用域的 `cheapcom-shell:` 快取並自動取消註冊。不觸及 localStorage、IndexedDB、cookie 或旅行資料。不能保證所有裝置立即取得更新；需重新連線及重新開啟。
- index 還原 commit：`b98014da48cd55cafda8dc5f1768ccb59b91ca4b`；worker 退役 commit：`b50d6af72a372752600fd879e50dc0db9aede084`。JavaScript 語法及模擬退役流程檢查通過，未驗證 Pages 部署或 iPhone 實機。

---

## 25. 2026-12-02 最新交接：正式版本確認及離線地圖技術討論

### 25.1 目前正式版本（以此節為準）

- 使用者再次指定 [f75b5b4](https://github.com/kaneki20021026/Travel-Pocket/commit/f75b5b41f1a03965b448267b10db1c5b388b7382)（2026-11-30 電子票券圖片選擇框方案 A）。已直接比對該 commit 與 main 的 index.html 全文及 blob SHA，完全一致：`a1c05cc75a2e3ff623fa614ed7438d236566e26f`。
- 第 23 節僅為歷史修改紀錄，已由第 24 節撤回；目前沒有離線網站 Icon 替換、離線地圖切換或 APP Service Worker 註冊。首頁及附近探索維持原有 Google Maps iframe、常駐 DOM 預載及 30 分鐘／約 180 米按需刷新設計。
- `sw.js`（blob `6b888b750b51a850fae0f5de978f91461b208786`）仍是退役程式，沒有 fetch 攔截或新快取功能；舊裝置取得更新後僅移除此 APP 作用域的舊 shell 快取並取消註冊。不要將它視為有效的離線 PWA 實作。不得為清除舊快取而清除整個網站資料。
- 保留第 22 節方案 A（64px 最小高度、11px 圓角、38px Icon／縮圖、檔名、更換／移除、原圖片處理及儲存流程）、第 21 節無框清除自訂 Icon 及圖片網址列修正、第 20 節共用線框、第 19 節酒店玻璃陰影修正，以及此前主題、航班排程、Toast、特別資訊、iOS 安全區等設定。

### 25.2 本機資料及離線使用現況

使用者希望沒有網絡時亦可直接讀取本機資料，不需自行匯入 JSON。現有程式的資料來源：

| 資料 | 儲存位置／現況 |
| --- | --- |
| 行程、酒店、旅行清單、票券及圖片、常用連結 | localStorage：`tp-data-v1` |
| 主題及風格 | localStorage：`cheap-theme-v1` |
| 收據照片（本機模式） | IndexedDB：`travel-pocket-receipts`，object store `photos` |
| 航班動態 | localStorage：`tp-flight-cache-v1`，原有 7 日有效期 |
| API Key | localStorage：`tp-aerodatabox-key`，不納入 JSON 備份 |
| 日圓匯率 | localStorage：`travelPocketJpyHkdRateV1` |
| 天氣及特別資訊 | 現有執行期間記憶體，未新增持久離線快取 |
| Google Maps | 外部跨來源 iframe，沒有本機離線地圖資料包 |

- localStorage 和 IndexedDB 可在頁面已成功載入的前提下離線讀取，但不等於 APP 可在無網絡時重新啟動。現版本沒有可靠的離線冷啟動機制；不要宣稱已完成離線 PWA。
- Cookie 不適合作為主要旅行資料或圖片儲存。保留既有儲存鍵、資料格式、JSON 備份與原網址；未經授權不要進行資料遷移或清除。

### 25.3 Google Maps 離線方案（僅討論，未實作）

- Google Maps iframe 由外部服務提供地圖及互動內容，Cheap.com 不能直接讀取 iframe 內跨來源地圖資料，亦不能以 localStorage 或 Service Worker 保證完整 Google Maps 離線功能。
- Google 地圖資料預取、快取及離線儲存須符合相應產品條款，不應自行批量下載或擷取受限圖磚。參考：[Google Maps Platform 條款](https://cloud.google.com/maps-platform/terms)、[Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started)。
- 候選方案：有網絡時保留現有 Google Maps；沒有網絡時改用 MapLibre 搭配具合法離線使用授權的 OpenStreetMap 資料包，預先下載旅行地區，儲存至適當的本機儲存空間（如 IndexedDB），顯示地圖及自行儲存的行程／酒店標記，裝置可取得定位時顯示 GPS 位置。這需要額外的地圖渲染、資料包、容量管理及離線啟動設計。
- 不可將 OpenStreetMap 公共圖磚伺服器當作大量離線下載來源；參考 [OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)。另一替代方式是於 Google Maps 手機 APP 預先下載地區，與 Cheap.com iframe 的本機快取不同，且離線路線功能有限。
- 雙地圖方案只是建議，使用者尚未批准實作；尚未選擇資料來源、下載範圍、容量及 UI。未加入 MapLibre、OSM 資料包、manifest、離線切換、天氣快取或新的 Service Worker。不要自行恢復第 23 節功能。

### 25.4 驗證及下一次接續

- 本次重新讀取 GitHub main 的 index.html、sw.js 與本文件，並與指定 commit f75b5b4 比對；只更新 DEVELOPMENT_PROGRESS.md。未修改 APP 程式、圖片、其他檔案或任何使用者資料。
- 尚未驗證 GitHub Pages 部署、手機端舊 worker 退役及 iPhone 實機離線表現。後續如需離線方案，先確認設計與資料來源，再測試首次快取、飛行模式冷啟動、網絡恢復及儲存資料保留。

> 繼續 Cheap.com：先讀 GitHub main 最新 index.html、DEVELOPMENT_PROGRESS.md 第 25、24、22、21、20、19 節，必要時讀 STYLE.md。現行基準是 f75b5b4，保留已確認的 UI 與資料。第 23 節已撤回；雙地圖僅討論，不要自行實作。/html 只提供對話內可操作預覽，明確要求正式修改後才提交 GitHub。

---

## 26. 2026-12-03 旅行倒數設定編輯器（僅設定、儲存及預覽）

### 26.1 使用者確認範圍

- 首頁倒數設計已在 /html 互動原型中比較 A–D，使用者選定 C 翻頁時鐘；倒數完成後使用放大的深色文字「去旅行啦😭😭🎉🎉」，配合彩炮及自行上傳的搞笑貓咪 GIF。圖片可環繞文字、跨越倒數卡片外框，不限制在卡片內。
- 使用者最新明確授權：「修改 GitHub先增加儲存倒數設定頁面功能先不需要實行」。本次只完成設定與備份中的「旅行倒數設定」區塊及獨立本機儲存／預覽，**不在正式首頁新增倒數卡片、啟用倒數或播放慶祝動畫**。未經下一次明確授權不得接駁首頁。
- [fb7c792](https://github.com/kaneki20021026/Travel-Pocket/commit/fb7c7923f6db9af19bb0849cbbfe246e64451f30)：新增設定編輯器、IndexedDB 儲存及預覽。[6f2cd72](https://github.com/kaneki20021026/Travel-Pocket/commit/6f2cd72a5e390222608c94c29730994c1cdfeccd)：微調彩炮層級、圖片上傳框及儲存狀態。最新 index.html blob：`59780235778d7df661fc5187d2b0f3dddaffc255`。第 25 節的 f75b5b4 為此次修改前基準，不再是全文相同的最新 index，但其首頁及既有功能保留。

### 26.2 功能及資料格式

- 使用原有設定 accordion（航班、酒店之後，類型及預設開啟方式之前），沿用單一區塊展開邏輯。可選日後首頁顯示（預設關閉，此值目前只儲存而不控制正式首頁）、去程航班／自訂香港時間、完成文字及顏色、彩炮與圖片額外跳動效果。
- 跟隨去程時間僅讀取現有設定及匹配快取，透過 tpFlightConfig、tpFlightReadCache、tpFlightDeparture 判斷；無確切時間時提示自訂，不發起新航班 API 請求。未修改航班原有更新排程。
- 上傳支援 GIF、PNG、JPEG、WebP 多選，原始 Blob 不壓縮、不轉 JPEG；保留 GIF 動畫。初始素材庫為空，不自動載入示意貓咪或既有附件。限制 12 張、單張 10 MiB、合計 50 MiB。選擇後即加入編輯畫面及預覽；刪除、復原、調整大小、旋轉、左右翻轉、前後圖層、拖動及鍵盤箭嘴微調。
- 編輯／預覽共用 360×270 的相對座標基準，x/y 以 0–100% 表示物件中心；大小按 360px 參考寬度縮放，允許圖片跨越內部倒數卡片邊界，但整個預覽畫布外仍裁切。預設深海藍 #173e62、34px 參考大小。預覽為首頁局部示意，並非實際首頁 UI。
- 下方預覽即時反映排版，可測試 5 秒倒數、翻頁效果及約 5 秒彩炮。動畫只在設定內播放；關閉 accordion 或 modal 時停止測試與彩炮、離開 modal 時釋放圖片 Object URL。支援 reduced-motion 減少 CSS 動畫（原始 GIF 自身動畫不作轉換）。
- 本次選擇以單一 IndexedDB transaction 一併儲存素材及設定，而非分別寫入 localStorage、IndexedDB，避免兩處資料不一致。DB `cheap-countdown-v1`，version 1，object store `settings`，key `current`，schema version 1；`assets:[{id,name,blob}]`、`objects:[{id,x,y,size,angle,z,mirror}]`（id=text 為完成文字）、enabled、source、date、message、color、confetti、dance。儲存必須等待 transaction complete；失敗提示而非宣稱成功。首次展開讀回已儲存設定，未儲存草稿關閉後不保留。
- 暫不納入既有 JSON 備份或 Cloudflare；只存在目前裝置／網站 origin。既有 tp-data-v1、收據 IndexedDB、主題 localStorage、原有 JSON 匯出／匯入、地圖、航班功能及退役 sw.js 不變。未建立雲端資源、未恢復離線 PWA。後續搬遷可把 Blob 放私有 R2，排版 metadata 放 D1，需另行確認。

### 26.3 驗證及限制

- 已重新讀取 main，兩段 JavaScript 語法檢查、7 項設定正規化純邏輯測試及 4 項模擬儲存流程測試通過；首頁 homePage、地圖預載、航班功能、原 JSON 匯出與前版逐字比對一致，確認沒有 Service Worker 註冊。尚未做真實瀏覽器／iPhone 上傳 GIF、拖曳、IndexedDB 配額／持久化、動畫實機或 Pages 部署驗證，不能視為實機驗收完成。
- 後續優先在 iPhone 測試上傳透明 GIF、多選、跨框拖曳、儲存後關閉並重開讀取、移除再儲存、玻璃／線框顯示及重播彩炮。使用者正式要求首頁啟用時，再以同一資料 schema 實作，勿重新設計已確認的其他功能。

> 下一次接續：先讀 main/index.html 與本文件第 26、25、24、22、21、20、19 節。第 26 節是目前最新程式狀態；首頁倒數仍未啟用，Cloudflare 及離線地圖方案仍未實作。維持最小修改範圍，/html 僅為預覽，正式提交須有明確指示。

### 26.4 選單位置修正（2026-12-03）
依使用者指示，旅行倒數設定移出設定與備份，改為設定與工具的獨立一列（其他管理與設定與備份之間）。沿用原設定 modal 外觀、獨立編輯器及 IndexedDB schema，直接載入已存設定；首頁仍不啟用。程式提交 `0aab262e0c208193370659e781386bcc22125197`，JavaScript 語法檢查通過，尚未實機驗證。

### 26.5 精簡倒數設定及日期時間欄位（2026-12-03）
提交 `86828d925c484f2f2d5bd10e1b3a61da43e00a01`。合併排版及預覽為單一畫布，編輯／完成切換，微調工具預設摺疊，移除選取文字按鈕，四角縮放及上方旋轉控制點，選取素材或上傳後進入編輯模式。日期及時間分開輸入，44px 高、11px 圓角，香港時間，儲存仍使用原 YYYY-MM-DDTHH:mm schema；原 IndexedDB 與 GIF Blob 不變。首頁仍未啟用倒數。JavaScript 語法檢查通過，尚未實機測試 iOS 日期選擇器、拖曳縮放旋轉及儲存讀回。未加入雙指手勢。

### 26.6 獨立卡片及五欄微調工具（2026-12-03）
提交 `0e083cde166c8a95506a059bd4ef25f208616fa5`。移除倒數設定外層 group/body，分為倒數時間、完成文字、圖片素材、效果預覽及動畫效果五張獨立卡片。圓形色塊 26px、觸控 40px，素材橫向捲動，新增按鈕 58px。微調工具預設摺疊，大小及旋轉加圖示，置前／置後／翻轉／復原／重設五欄單行、20px SVG。原 IndexedDB schema、素材限制及首頁未啟用狀態不變。JS 語法檢查通過，尚未實機驗證窄屏及玻璃／線框樣式。

### 26.7 測試倒數修正（2026-12-03）
提交 `3f1d630d7aa8f3e7beb9535f2dac5089af8e1de3`。測試由 5 秒改為 3 秒，初始 03，使用 data-cd-unit="seconds" 精確更新秒數，避免巢狀 div 選擇器誤選天數。明確設定倒數及物件層 hidden 樣式。JS 語法檢查通過，尚未實機測試。首頁仍未啟用。

### 26.8 倒數設定輸入框修正（2026-12-03）
提交 `1a7de016bae211c71efc25504f8fa408e6499e41`。時間來源標籤獨立一行，選單與顯示文字輸入框全寬、44px 高、11px 圓角、16px 字體；選單自訂箭嘴，線框模式使用 material-line。完成文字改稱顯示文字，改用方框文字線 SVG。保留原資料及首頁未啟用狀態。JS 語法檢查通過，尚未 iPhone 實機驗證。

### 27 首頁旅行倒數正式接入（2026-12-03）
提交 `79de558e51f867eb43bfe73f77b1bc7f297f5ecb`。首頁天氣上方加入倒數容器，讀取原 IndexedDB 設定，尊重 enabled 開關，儲存即更新。使用現有航班快取或自訂香港時間，不新增 API 請求；前景每 250ms 檢查，數字變更才更新，完成時顯示原素材及排版，目標時間 +10 秒隱藏，重新整理不延長。離開畫布釋放 Blob URL。慶祝畫布保留 360/270 比例以對應編輯座標。JS 語法及五項時間邊界測試通過，未實機測試。原設定開關預設關閉，需開啟及儲存。

### 27.1 倒數設定自動儲存（2026-12-03）
提交 `55ec85bb892c2aea22747eaac5546849e598c41c`。移除手動儲存按鈕，所有變更經 350ms debounce 自動寫入原 IndexedDB；拖動結束、關閉設定、頁面隱藏時提交待儲存變更。跨設定視窗共用序列寫入佇列，重新開啟先等待寫入；成功後更新首頁，失敗顯示提示。無效自訂時間不覆寫原設定。JS 語法檢查通過，未實機驗證，強制終止瀏覽器可能中斷未完成交易。

### 27.2 倒數預設開啟（2026-12-03）
提交 `ded42595f8d85ebf22741a2c95da90d87517cf80`。預設 enabled=true，正規化時缺少 enabled 視為開啟，保留已儲存的 false。原自動儲存、10 秒隱藏及素材資料不變。JS 語法及四項預設值測試通過，未實機驗證。

### 27.3 倒數主題與首頁重繪修正（2026-12-03）
提交 `d4f42447622e1d0eaac6c347d6b1cf2deb5eaecd`。首頁倒數標題沿用 heading 與 icon，設定預覽加入同款時鐘。tpThemeApply 根據六款主題 preset 計算稍淺的時鐘背景及對比文字色，首頁與測試共用 CSS 變數。tpMapMorph 保留倒數專屬 DOM，tick 在卡片遺失時重建，避免天氣等非同步重繪清除卡片後狀態仍為 countdown。IndexedDB 讀取失敗時暫用預設設定並記錄 console 警告，不覆寫資料。原自動儲存、開關偏好及完成後十秒隱藏不變。JS 語法與 mock morph 保留測試通過，未實機測試。

### 27.4 慶祝覆蓋層保持卡片尺寸（2026-12-03）
提交 `ecd274641c08418595ba7f9cb720ca0a32598537`。完成時保留旅行倒數標題、日期及四格數字佔位（visibility:hidden），移除完成畫布對首頁容器的固定比例及卡片絕對定位。素材以原 360/270 比例的絕對定位覆蓋層置中，允許溢出，不佔排版空間。十秒隱藏不變。JS 語法通過，未實機驗證。

### 27.5 自訂倒數最後十秒捷徑（2026-12-03）
提交 `53b57dc6d52ace4b757f62abd00cae8013e080de`。自訂時間增加最後 10 秒按鈕，將香港時間設定為現在加十秒並向上取整秒，開啟顯示及立即提交自動儲存。日期格式相容原分鐘精度與新秒精度，原素材不變。JS 語法通過，未實機驗證原生時間選擇器。

### 27.6 慶祝圖層修正
提交 `a65d535e864da07199b136ddadd3e571d5543783`。慶祝期間倒數容器 z-index 450，素材層 2、卡片 0，保留 overflow visible，低於導覽與頂部操作。原排版與十秒隱藏不變。JS 語法通過，未實機驗證。

### 27.7 素材置前置後修正
提交 `be11c4b036086263e1cb4b6702bf86c1e4ddcc8c`。移除選取素材強制 z-index 25000，置前置後重新排列所有素材 z 值為連續整數，保留復原與自動儲存。選取框跟隨素材圖層，可能被前景素材遮擋，可透過素材列表選取。JS 語法及前後排序測試通過，未實機驗證。

### 27.8 圖片持久化修正
提交 `759dcfb8a6003a305424b2e334a74f0b9163214e`。上傳先讀取 File.arrayBuffer 並建立獨立 Blob，立即提交 IndexedDB，寫入後回讀核對數量、ID、大小及首 byte 可讀性。保留原 GIF bytes。疑似 iOS 暫存 File 引用失效，未實機確認；舊損壞素材可能需重新上傳。JS 語法通過。

### 27.9 倒數分離儲存
提交 `7eb6942cd22cc488c6ca97e3e29be0c049b520b7`。設定 metadata 使用 localStorage cheap-countdown-settings-v2，素材 ArrayBuffer 使用獨立 IndexedDB cheap-countdown-assets-v2/assets。先寫素材再提交 metadata，舊版讀取 fallback，下一次成功儲存遷移。暫保留舊資料及未引用素材，未實作垃圾回收。JS 語法通過，未實機驗證。

### 27.10 慶祝素材覆蓋首頁標題
提交 `38fca8fe8b7f3115582b26cfed4947778c652eeb`。慶祝容器 z-index 650，高於 header 600，pointer-events:none，保持操作可點擊。JS 語法通過，未實機驗證。

---

## 28. 2026-12-05 天氣卡片最終方案及最新交接（以本節及 main 最新程式為準）

### 28.1 已同步的天氣修改

- [a408250](https://github.com/kaneki20021026/Travel-Pocket/commit/a408250de18fa9c791059150713e42980b5aaa3b)：曾試用緊湊方案 C；已由 [6ac8de4](https://github.com/kaneki20021026/Travel-Pocket/commit/6ac8de473e0a7c15667d9c7829c5671653768f32) 還原，C 並非目前正式方案。
- [6f4cb34](https://github.com/kaneki20021026/Travel-Pocket/commit/6f4cb34ef305b0fa2076cf9c54326390491e4ef7)：預報移除日期，只保留今天／週一至週日。
- [26b01bb](https://github.com/kaneki20021026/Travel-Pocket/commit/26b01bb7b3f9f313145339e991b8395f340602a5)：移除預報底部資料來源及提示文字，其他功能不變。
- [dd34969](https://github.com/kaneki20021026/Travel-Pocket/commit/dd34969f339dd27ccdfeb976e645f399f58c8471)：保留原有版型並採用 A 間距；星期欄右移 6px、天氣欄右移 8px，標題左內距 6px 對齊星期欄。欄位寬度 30px / minmax(0,1fr) / 34px / 36px / 39px / 65px，欄間距 4px。
- [bbdcf5e](https://github.com/kaneki20021026/Travel-Pocket/commit/bbdcf5e8e7a4a7c81c3b5a89779cf918f8b7f95a)：標題、預報列上限及 Open-Meteo forecast_days 均由 5 改為 10。
- [78b084d](https://github.com/kaneki20021026/Travel-Pocket/commit/78b084d8c35d68835f59adbb0cec4a09a74cfa09)：首頁天氣地點 pin Icon 改為 15×15px，370px 或以下為 13×13px；保留其他既有樣式。
- 正式 index.html blob：`5d6d62ffad01ad5c4ff29361aeb7d5395228ad4f`，對應以上最後一次程式提交。此次交接逐項核對 main 原始碼及提交紀錄，只補寫本文件，未修改正式程式及任何旅行資料。降雪欄現仍以固定 0% 表示缺少獨立機率資料，不代表真實降雪機率；此次不擅自改變已確認的顯示。

### 28.2 旅行倒數現況（第 27 節優先於第 26 節舊狀態）

- 首頁已正式接入並預設開啟，尊重使用者明確關閉的偏好。去程航班時間或自訂香港時間（UTC+8），不新增航班 API 請求；無有效目標時間則不顯示。
- 倒數完成時原卡片、標題、Icon、日期與數字佔位尺寸保留；數字區隱藏但不縮減空間，圖片/GIF/文字及彩炮在絕對定位覆蓋層顯示。覆蓋可超出卡片及首頁標題，z-index 650、pointer-events:none；以目標時間加 10 秒隱藏，不因重新整理延長。不要改成替換或放大原卡片。
- 首頁重繪保留倒數 DOM，缺失時重建；前景及 pageshow 重新計算。翻頁時鐘使用主題 CSS 變數，設定輸入框及 Icon 已有相應修正。設定自動儲存；metadata 在 localStorage，原始圖片/GIF bytes 在 IndexedDB，保留舊版讀取 fallback。圖片仍是本機資料，不會因 GitHub 提交而跨裝置同步。
- 第 27.1–27.10 節為已提交修正；12 月 4 日 Space 測試清單屬交接與待驗證事項，並非另一套已完成但未推送的程式。不要用早期 HTML 示範覆蓋正式 index.html。

### 28.3 待驗收與接續規則

- 未完成實機驗收：iPhone Safari／主畫面 APP 冷啟動及刷新、GIF 原始動畫與持久化、素材置前／置後、完成前後卡片尺寸及跨卡片覆蓋、十秒隱藏、不同時區及航班資料缺失、六款主題與玻璃／線框樣式、窄屏 10 天預報與 Icon 對齊。
- 此次僅靜態核對 GitHub 原始碼和提交紀錄；未執行真實瀏覽器測試，未取得最新 Pages 部署成功證據。不得把待驗證項目寫成已通過。
- 後續先讀 main 最新 index.html、本節及第 27.1–27.10 節；第 25–26 節中的歷史版本狀態不得視為目前正式狀態。保持現有資料鍵、行程、航班、地圖、票券、主題及其他功能不變。離線地圖方案仍未批准實作；/html 預覽不等於正式提交。


---

## 29. 2026-12-05 最新交接：倒數效能、天氣離線及 Cloudflare 遷移需求

本節優先於第 25–28 節中已過時的正式版本及離線狀態描述。接續時以 main 最新程式為準。

### 29.1 已提交的正式修改

- `5995c2b`：天氣地點及下方資訊 Icon 尺寸對齊，15px／窄屏 13px。
- `c3f4b8c`：首頁倒數檢查間隔由 250ms 改為 1000ms。
- `8758782`：首頁翻頁動畫移除強制 offsetWidth 重排，改用 Web Animations，隔離數字繪製及天氣標題 layout。使用者已確認地點文字及 Icon 跳動成功修復。
- `012f3ba`：展開的天氣預報底部增加 8px padding。
- `5f2a229`、`74caed7`：恢復有限範圍的網絡優先 Service Worker 首頁快取；天氣以 localStorage `tp-weather-cache-v1` 持久儲存，先顯示快取，每分鐘檢查、正常 15 分鐘有效期，前景及恢復網絡時檢查，失敗保留舊資料。天氣更新只替換天氣卡片內容，不重繪整個首頁。首次須在線成功建立快取；不攔截外部 API 或地圖，不代表完整離線地圖。
- `3b01c73`：獨立地名快取 `tp-weather-place-v1`，按座標接近程度匹配，避免離線反向地理編碼失敗覆蓋地名；無可用名稱時顯示未能取得地點名稱。曾將離線提示改為 8px、65% 不透明度。
- `4abbf60`：最終離線提示恢復 10px、原色及 5px 上方間距，僅在展開的未來 10 天天氣最下方左側顯示；收合時隱藏。保留地名快取修正。
- 本次讀取 main：index.html blob `58fdb4d6a8baaeafb42691e8498854732d3c84b4`，sw.js blob `e260fd9bb752b4dae8ec86eda767c3d08710ae8d`。只更新本文件，不修改程式或使用者資料。
- 除使用者已確認的跳動修復外，最新離線冷啟動、地名持久化、提示排版及 Pages 部署尚未取得實機驗收證據。勿宣稱已通過。離線地圖仍未批准。

### 29.2 下一階段：Cloudflare 遷移（需求已整理，尚未實作）

目標：Cloudflare Pages + Functions，多部手機共享私人旅行資料，保留現有 UI、功能、動畫及離線體驗，優先免費額度。

| 資料 | 目標儲存 | 跨裝置同步 |
| --- | --- | --- |
| 每日旅行行程、時間、地點、備註 | D1 | 是 |
| 收據金額及分類 | D1 | 是 |
| 收據照片 | 私有 R2 | 是 |
| 常用連結及分類 | D1 | 是 |
| 酒店資料、航班設定 | D1 | 是 |
| 旅行倒數設定、完成文字及排版 metadata | D1 | 是 |
| 倒數照片及 GIF（保留動畫） | 私有 R2 | 是 |
| 主題配色、玻璃／線框模式 | LocalStorage | 否 |
| GPS 定位 | 手機本機 | 否 |
| 即時天氣、地名、10 天預報及更新時間 | LocalStorage | 否 |
| API 密鑰 | Pages Functions 專案級 Secrets | 僅伺服器使用 |

- 私人登入及共享權限；API 密鑰不得暴露於前端，集中管理，加入請求頻率限制。不要將真實密鑰提交 GitHub。
- 新增、修改、刪除自動同步；開啟及返回前景檢查，正常前景每 30 秒檢查版本，背景暫停。離線可開啟、讀取及修改本機資料，恢復網絡後同步；避免重複、遺失、衝突及全頁頻繁重繪。
- 保留天氣現有 15 分鐘快取機制及展開後離線提示；天氣不進 D1。保留倒數原卡片、翻頁主題、完成文字及 GIF 覆蓋效果。
- 原有本機資料須完整備份及遷移；不同網站 origin 不會自動共享 localStorage/IndexedDB。現有旅行清單、電子票券及圖片等未在本次同步清單明確指定的資料，不得遺失或擅自決定雲端同步範圍，先確認。
- 正式切換前完成多裝置及離線驗證，不影響現有正式網站，不清除原資料。Cloudflare 帳戶、D1、R2、Secrets、登入、同步後端均尚未建立或實作。專案級 Secrets 無獨立月費的方案預期仍須按部署時官方額度核對。
- 下一次接續先讀 main/index.html、sw.js、本節及第 28、27 節，必要時讀 STYLE.md。/html 只作互動預覽，正式修改須明確授權。

### 29.3 收據照片壓縮及容量顯示（2026-12-05）

- 提交 `e78a6c9ae754a99257003466deb9beaec6ee2c6a`，index.html blob `3a094a33a5b80380fdfd459d03ba5e6b6b2d902f`。原 prepareImage 已有 JPEG 82%、最長邊 1800px 及 20 MiB 限制；依使用者最新要求移除縮圖及容量限制，JPEG/PNG/HEIC/HEIF 可解碼時以原解碼像素尺寸轉 WebP 90%，僅在成功且較小時採用；失敗或其他格式保留原檔。Canvas 轉碼可能移除 EXIF 等 metadata，不保證所有裝置支援 HEIC 解碼或 WebP 編碼。既有照片不重新壓縮，倒數 GIF 不變。
- 新增收據預覽、列表及詳情顯示實際 Blob 容量（十進制 MB、兩位小數）；舊雲端模式只有 API 提供數字 size 時才顯示，不額外下載照片計算。上傳檔名依 MIME 調整。現有本機 IndexedDB schema 不變。
- 已重新讀取 main 核對 blob 及關鍵程式片段；未完成真實瀏覽器壓縮、iPhone HEIC、畫質、容量及 Pages 部署驗證。Cloudflare 遷移仍待開發。

### 29.4 我的收據排版方案 A（2026-12-05）

使用者比較 /html 四款方案後選擇 A 並授權正式修改。提交 `89418396e24ba547911a3cd7da4ae63503cb05aa`，index.html blob `cc49d6e18f2bd7d4d9ceda5c64c069cad317bd8a`。列表名稱獨立一行，日期及實際 MB 同列以中點分隔，備註另列且空白時不渲染；長名稱及備註省略，窄屏 metadata 可換行。卡片 8px/9px padding、最小高度 66px，保留原縮圖尺寸、主題、玻璃／線框、箭嘴、詳情及壓縮流程。僅修改列表 HTML 與限定 CSS，不修改資料。已重新讀取 main 核對方案 A 標記，尚未進行 iPhone 實機及 Pages 部署驗證。

### 29.5 收據壓縮設定調整（2026-12-05）

使用者確認重新加入等比例最長邊限制，採用 2400px、WebP 85%、高品質縮放；不放大小圖、不裁剪、不限制檔案容量。提交 `5a1c0d593de1e94e1f12a2599b21ad5241ff72e2`，index.html blob `48f4f9c73698c406db62f97bb33f34397ba131e4`。保留原有格式判斷及較小檔案優先邏輯，因此不支援轉碼、轉碼失敗或結果較大時保留原圖，可能超過 2400px。既有照片、容量顯示、方案 A 排版及倒數 GIF 不變。已重新讀取 main 核對設定，實機畫質、容量及部署待驗證。


---

## 30. 2026-12-05 最新交接：收據金額、線框 SVG 與分隔線

正式程式基準：[8a0c8a8](https://github.com/kaneki20021026/Travel-Pocket/commit/8a0c8a8dc48276618c8235a31d95564a6a7bd3a9)，index.html blob `25a314abce3343839c9865138f744fd6fab68e45`。本次僅更新文件。第 29 節的離線、倒數、Cloudflare 未實作遷移需求及收據壓縮設定繼續保留。

### 30.1 補記提交（由舊至新）

已比對最近 100 筆 GitHub 提交與原文件；第 29.5 節文件提交 2947cdd 之後 40 筆程式提交原先均未記錄。以下包含試驗及撤回，不代表每個歷史方案仍生效。

| Commit | 內容 |
| --- | --- |
| [fbbfe9f](https://github.com/kaneki20021026/Travel-Pocket/commit/fbbfe9f306bb24862fd9e25ee99207bf36b60ddc) | 新增本機收據金額及可展開消費總額（初次提交） |
| [ebb45e1](https://github.com/kaneki20021026/Travel-Pocket/commit/ebb45e1b433aad8f31c084f05dd3657576a79436) | 撤回初次金額修改，恢復可用 index |
| [f71a2d7](https://github.com/kaneki20021026/Travel-Pocket/commit/f71a2d73c44b43a29351ed3d4cbce4527476dbf4) | 重新套用收據金額及總額 |
| [904d0f3](https://github.com/kaneki20021026/Travel-Pocket/commit/904d0f32f318f32cdce73a6b94c6d76001ee95ac) | 總額展開控制對齊匯率卡片 |
| [af234c1](https://github.com/kaneki20021026/Travel-Pocket/commit/af234c1395be946f0ebdf22f7128b14d195c84fa) | 總額採方案 C，右上角展開 |
| [0602622](https://github.com/kaneki20021026/Travel-Pocket/commit/0602622d7d14eff7ac663a517b14a70ad12b3c95) | 總額 Icon 框與上傳卡片對齊 |
| [ae29e7f](https://github.com/kaneki20021026/Travel-Pocket/commit/ae29e7f7d24a3f1f6931772cc1535d7a0c5d43c8) | 略加寬上傳收據 Icon |
| [d7166b5](https://github.com/kaneki20021026/Travel-Pocket/commit/d7166b5c295720e3b61a512b4700372adc35b663) | 簡化列表日期時間 |
| [2d86704](https://github.com/kaneki20021026/Travel-Pocket/commit/2d8670483a8f75c6fcbc6ea2037bbd250bc7b884) | 列表縮圖改正方形 |
| [22eb7ba](https://github.com/kaneki20021026/Travel-Pocket/commit/22eb7ba059d382081f2edf34eb954553b3baa7e6) | 縮圖加入主題感知邊框 |
| [1dc24e4](https://github.com/kaneki20021026/Travel-Pocket/commit/1dc24e4aeaf5c36cdda134a9ecf807f9d4db6ad8) | 詳情採圖片優先方案 A |
| [6377ffc](https://github.com/kaneki20021026/Travel-Pocket/commit/6377ffcae8678b130c8f0eb8798650d1f93b93a2) | 移除詳情品牌標題、恢復線框照片邊框 |
| [fb00dba](https://github.com/kaneki20021026/Travel-Pocket/commit/fb00dba3910250b779d610267eabfa56a692a0d0) | 線框縮圖白底黑框 |
| [28933c3](https://github.com/kaneki20021026/Travel-Pocket/commit/28933c395206b3cd43817ce814de046af6355813) | 兩種材質縮圖統一白底 |
| [a947f19](https://github.com/kaneki20021026/Travel-Pocket/commit/a947f1998d3c7335beb722f9f5d0ebd9a6eb16fe) | 詳情圖片背景純白 |
| [baa0b7b](https://github.com/kaneki20021026/Travel-Pocket/commit/baa0b7b48a855aff79120bd9d1a0ae5ed1183340) | 詳情編輯及刪除按鈕等寬 |
| [351d0a0](https://github.com/kaneki20021026/Travel-Pocket/commit/351d0a0aec41d9a279114d7708920724dc22dec1) | 移除玻璃設定控制邊框 |
| [471ffe7](https://github.com/kaneki20021026/Travel-Pocket/commit/471ffe7e0222f4da437df3eb08e8a6504b19e8cb) | 收據已儲存數量徽章圓角對齊 |
| [e6ec34d](https://github.com/kaneki20021026/Travel-Pocket/commit/e6ec34da799d6ef4f7a5c52b7c5fcaf4834e1c4f) | 收據原生圓角 border 試驗 |
| [c6a26e1](https://github.com/kaneki20021026/Travel-Pocket/commit/c6a26e14b684e41586d7f880631f93e1cd5798a6) | 微調收據原生邊框及控制裁切 |
| [1a9f14d](https://github.com/kaneki20021026/Travel-Pocket/commit/1a9f14d4b10efbde674603ffc72daace01f9535b) | 時間格與收據 Icon 左角裁切修正 |
| [0eac424](https://github.com/kaneki20021026/Travel-Pocket/commit/0eac424ea5fbd7d346ab3084460366a79bcc3191) | 時間格留白增加 3px（試驗） |
| [e96c91f](https://github.com/kaneki20021026/Travel-Pocket/commit/e96c91f8868e1597251a087b7c3687c0adcc012e) | 時間格獨立 SVG 外框、恢復原間距 |
| [044e5d8](https://github.com/kaneki20021026/Travel-Pocket/commit/044e5d8a882ebe43d30834d49a4ac76ff3ff1aff) | 時間格 SVG 右移 1px（試驗） |
| [7cb8554](https://github.com/kaneki20021026/Travel-Pocket/commit/7cb85547d5401555afbaf8084593e9b904550f80) | 恢復時間格位置，節點右移 1px（試驗） |
| [4dbbd57](https://github.com/kaneki20021026/Travel-Pocket/commit/4dbbd5789872a3333ecccc78bca857de44ec6bf2) | 整條時間軸右移 1px |
| [bde746e](https://github.com/kaneki20021026/Travel-Pocket/commit/bde746e7819888e9460d4a684f04c4ef24d34665) | 時間格 SVG 繪製範圍擴展（試驗） |
| [8f2b49a](https://github.com/kaneki20021026/Travel-Pocket/commit/8f2b49a094e16b68e2595452c5a6cc8df8c3f451) | 節點黑環改 SVG，中央仍為漸層 |
| [0640712](https://github.com/kaneki20021026/Travel-Pocket/commit/06407127d85105f15ce8962e5b24f3b4a7d8f772) | 節點內外圓統一 inline SVG，使用者確認修復 |
| [94050fa](https://github.com/kaneki20021026/Travel-Pocket/commit/94050fa984356f71d59e2dae74ad5da9453fe0c8) | 共用內嵌 shadow 外框試驗、行程分隔線內縮；外框方案後續撤換 |
| [bf3fcee](https://github.com/kaneki20021026/Travel-Pocket/commit/bf3fcee2793a284bd71b4dbfa8218ee6b7f1c541) | 原生 border 與 padding-box 背景裁切 |
| [6a5e157](https://github.com/kaneki20021026/Travel-Pocket/commit/6a5e1574598660b5ab0e218c6af40ece8a372cb7) | 首頁 C 方案 SVG 加實體像素對齊，稍有改善 |
| [d0392d8](https://github.com/kaneki20021026/Travel-Pocket/commit/d0392d81137db4744d5e0fcd055a427d97f57142) | 首頁 B 方案純 SVG，使用者確認更清晰 |
| [e9bd906](https://github.com/kaneki20021026/Travel-Pocket/commit/e9bd9065e7e6ac989abe97ebd94018d579f380bd) | 全站自動偵測 SVG 試驗，出現天氣及導航背景消失 |
| [fec1574](https://github.com/kaneki20021026/Travel-Pocket/commit/fec1574aba6e39de4ee185d2359f4b8d04ef95f0) | 完整撤回全站自動偵測，恢復 B 試驗版 |
| [4194d76](https://github.com/kaneki20021026/Travel-Pocket/commit/4194d762fd36a866b87d8b6a60f9f16f9b069f52) | 以指定清單擴展 B 至內容卡片 |
| [e96d68e](https://github.com/kaneki20021026/Travel-Pocket/commit/e96d68e55f1c7096fb73ca03a088c764ae4edd0c) | 其他頁面恢復原生外框、常用連結頂線；管理時間軸 SVG 節點 |
| [34e53aa](https://github.com/kaneki20021026/Travel-Pocket/commit/34e53aac5d816bb5afd168bb45308eb5f7039d93) | 管理時間軸直線 1px 強制覆蓋 |
| [2493f30](https://github.com/kaneki20021026/Travel-Pocket/commit/2493f300890906f0f9b3374ad379124ccbebd1e3) | 線框票券／清單分隔線內縮、收據總額頂線黑色 |
| [8a0c8a8](https://github.com/kaneki20021026/Travel-Pocket/commit/8a0c8a8dc48276618c8235a31d95564a6a7bd3a9) | 玻璃匯率／票券／清單分隔線對齊收據色調及內距 |

### 30.2 現行收據功能

- 本機新增及編輯收據可選填 JPY 整數金額（0–99,999,999）；未填不計入總額，既有收據仍可讀取。IndexedDB 原記錄新增 amount 欄位；雲端金額尚未啟用，不宣稱已同步。港幣參考金額沿用現有匯率。
- 收據總金額採方案 C，右上角展開箭嘴；展開顯示各筆金額、參考港幣及筆數。列表沿用緊湊 A，日期時間簡化、正方形白底縮圖；詳情圖片優先 A、無品牌標題、可放大，編輯／刪除等寬。保留 2400px WebP 85% 壓縮及較小檔案優先 fallback。

### 30.3 線框繪製決策與限制

- 使用者已確認每日行程圓形節點內外圓改 SVG 後修復；13px SVG、中央直徑 5px。管理頁節點亦採同樣 SVG，直線 1px，後者尚待實機確認。勿再盲目移動節點或卡片。
- 原生 outline 負偏移及 inset shadow 曾出現圓角模糊／白底突出；改原生 border 並限制背景至 padding-box。首頁 C（SVG + devicePixelRatio 對齊）稍有改善，B（純 SVG，不強制像素對齊）經使用者確認更清晰。像素對齊是否為根因未獨立證實。
- e9bd906 全站自動偵測導致天氣及固定導航背景消失，fec1574 完整撤回。現行 4194d76 的指定清單限 #screen 的 compact-weather、home-quick button、glass（排除 flight-settings-card、home-cd-card）、fxv6-card、receipt-list-item、saved-link-item；e96d68e 已移除 tp-other-card 的 SVG 套用，恢復原生 border，修正後續連結頂線。不要恢復全站掃描，也不要宣稱所有外框已轉 SVG。
- 固定導航、彈窗、原生表單及多項行程組合框保留原繪製方式。其他頁面外層 overflow:hidden 曾裁切 SVG，應保留裁切功能，不可為畫框而任意取消。後續逐類驗收，避免影響定位、圖層、焦點、主題及展開功能。

### 30.4 分隔線最終設定

- 線框每日行程多項分隔線左右至少 2px，包含額外行程及展開箭嘴；票券及 Checklist 展開首線左右各 12px，粗度跟隨 material-divider-width（最多 1px）；收據總金額展開頂線跟隨 material-line，預設黑色。
- 玻璃日圓匯率保留原卡片內距；票券及 Checklist 展開首線左右各 12px。三者 1px、rgba(var(--theme-edge-rgb,193,217,238),.65)，與收據總金額一致。其他分隔線不改。

### 30.5 驗收及下次接續

- 已確認：使用者實測每日行程節點修復、首頁 B 比 C 清晰。全站自動偵測失敗已撤回。其餘最新修正為已提交而非實機驗收完成；未取得 Pages 部署或全站瀏覽器測試證據。
- 待驗收：兩種材質及六款主題、外框粗度滑桿、首頁天氣與固定導航、其他頁面外框及連結、行程管理節點／直線、每日行程多項分隔線、三張展開卡片與收據總額分隔線、收據金額新增編輯及舊資料相容。尤其注意窄屏、刷新、切換頁面及主題。
- 下一次先讀 main/index.html、本節、第 29、28、27 節及必要時 STYLE.md；維持最小修改範圍，保留本機資料、既有功能及離線 shell。Cloudflare 遷移尚未實作。/html 只提供互動預覽，未明確授權不要提交。此次回查範圍為最近 100 筆提交，並非完整歷史逐筆審計。


## 31. 2026-12-06 結構重構：分離 HTML、CSS 與 JavaScript

### 31.1 基準及範圍

- 基準為 `969cbb5808cb460870a978aa6b9a2a97928929b8`，包含第 30 節之後線框匯率輸入框白底的修改。已讀取 main、開發歷史及依賴關係。
- 此次只拆分結構及同步離線 shell 所需資源。不改 UI、UX、資料 schema、API、動畫或業務邏輯。Cloudflare 遷移仍未實作。
- CSS 及三段 JavaScript 逐字搬移；還原外部引用後，整份 HTML 與基準完全相同。保留 CSS layer／覆寫順序、全域 lexical bindings、inline handlers、同步執行位置與 strict mode，不改成 ES modules。
- `index.html` 由 502,805 bytes 減至 9,946 bytes；總程式內容未刪除。動態 HTML 與元件 inline style 留在原程式，避免擴大重構範圍。

### 31.2 最新檔案結構

| 檔案 | 用途 |
| --- | --- |
| `index.html` | metadata、頁面骨架、SVG symbols、依序載入資源 |
| `assets/css/app.css` | 完整原樣式，原順序不變 |
| `assets/js/home-screen.js` | body 起始的主畫面模式偵測 |
| `assets/js/app.js` | 原主程式：五分頁、行程、航班、天氣、地圖、收據、匯率、票券、清單、連結、設定、倒數與持久化 |
| `assets/js/outline-frames.js` | 主程式之後的 SVG 線框觀察器 |
| `sw.js` | 同作用域首頁及四個外部資源的離線 shell |
| `scripts/update-asset-versions.cjs` | 同步 HTML／worker 資源內容版本 |
| `tests/*.cjs` | 可重跑的原文、瀏覽器對照、功能及離線回歸測試 |
| `README.md` | 開發、更新資源、測試及還原說明 |

主程式暫保留單一檔案，以免拆開高度耦合的共享狀態及初始化時序；此次不順便做函式重寫或 CSS 清理。

### 31.3 離線與資料保護

- 原 worker 只快取 index.html，拆分後須一併保存四個依賴。新 worker 以 addAll 原子安裝五個檔案；任何依賴下載失敗不啟用半套新 worker。
- HTML 維持 network-first；新 CSS／JS 按內容版本快取，避免同一資源 URL 在正常版本升級時混用。舊 worker 看到未匹配的新 HTML 時保留其最後完整離線頁，等待新 worker 安裝。
- 上述 manifest 保護是此次新 worker 的行為；重構前舊 worker 不具備此保護。首次升級必須在線完成新資源及 worker 安裝，不能保證中途斷網的過渡狀態可用。
- 保留原 scope、註冊 URL、localStorage keys、IndexedDB databases／stores 及原資料。沒有遷移、清除、重設或存取使用者真實旅行資料。前一版 shell cache 保留供還原，不影響外部地圖或 API；並非新增離線地圖。
- 後續改 CSS／JS 必須執行 `npm run assets:version`，同一提交部署 assets、index.html、sw.js。不要只上傳 index.html。

### 31.4 測試結果

| 驗證 | 結果 |
| --- | --- |
| 原始碼一致性 | CSS、三段 JS、重建 HTML 逐字一致；JS 語法及資源 hash／worker manifest 通過 |
| 視覺回歸 | Chromium 158、Firefox 153、Linux WebKit 26.5 各 110 組，共 330 組通過；六主題、兩材質、五分頁、360／390／430／1024px 及展開／管理視窗 |
| 比對準則 | 可見元素計算樣式及座標一致（座標至 0.001px）；截圖只允許少於 0.1% 色彩通道有最多 10/255 的邊緣抗鋸齒色差 |
| Chromium／Firefox 操作 | 導覽點擊／指標拖曳、Escape、iframe 保留、行程新增排序／時間格式、清單、票券照片、連結、酒店、JSON 匯出匯入、收據編輯／總額／圖片 bytes、匯率計算重設、主題偏好及重新載入通過 |
| 模擬 API／倒數 | Chromium／Firefox 天氣請求／15 分鐘快取／失敗保留、航班快取及手動節流；倒數自動儲存、GIF bytes、完成卡片尺寸、刷新及十秒隱藏通過 |
| Worker | 三引擎各 7 項：原版離線、升級及資料保留、分檔離線重開／修改、下一版 manifest 保護、回退舊版、首次安裝離線、依賴缺失拒絕部分安裝通過 |

- WebKit 其餘操作、主題保存、模擬 API 及倒數／GIF 測試亦已通過；收據 bytes 例外如下。
- WebKit 使用臨時 persistent profile；其離線檢查以本機 HTTP server 斷開連線模擬網絡失敗，未宣稱 WebKit 飛行模式驗證。
- WebKit 收據 Blob 在「編輯後重新載入再讀 bytes」出現 NotFoundError；原版及重構版同一步驟均可重現。此項明確列為限制，測試只容許這個已確認的引擎／錯誤組合並輸出 limitations，不當作 byte 驗證通過；Chromium／Firefox 此項通過。
- 測試採獨立合成資料、固定時鐘及外部 API 回應，不使用私人資料或真實密鑰。測試腳本與版本更新工具已納入 Git；詳細運行輸出在本機 test-results，非正式網站功能。

### 31.5 尚未驗證及既有限制

- iPhone Safari／加入主畫面實機：冷啟動、系統狀態列、safe-area、觸控長按／拖曳、鍵盤、背景終止後恢復、真實飛行模式及低儲存容量。
- 真實 RapidAPI／Open-Meteo／JMA／匯率／Google Maps 服務及 GPS：自動測試使用固定回應與地圖替身，不能代表外部服務可用性。
- 真實 HEIC、大型圖片、不同 GIF 動畫、多分頁同時寫入、全部舊版資料形態、快取被系統回收及升級中途斷網等組合並未窮盡。
- 原碼一致、已列測試通過不等於保證所有裝置／情境零風險。未將既有問題或未測項目誤記為已修復。

### 31.6 安全還原

- GitHub 保留 `backup/before-file-split-969cbb5` 分支，指向修改前完整版本。
- 使用 `git revert <本次重構提交>` 建立還原提交並部署，包括 index.html 和 sw.js；不要 force reset 共用分支，也不要清除網站資料。
- 在線取得舊版 worker 後重開再測離線。程式還原不撤銷使用者後來新增的旅行資料；JSON 本來不包含收據／倒數素材等全部 IndexedDB 資料，不能當作全站完整圖片備份。


## 32. 2026-12-06 修正切頁重建地圖

使用者回報每次切換首頁／附近重新載入。專項測試重現：玻璃模式保留 iframe，線框模式切到附近即失去原 iframe。線框觀察器插入 `.tp-pixel-frame-svg`，原 tpMapMorph 按 childNodes 位置比對，因額外子元素錯位而替換地圖祖先節點。此次只在子節點對照中排除觀察器擁有的裝飾 SVG，保留其 DOM 與實際地圖，不移除線框設計。

修正前專項測試失敗，修正後玻璃／線框兩模式的首頁、附近、行程、其他、收據切換均保留兩個預載 iframe 及 contentWindow。新增 tests/map-retention.cjs。原 CSS、API、資料、定位門檻及預載方式不改；同步資源版本與 worker manifest。原重構原文檢查改為排除此項明確核准的 tpMapMorph 修正，其餘仍比對原碼。此前 330 組靜態視覺測試沒有涵蓋線框模式 iframe 生命週期，不能當作此問題已驗證的證據。實際 Google 地圖內部行為及 iPhone 實機待確認。


### 32.1 提交與版本對照

| 提交 | 內容 |
| --- | --- |
| [969cbb5](https://github.com/kaneki20021026/Travel-Pocket/commit/969cbb5808cb460870a978aa6b9a2a97928929b8) | 拆分前基準；已保留備份分支 `backup/before-file-split-969cbb5` |
| [f972c5e](https://github.com/kaneki20021026/Travel-Pocket/commit/f972c5e8c972ff8dcc03506f8510f49d9362c72b) | 分離 HTML／CSS／JS、同步離線 shell、加入測試及維護工具 |
| [e52916c](https://github.com/kaneki20021026/Travel-Pocket/commit/e52916c31f79d5945609a0824cad7746a6705363) | 修正線框 SVG 造成地圖祖先節點錯配及切頁重載，加入地圖保留專項測試 |

本次文件更新已重新讀取 main 的進度文件及 `assets/js/app.js` 地圖實作，確認裝飾 SVG 排除邏輯仍在；主程式 blob 為 `fe9e4f80943f3ce520949a9c29f514c1927e45ad`。本次只更新文件，沒有再次修改網站程式或旅行資料，也沒有新增一輪實機驗收。

### 32.2 地圖機制及測試邊界

- 首頁／附近使用常駐容器，透過 hidden 切換；更新時保留原 iframe，避免銷毀其 browsing context。
- `tpSyncMapPreloads()` 保留分類變更、約 180 米位移及 30 分鐘到期判斷；最後仍有「新舊 src 不同」檢查，因此 30 分鐘到期不代表一定重新載入同一 URL。不要把它描述成每 30 分鐘強制刷新。
- 此前專項測試在 Chromium 以地圖替身重現線框模式失敗，修正後兩種材質切換全部五個分頁均保留兩個 iframe 及原 contentWindow；此結果不等於真實 Google Maps 的內部請求完全不刷新。
- 使用者已指出觸發時機為「每次切換首頁或者附近」，但目前尚未收到修正後實機成功的回覆。iPhone Safari／主畫面、Google Maps 真實載入、GPS 變動、背景恢復及部署快取仍待確認。
- 第 31 節的 330 組畫面對照屬拆檔階段結果，不能擴大解讀為本次修正後重新跑過整套測試；本次地圖修正已做專項保留、語法及更新後的一致性檢查。

### 32.3 下一次接續

先讀 main 最新本文件、`assets/js/app.js`、`assets/js/outline-frames.js`、`index.html` 及 `sw.js`。維持兩個地圖 iframe 的身份及 browsing context，避免新增裝飾 DOM 再次干擾位置比對。修改外部資源後同步執行 `npm run assets:version`，一併提交資源、HTML 及 worker；不要清除使用者網站資料。Cloudflare 同步遷移仍屬未實作需求。


### C4 地圖同步淡入（2026-12-07）
首頁及附近地圖恢復分類搜尋，加入自製定位參考、180ms 淡出、背景 iframe 預載及 800ms 共用透明度淡入。保留頁面 morph 及定位刷新門檻。分類搜尋可能改變地圖中心；藍點並非原生定位。正式站實機及離線回歸測試待驗證。

- C4 初始載入先隱藏定位點，iframe load 後等待 350ms 再淡入；附近地圖移除容器內距並統一圓角；車站搜尋改用複數 train stations，Google 原生圖釘仍由 Google 控制。實機待驗證。

- 分類切換修正：恢復原有 q=分類、ll=定位的 legacy URL；每個地圖保留最新 desired URL，即使淡入中亦記錄，完成後繼續處理；兩個 iframe 使用同一固定裁切容器與全尺寸絕對定位，不因 ID 移交或移除舊 iframe 改變尺寸。車站原生紅色圖釘仍由 Google 決定。實機待驗證。

- 初次 iframe load + 350ms 後定位點直接顯示，不淡入。可見地圖逐一預載四個分類，每容器最多四個備用 iframe，間隔 450ms；隱藏頁面不啟動額外分類預載。沿用 180m/30min 定位快照，過期 URL 清理。實機記憶體、載入速度待驗證。

- 分類 iframe 長期重用：未操作的舊分類切換後留在原容器並回存快取；動畫完成立即處理最新已預載分類；取消 30 分鐘定時重建，定位累積移動達 180m 才更新分類 URL。操作過的地圖仍需乾淨備用畫面重設。實機待驗證。

- 常用連結 Icon：首次 render 即以 Image 預載，依網址及自訂來源保留同一圖片節點，返回其他頁面直接重用，保留原 fallback；刪除或修改來源時清理舊快取。記憶體快取限當次頁面生命週期，實機待驗證。


## 33. 2026-12-07 開發交接及最新狀態

以下為已提交的程式變更，並非全部已通過實機驗收。較早的地圖設定如與本節不同，以本節及 main 最新程式為準。

| 提交 | 內容 |
| --- | --- |
| 7e29373 | 線框匯率輸入框移除矩形焦點外框 |
| aa03278 | 匯率計算即時結果、選取高亮、唯讀輸入避免手機鍵盤、點擊展開計算機 |
| 6f98a66 | 重複點擊同一貨幣切換高亮 |
| f5780ec / 4d184ba | Google iframe 原生定位權限測試及還原 |
| 8876a2f | 座標原生圖釘方案，後續由 C4 分類搜尋取代 |
| d430b8c | 正式整合 C4 地圖與定位參考同步動畫 |
| c0bd95e | 初次載入定位點延遲、附近地圖邊緣調整、車站搜尋測試 |
| 0e90ae0 | 恢復原分類搜尋 URL、統一 iframe 幾何、記錄最新搜尋要求 |
| f90d4ef | 初次定位點直接顯示、分類逐一預載 |
| 698ca1c | 分類 iframe 長期重用，處理快速切換最後要求，取消 30 分鐘定時重建 |
| d639174 / ac52b3c | 常用連結 Icon 預載、重用圖片節點、清單局部刷新及重複連結相容 |

### 33.1 地圖現行設計
- 首頁與附近使用 C4；Google 原生 iframe 分類搜尋（q=分類、ll=定位），自製中心藍點僅為定位參考，搜尋可能偏移，並非地理座標原生圖釘。
- 首次 iframe load 後等待 350ms，藍點直接顯示；操作時 180ms 淡出，重設時地圖及藍點共用 800ms 透明度動畫。
- 分類預載間隔 450ms，每容器最多四個備用 iframe；可見頁面逐一預載，未操作的舊分類保留重用，操作過的地圖仍需乾淨備用畫面重設。
- 累積移動達 180 米才更新定位快照及分類 URL；取消 30 分鐘定時重建。Google 原生紅色車站圖釘無法由父頁 CSS 控制。
- Travel-Pocket-Test 為獨立實驗 repository，C4 v12 為正式整合的參考，不應將測試站其他方案直接覆蓋正式站。

### 33.2 常用連結
- 首次 render 預載網站 favicon、自訂 URL 或上傳圖片，依來源及網站 URL 保存 Image 節點。
- 切頁及 tpOtherRefresh 重用；重複連結使用圖片副本；來源變更或刪除清理舊快取。保留網站 favicon、Google fallback 及失敗隱藏邏輯。
- 僅當次頁面生命週期的記憶體快取，不保證完全刷新、系統回收或離線後仍可用。

### 33.3 尚未實作：Checklist 編輯模式（下一次優先）
- 使用者要求正常展開清單只顯示勾選框及文字，隱藏刪除按鈕；現有正式站仍顯示刪除按鈕。
- 進入現有編輯模式後，保留事項列表，顯示刪除按鈕並允許直接編輯文字；可切換分類，保留原分類排序、分類管理及勾選狀態。
- 完成編輯後儲存文字，恢復正常顯示；不可意外清除事項或改變完成狀態。空白文字處理及輸入法組字應妥善測試。
- 相關函式：tpOtherToolbar、tpOtherChecklistBody、tpOtherHandleClick、tpOtherRefresh、清單 input/change 事件。現有編輯模式會隱藏事項列表，不能只改刪除按鈕 CSS。
- 上一次程式提交未成功，工具安全檢查阻止寫入；不得記為已完成。先讀最新 main 程式再修改。

### 33.4 待驗收與維護
- iPhone Safari／主畫面：快速連續分類切換、最後選取分類是否正確、地圖邊緣、定位移動、藍點初始及同步動畫、預載記憶體消耗、Icon 切頁及清單局部刷新。
- 真實 Google Maps、Pages 部署及離線回歸尚未驗證；第 31 節舊測試結果不能視為本輪變更的測試結果。
- 修改 JS/CSS 後同步更新 index.html、sw.js 的資源版本，保留本機資料及離線 shell。Cloudflare D1/R2 同步仍未實作。
- 本次交接只更新開發文件，不修改正式網站功能或旅行資料。


## 34. 2026-12-07 Checklist 編輯模式

- 正常展開僅顯示勾選框、事項文字及原新增列；刪除事項按鈕只在編輯模式出現，事件處理亦限制為展開的編輯模式。
- 原編輯模式保留事項列表；直接修改文字，離開輸入框、Enter、完成編輯、切換分類、重新繪製或頁面隱藏時提交有效文字。空白恢復原文字；輸入法組字期間不提交，Escape 恢復已存文字。保留 ID、分類、順序、勾選狀態及 tp-data-v1 schema。編輯模式維持原分類新增／刪除／長按拖曳，分類名稱可點選切換；原新增事項列仍在正常模式。
- 僅修改 Checklist 相關 JavaScript/CSS 和重繪前的文字提交入口；同步 HTML 與 worker SHA-256 版本。主程式語法、七項合成資料邏輯檢查（正常／編輯顯示、儲存、空白、IME、提交、分類、HTML 轉義）及版本一致性已核對；尚未執行真實瀏覽器、iPhone Safari、拖曳、實際輸入法、部署或離線回歸測試，不視為實機驗收。第 33.3 節原未實作狀態由本節更新。

- Checklist 分類刪除按鈕改為透明背景、無圓形外框及陰影，保留紅色 ×、原位置與 16px 點擊範圍；事項垃圾桶及功能不變。同步 CSS 資源版本，尚待實機視覺驗證。

- Checklist 完成編輯按鈕改用獨立 SVG tick；分類刪除恢復紅色圓形背景與外框，白色 SVG × 以 12px 正方形及 grid 置中，保留 16px 按鈕尺寸。同步 JS/CSS 快取版本，JS 語法檢查通過，實機視覺待驗證。

- Checklist 新事項在失焦、鍵盤收起（VisualViewport 高度恢復）或頁面重繪前自動儲存；保留 Enter 快速新增、空白與重複防護及輸入法組字保護。分類刪除圓形縮至 14px，白色 SVG × 縮至 10px。同步快取版本，實機鍵盤行為待驗證。

- Checklist 完成編輯 tick 按鈕移除背景及陰影，保留原尺寸、顏色及操作；同步 CSS 快取版本，實機視覺待驗證。

- 日圓匯率卡片：高亮與計算機展開狀態統一；重複點擊同一輸入框保持高亮，切換輸入框轉移高亮，卡片外點擊或手動收合均清除高亮並收合。保留金額、運算及匯率資料，初始化收合時不高亮。同步 JS 快取版本，語法檢查通過，實機待驗證。

- 收據夾採用 B 方案：收據總金額移至日圓匯率上方，順序為總金額、日圓匯率、新增收據、我的收據；只移動原有模板，保留樣式及功能。同步 JS 快取版本，語法檢查通過，實機視覺待驗證。


### 35. 2026-12-08 收據總金額 B1a／C2
- 總日圓靠左，預設 42px，僅溢位時縮小，金額區固定 48px；港幣右側垂直置中，消費筆數在標題下方。展開明細日圓 22px、港幣下方，兩者靠左，商店名稱和原日期靠右。
- 點選有金額的收據明細可多選加總，更新標題、筆數、JPY/HKD，僅背景及外框高亮、無 Tick。重設位於展開明細右下，未選取隱藏，左側保留參考匯率及未填筆數；收合保留選取。選取只存當次頁面記憶體，按收據 ID 保留，刪除或金額移除後清理。現有資料沒有獨立消費分類欄，沿用每筆收據及商店名稱，不修改資料結構、既有收據或儲存/API。
- 保留原主題變數、線框模式及其他卡片，更新 JS/CSS 資源版本。JS 語法、合成資料九項邏輯測試及版本一致性已檢查；實機 Safari、主題視覺、部署及離線驗收待確認。

- 收據總日圓金額向右微調 3px，以對齊錢包 Icon 左緣；保留原金額區高度、字體設定、港幣及明細位置。同步 CSS 快取版本，實機對齊待驗證。

- 收據總額緊湊排版：總金額上方 9→3px，明細金額右移 3px 對齊總額，上下內距 8→4px、最小高度 56→45px；分隔線上方 11→8px，明細港幣間距 3→2px。右側僅顯示店名（14px、650 字重、垂直置中、長名稱換行），移除日期顯示但保留原資料。線框選取內距同步調整，保留多選及重設功能。JS 語法及資源版本檢查通過，實機待驗證。

- 收據總金額上方留白 3→5px，消費明細上下內距各 4→6px，線框選取同步調整；其餘位置、字體及功能不變。同步 CSS 快取版本，實機待驗證。

- 收據明細店名 14→21px（增加 50%），保留字重、右對齊、垂直置中及長名稱換行；其他樣式及功能不變。同步 CSS 快取版本，實機待驗證。

- 收據新增及編輯表單的「商店名稱」標籤及提示文字統一改為「交易名稱」，保留 shop 資料欄位、API 及既有資料；酒店名稱不變。同步 JS 快取版本，語法檢查通過，實機待驗證。

- 收據明細交易名稱 21→12.6px（縮小 40%），其他樣式及功能不變；同步 CSS 快取版本，實機待驗證。

- 收據明細交易名稱 12.6→13.86px（放大 10%），其他樣式及功能不變；同步 CSS 快取版本，實機待驗證。

- 收據明細交易名稱 13.86→14px，其他樣式及功能不變；同步 CSS 快取版本，實機待驗證。

- 收據詳細及編輯頁日期時間僅顯示小時與分鐘，移除秒數；保留原始時間資料。同步 JS 快取版本，語法檢查通過，實機待驗證。

- 我的收據列表固定兩行：交易名稱與日圓金額、備註與日期時間；移除列表檔案大小，保留詳細頁及新增收據檔案大小、縮圖、完整備註與原資料。長名稱及備註單行省略，保留原箭頭與主題。同步 JS/CSS 快取版本，語法檢查通過，實機待驗證。

- 我的收據標題左側加入既有 receipt Icon；列表第一行交易名稱，第二行日期時間 · 備註（10px、無備註隱藏分隔點、長備註省略），金額右側垂直置中。保留詳細頁檔案大小及原資料。同步 JS/CSS 快取版本，語法檢查通過，實機待驗證。

- 新增收據使用 A1 收據加號、我的收據使用 B1 收據疊放 SVG；共用既有 tp-receipt-info-icon 主題外框（39px、窄屏34px、圖案21px），取消新增收據 SVG 橫向拉伸，保留原收據功能。同步 JS/CSS 快取版本，語法檢查通過，實機待驗證。


## 36. 日圓匯率 B1 雙幣交換圖示（2026-12-08）

- 採用 B1 日圓與港幣符號及雙向箭嘴 SVG，與收據卡片共用圖示外框及材質規則：39px（窄屏 34px）、21px SVG、12px 圓角、1.7px 線條。
- 保留匯率、計算機、資料儲存及其他功能邏輯；同步更新 index.html 與 sw.js 的 CSS/JS SHA-256 版本。
- 待驗證：實機玻璃／線框及窄屏顯示、部署後離線更新。


## 37. 我的收據副標題（2026-12-08）

- 在「我的收據」標題下方加入「旅行消費紀錄」，沿用新增收據的雙行文字及主題樣式；不新增右側資訊，不改動清單或資料邏輯。
- 同步更新 index.html 與 sw.js 的 JS 版本；實機顯示待驗證。


## 38. 日圓匯率副標題（2026-12-08）

- 將原有動態匯率 fxv6-rate 移至「日圓匯率」標題下方，沿用收據雙行文字樣式；展開按鈕保留右側。
- 保留原有匯率來源、更新頻率、方向切換及離線邏輯；同步更新 JS 快取版本。實機顯示待驗證。


## 39. 線框收據選取背景 B（2026-12-08）

- 收據總金額已選項目使用 40% 主題色混合白色；黑色使用 25% 深色混白，白色使用淺灰色。保留原有外框、文字、間距及選取邏輯，玻璃風格不變。
- 同步 CSS 快取版本；實機顯示待驗證。


## 40. 收據總金額摺疊時重設（2026-12-08）

- 收合金額細項時，若有已選消費，呼叫原有重設函式清除選取並重新顯示全部消費總金額、港幣換算及筆數；再次展開不保留選取。
- 適用玻璃及線框風格，不改動收據資料；同步 JS 快取版本。實機測試待驗證。


## 41. 每日行程及附近探索標題移入卡片（2026-12-08）

- 將兩頁原有標題及 icon 移入各自下方既有卡片，沿用卡片標題字級；調整每日行程依賴舊相鄰標題的 CSS 選擇器，保留日期列及時間軸樣式。
- 不改動地圖預載、定位、行程操作或資料；同步 JS/CSS 快取版本。實機驗證待完成。


## 42. 每日行程及附近探索方案 C（2026-12-08）

- 兩張卡片標題採用共用 39px icon 外框（窄屏 34px）、雙行標題及內縮分隔線；副標題分別為「旅行日程與景點安排」及「探索附近的商店與景點」。
- 保留原有功能及資料，適用玻璃和線框；同步 JS/CSS 快取版本。實機驗證待完成。


## 43. 附近探索左右留白統一（2026-12-08）

- 附近探索卡片左右內距跟隨每日行程：11px，390px 或以下為 8px；標題左側留白同步為 3px。保留上下內距及地圖功能。
- 同步 CSS 快取版本，實機驗證待完成。


## 44. 收據夾及其他頁面方案 C（2026-12-08）

- 頁面標題使用獨立迷你卡片，雙行標題及共用 icon 外框；保留各功能卡片獨立結構。
- 其他頁面功能卡片標題 icon 由 35/19px 統一至收據夾 39/21px，窄屏外框 34px；不改動功能內的小型操作 icon。
- 同步 JS/CSS 快取版本，實機驗證待完成。


## 45. 移除迷你標題卡及修正其他頁面圖案（2026-12-08）

- 收據夾及其他恢復原有獨立頁面標題及 icon，移除迷你卡及新增副標題。
- 保留其他功能卡片 39px 外框（窄屏 34px），內部 SVG 明確固定 24px（原 21px 視覺偏小），以高優先級覆蓋舊尺寸，線寬 1.7；實際視覺大小待實機確認。
- 同步 JS/CSS 快取版本。


## 46. 旅行清單 A3 icon（2026-12-08）

- 旅行清單標題改用 A3 夾板清單 SVG；沿用 39px 外框（窄屏 34px）、24px 圖案及 1.7px 線寬。只修改清單卡片標題圖案，保留其他 icon 與功能。
- 同步 JS 快取版本，實機驗證待完成。


## 47. 旅行清單名稱及標題 icon 尺寸統一（2026-12-08）

- 移除旅行清單標題 Checklist，保留 A3 圖案。
- 收據夾四張卡片與其他頁面功能卡片標題共用尺寸規則：39×39px 外框（360px 或以下 34×34px），21×21px SVG，12px 圓角、1.7px 線寬；限制 min/max 與 flex，取消縮放。不同 SVG 路徑實際墨跡範圍仍可能不同。
- 同步 JS/CSS 快取版本；實機驗證待完成。


## 48. 移除收據夾及其他頁面獨立標題（2026-12-08）

- 移除兩頁頂部獨立頁面標題及 icon，直接顯示原有功能卡片；保留各卡片標題、icon、底部導覽及功能。
- 同步 JS 快取版本，實機驗證待完成。


## 49. 旅行清單分類自訂彈窗（2026-12-08）

- 新增與刪除分類改用既有 openModal 網站主題視窗，不再於清單內展開表單或確認列。
- 新增保留名稱長度、重複及數量限制；刪除顯示轉移目的分類，保留原有事項及最後分類保護。取消不修改資料。
- 同步 JS 快取版本；實機與鍵盤測試待完成。


## 50. 刪除分類彈窗方案 B（2026-12-08）

- 刪除確認改為置中迷你視窗，320px 最大寬度、24px 圓角、紅色垃圾桶 icon、等寬取消及刪除按鈕；隱藏品牌列、分隔線及關閉 icon。
- 保留事項轉移、取消與確認邏輯；新增分類及最後分類保護視窗不變。同步快取版本，實機驗證待完成。


## 51. 新增分類彈窗方案 C（2026-12-08）

- 320px 最大寬度、24px 圓角，左側 39px 資料夾加號 icon，分類名稱標籤、即時 0/20 字數及等寬按鈕。隱藏品牌列、分隔線及關閉 icon。
- 保留原有新增驗證、刪除視窗及資料邏輯；同步快取版本，實機驗證待完成。


## 52. 七天天氣預報（2026-12-08）

- 天氣標題、每日預報顯示上限及 Open-Meteo forecast_days 同步由 10 改為 7（含今天）。舊快取亦只顯示七天；保留原有排版、定位、更新頻率及離線邏輯。
- 同步 JS 快取版本，實機驗證待完成。


## 53. 旅行清單行內新增分類（2026-12-08）

- 新增分類改為分類列末端同高 36px 行內表單，按加號自動捲至末端並聚焦；只保留確認勾號，Enter 可提交，退出編輯取消。
- 保留名稱驗證及新增後選取，刪除方案 B 不變；輸入時停用分類吸附，保留文字選取。同步快取版本，實機測試待完成。


## 54. 首頁標題 Icon 方案 B（2026-12-08）

- 附近地圖、特別資訊、今日行程、航班動態共用 39px 圓角外框及 21px 原有 SVG，窄屏 34px 外框；沿用收據主題與線框樣式。
- 天氣、快捷按鈕、原有功能與資料不變；同步快取版本，實機排版待驗證。


## 55. 還原首頁標題微調（2026-12-08）

- 按要求還原 4204e11 的全部 UI 修改，恢復 9a89a96 的首頁方案 B、原日期位置及旅行倒數樣式；同步恢復對應資源版本。


## 56. 首頁航班 Icon 與雙行日期（2026-12-08）

- 僅修正航班飛機 SVG 線條及今日行程、航班動態日期移至標題下方，保留原日期格式及右側控制。
- 旅行倒數保持還原後的原有樣式，未修改倒數程式或動畫。同步快取版本，實機驗證待完成。


## 57. 附近地圖副標題及標題 Icon 尺寸核對（2026-12-08）

- 首頁附近地圖加入「探索附近的商店與景點」副標題。
- 核對首頁四個有框標題、每日行程、附近探索、收據四卡及其他三卡：39×39px 外框、21×21px SVG、12px 圓角，360px 以下外框 34×34px。補強每日行程與附近探索的尺寸限制。飛機 64 viewBox 保留補償線寬；旅行倒數及天氣、快捷圖示不變。
- 更新快取版本，實機視覺驗證待完成。


## 58. 首頁標題間距微調（2026-12-08）

- 附近地圖及今日行程標題底部各增加 1px 留白，其他樣式與功能不變。同步 CSS 快取版本，實機驗證待完成。


## 59. 首頁今日行程時間欄（2026-12-09）

- 時間欄寬度跟隨標題 Icon 外框 39px，360px 以下 34px；12 小時制 AM/PM 置於時間下方，24 小時制維持單行。沿用既有時間軸變數與時間格式，不改每日行程頁面。同步 CSS 快取，實機驗證待完成。


## 60. 首頁附近地圖觸碰範圍（2026-12-09）

- 首頁地圖隱藏定位參考藍點的透明觸碰層左右各內縮 25px，總闊度減少 50px，上下不變。附近探索頁面、預載、淡出及恢復邏輯維持原樣。邊緣不再觸發透明層，但仍可能接收原生 iframe 手勢。同步 JS 快取，實機驗證待完成。


## 61. 附近探索地圖自適應高度（2026-12-09）

- 依實際導航列頂部、可視 viewport 及卡片高度計算地圖高度，預留 24px 卡片底部間距，最小地圖高度 240px；小螢幕可正常捲動。
- 在地圖同步及 viewport resize 時重新計算，不重建 iframe，不改首頁或 C4 預載邏輯。同步 JS 快取，iOS 主畫面實機驗證待完成。


## 62. 旅行清單分類摘要及新增事項（2026-12-09）

- 摺疊摘要及待完成數量跟隨目前選擇分類，保留最多兩項摘要；全完成時顯示最後兩項已完成事項，空分類顯示尚未新增事項。
- 新事項輸入欄只在編輯模式顯示，沿用原自動儲存與分類切換前提交邏輯。分類選擇沿用現有頁面記憶狀態，不新增持久化設定。同步 JS 快取，實機驗證待完成。


## 63. 旅行清單摺疊摘要三項（2026-12-09）

- 所選分類摺疊摘要上限由兩項改為三項，優先未完成，不足時以同分類已完成事項補足，全部完成時顯示最後三項。其他功能不變。同步 JS 快取，實機驗證待完成。


## 64. 收據總日圓字體微調（2026-12-09）

- 總日圓預設字體由 42px 縮至 39px，同步調整 CSS 與自適應縮字起始值；保留港元、明細、金額列高度及其他功能。同步資源快取，實機驗證待完成。

## 65. 收據 R1 + C 與分類（2026-12-09）
- 總額靠右，左側分類數及預計退稅日圓／港元；明細分類圖示、名稱、分類與備註，金額靠右。
- 新增及編輯本機收據可選餐飲、購物、藥妝、其他；舊資料預設其他，不改寫原紀錄。可退稅勾選預設關閉，僅勾選的含稅金額按 10/110 估算，不代表實際退款。雲端 API 未擴充。
- 更新資源版本；待裝置驗證。

## 66. 收據橫向分類與自動退稅（2026-12-09）
- 新增及編輯收據改用四欄單選按鈕，移除可退稅勾選欄。
- 按使用者指定的簡化估算：單張含稅金額嚴格大於 ¥5,000 且分類非餐飲，按金額 / 11 向下取整；不等同日本法定退稅資格。舊 taxRefund 欄位不再參與計算。
- 更新資源版本，待實機驗證。

## 67. 收據分類按鈕 Icon（2026-12-09）
- 新增及編輯收據四欄單選按鈕沿用 C 方案分類 SVG，圖示置於文字左側，保留原高度及退稅規則；窄屏縮小圖示。更新資源版本，待實機驗證。

## 68. 移除收據消費分類數（2026-12-09）
- 移除總金額左側分類數文字及其更新邏輯，保留退稅、分類選擇、明細與總額。更新 JS 快取版本，待實機驗證。

## 69. 收據總額 B2 底部對齊（2026-12-09）
- 採用 B2：退稅標題、日圓及港元分三行，左右金額組底部對齊，移除固定最小高度以縮短摺疊卡片；總額維持 39px 基準及自動縮放。
- 總額、退稅及 C 方案明細的港元換算統一使用 ≈，不改動分類、退稅規則或選取行為。更新資源版本，待實機驗證。

## 70. 收據總額左右互換與 D 明細（2026-12-09）
- 總額靠左、退稅靠右，保留底部對齊；明細維持 Icon、名稱、金額順序（D）。次要文字跟隨主題顏色且不透明；其他分類使用既有 layout-grid Icon。保留計算、選取及資料儲存，更新資源版本，待實機驗證。

### 收據總金額緊湊排版（2026-12-09）
- 日圓總額與 24px 退稅日圓垂直置中，右側港幣距日圓行框 2px，左側港幣位置不變。
- 展開交易明細的日圓及港幣金額改為正常字重 400；不改計算及資料。
- 同步 CSS 資源版本；尚待實機視覺驗證。

- 後續微調：交易明細日圓及港幣金額改為半粗體 600，其他排版不變。

- 未填金額收據在我的收據列表及詳細頁顯示空白；總金額明細略過未填金額項目及未填筆數提示，保留原索引及有效零金額；資料與計算不變。

### 電子票券 UI 與 PDF（2026-12-09）
- 清單式排版，新增及編輯使用 modal，編輯模式顯示修改與刪除確認；選取票券在下方顯示附件。
- PDF 原檔使用獨立 IndexedDB，原有圖片儲存不變；原生 iframe 預覽及開啟完整 PDF。PDF.js、多頁 iOS 實機驗證及 JSON 備份包含 PDF 尚未完成；舊 PDF blob 暫保留避免誤刪。

- 票券 modal 位於 #screen 外，補上 #overlay 專用樣式，移除表單重複外框；新增、編輯、完成使用既有 SVG icon。PDF.js 4.10.38 CDN 分頁 canvas 預覽，失敗時保留原生預覽及完整 PDF 連結。首次載入需網絡，尚未驗證 iOS 或離線渲染。


### 2026-12-09 — Ticket A layout
- Rounded checklist-style rows, add before edit, edit-only actions, hide inline detail during editing, tap image/PDF canvas for content-only viewer.
- Crop buttons reserved and disabled; no crop metadata or attachment changes yet. Device and visual regression testing pending.

### 2026-12-09 — Ticket text colour
- Use the active theme ink at full opacity for ticket headings, metadata, attachment labels, PDF page text and form fields/placeholders. Preserve destructive controls, attachment contents, layout and behaviour. Update CSS shell version. Browser/device verification pending.

### 2026-12-09 — Ticket toolbar buttons
- Override shared 44px minimum height for ticket add/edit/done only; use 34px square, 11px radius, matching neutral surface and 19px theme-colour icons in both materials. No JS or data changes. Device verification pending.

### 2026-12-10 — Ticket done icon and deletion confirmation
- Explicit SVG checkmark for done button; scoped confirmation modal with trash icon, ticket name, irreversible warning and equal cancel/delete buttons. Preserve deletion logic and attachment controls. Device verification pending.

## 71. 電子票券與預約資料：續開發交接（2026-12-10）

### 目前基準與已提交功能
- 基準功能提交 7b4f9c5；本節為文件交接，不改網站程式。票券清單 A 方案、玻璃／線框主題、modal 新增及編輯、編輯模式操作、選取附件預覽、PDF.js canvas 翻頁與完整 PDF fallback、圖片／canvas 點擊放大均已存在於程式，實機驗收仍待完成。
- 新增在左、編輯／完成在右，34×34px、11px 圓角、19px SVG；完成使用明確 SVG ✓。票券文字跟隨主題色、100% 不透明度。刪除確認包含垃圾桶圖案、票券名稱、不可復原提示、等寬取消／刪除按鈕。
- 18e25ac 的截圖對齊修改已由 a8c0b3d 還原；bebb15f 的移除裁切按鈕及移除附件樣式修改已由 8c1978a 還原。不要把這兩次被撤銷的修改視為現行功能。現行裁切按鈕仍為 disabled，未實作。

### 尚未實作／待確認
- 核心：PDF／圖片自訂顯示範圍。新增及編輯時可進入編輯器，支援拖曳、雙指縮放、即時預覽（例如只顯示 QR Code）、儲存範圍、重新編輯及一鍵還原。保留原始附件，不作破壞性裁切；刷新後保留設定。PDF 多頁的裁切設定粒度及放大畫面顯示原件或裁切內容需先確認，不自行決定。既有 PDF IndexedDB、圖片資料格式與舊票券相容。
- PDF JSON 備份包含原檔尚未完成；PDF.js CDN 首次需網絡，iOS 多頁及離線渲染未驗證。附件手勢縮放支援需確認；不將示範預覽視為正式功能。
- UI 待驗收：新增／編輯 modal、移除附件與調整顯示範圍按鈕、編輯列 Icon、附件放大（參考收據純內容）、PDF 翻頁、兩種材質、✓ 與刪除確認。文字不使用灰色，破壞性操作保留紅色；避免共用 CSS 的 min-height、#screen/#overlay specificity 及 cheap-material layer 覆蓋。

### 續開發流程與驗收
1. 先讀 main 最新程式、README、STYLE（如存在）及本文件，核對現行實作及快取版本；不要依據已撤銷提交開發。
2. UI 先以 /html 可操作預覽比較，手機優先，玻璃／線框可切換，保留原有 UI/UX。使用者確認方案後才提交 GitHub。若舊預覽完整內容不可取得，明確說明，不自行宣稱完全還原。
3. 完成附件範圍編輯器及非破壞性設定儲存，驗證舊資料、取消不寫入、替換附件、重新編輯、還原、刷新及離線。先確認 PDF 多頁範圍策略與備份相容性。
4. 測試 iPhone／窄屏、玻璃／線框、新增／編輯／刪除、圖片／PDF 翻頁與放大、離線及刷新。區分已提交與已實機驗證；不改其他卡片、地圖預載、收據、清單、倒數或資料儲存行為。
5. 修改資源時同步 index.html 與 sw.js 的 SHA-256 版本，更新本文件；純文件修改不變更快取。

## 72. 電子票券與預約資料：附件顯示範圍（2026-12-10）

- 採用確認後的版面。新增按鈕緊貼編輯／完成按鈕左側，完成沿用 ✓，PDF 翻頁箭嘴沒有外框。「開啟完整 PDF」使用預覽卡右上角的圖示，直接開啟原始 PDF。票券文字沿用當前主題色，支援玻璃與線框。
- 新增及編輯視窗與票券編輯列可調整附件範圍。支援雙指縮放、單指拖曳、原件縮圖定位、原比例／正方形、即時預覽及還原。PDF 每頁獨立設定。附件放大可在已設定範圍與原件之間切換，支援雙指縮放及拖曳。
- 每張票券以可選的 `attachmentRanges` 記錄正規化位置、縮放及比例。舊票券直接顯示原範圍。表單內的範圍在票券儲存時套用，取消不寫入。成功替換或移除附件時清除舊範圍。沿用既有圖片資料及 PDF IndexedDB，PDF 原件位元組保留。JSON 包含範圍資料與 PDF 參照，PDF 原始檔仍在 IndexedDB。
- 同步 `index.html` 與 `sw.js` 的資源版本。PDF.js 仍沿用 `4.10.38`，首次載入所需模組、版本固定的字型及 CMap 在成功取得後獨立快取。已快取的資源可離線使用，原生 PDF 預覽及完整 PDF 仍可作為分頁載入失敗時的入口。網站本身的離線安裝維持原來的五項資源。
- 使用合成圖片及真實雙頁 PDF，在 Edge 與桌面 WebKit 驗證新增／編輯、雙指及拖曳事件、原件切換、取消、刷新、逐頁儲存和離線還原。以 Edge 核對既有離線升級、回退、收據／GIF 位元組及主要互動。舊拆檔逐位元組檢查仍以歷史提交為基準，該檢查在本次修改前已與現行功能有差異。iPhone Safari 及加入主畫面實機仍待驗收。
