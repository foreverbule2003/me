# 更新日誌 (Changelog)

本專案的所有重大變更都將記錄在此文件中。

格式基於 [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)。

## [2.12.8] - 2026-12-01 (排程拖過中午不再誤報)

### 修正 (Fixed)

- **22:30 那班拖到隔天下午才跑，不再誤報「當天的檔還沒出」**: 2026-12-01 12:49 才跑的 11/30 22:30 那班，把「這一輪」算成 12/01、等不到 12/01 的檔而報失敗，但 11/30 的快照早由前一班寫進雲端。`tools/fetch-hot-cb.js` 的換日時間點從台北中午改成 17:30（櫃買當日檔約 17:20 出），出檔前跑都算前一個交易日。

## [2.12.7] - 2026-11-20 (快照已寫過就不再連櫃買)

### 修正 (Fixed)

- **前一班已寫入快照，後面的班次被櫃買擋不再報失敗**: 2026-11-20 06:20 跑的 22:30 那班被櫃買回 403,Telegram 報失敗，但 11/19 的快照早由前一班寫進雲端。`tools/fetch-hot-cb.js` 現在先查雲端有沒有這一輪的快照(`src/utils/hot-cb-cloud.js` 新增 `snapshotExists`),有就不連櫃買、以 0 結束。

## [2.12.6] - 2026-11-12 (櫃買擋連線時的處理)

### 修正 (Fixed)

- **櫃買回 403 不再誤報成「最近 10 天都抓不到報價檔」**: 2026-11-12 01:50 那次排程，櫃買對那台 GitHub 機器回 403，程式把它當成沒出檔、往前翻 10 天都被擋，Telegram 報「最近 10 天都抓不到櫃買可轉債報價檔」；之後兩次排程都正常抓到。`src/utils/cb-fetcher.js` 現在遇到 403 每 30 秒重試一次、最多 3 次，仍被擋就直接失敗，訊息寫明被櫃買擋。

## [2.12.5] - 2026-11-06 (停用計費後的失敗通知)

### 新增 (Added)

- **每日同步失敗發 Telegram**: `daily-hot-cb.yml`、`daily-cb-history.yml` 任何一步失敗時，最後一步發 Telegram 並附執行紀錄連結（repo secrets `TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`，沿用 second-brain 的 bot）。GCP 專案已停用計費、只用 Firestore 免費額度，額度用完不會收費，也不會有 Google 通知，改靠這個。

### 修正 (Fixed)

- **同步失敗不再顯示成功**: `tools/fetch-cb-history.js` 原本在 Firestore 額度用完或寫入失敗時只印警告、以 0 結束；`tools/fetch-hot-cb.js` 抓熱門榜失敗時改用假資料，也以 0 結束。現在兩者都以非 0 結束，讓 workflow 失敗。

### 已知問題

- `fetch-hot-cb.js` 抓熱門榜失敗時仍會把假資料寫進雲端：當天還沒有快照時，假資料會成為當天快照並被 `hot_cb_meta/latest` 指向（`src/utils/hot-cb-cloud.js:34-58`）。

### 文件 (Docs)

- `docs/gcp_billing_audit_20260428.md` 新增第 6 節：5～11 月費用、為什麼不用預算警報或支出上限、停用計費後的每日額度限制。
- `docs/FIREBASE_AUTH_SETUP.md` 補兩支 API 金鑰的用途與只放行的 5 支 API；漏勾 Token Service API 會讓已登入的使用者整個 Firestore 斷線。

---

## [2.12.4] - 2026-11-04 (對外部署安全檢查後修補)

### 安全性 (Security) 🔒

- **旅程共享勾選限定白名單**: `firestore.rules` 的 `trips/{tripId}/{kind}/{itemId}` 只收 `isKnownTrip` 列出的 5 個旅程，itemId 只收前端產生的 `food-a-b-c`、`shopping-a-b`、`wishlist-n`、`todo-n` 四種格式，讀、寫、刪都套用。原本匿名者可以用任意 tripId、itemId 無限建立文件，或刪除別人的勾選。線上既有的 54 筆勾選都符合新格式。規則要手動部署。
- **新旅程自動加白名單**: `tools/new-trip.js` 建旅程時把 tripId 加進 `isKnownTrip`，並提醒部署規則；新增 guard `tools/guard/check-firestore-trip-ids.mjs`（接進 `npm run guard`），旅程頁的 `TRIP_ID` 不在白名單就紅燈。
- **不再於執行期載入未鎖版本的第三方腳本**: `src/lib/firebase-client.mjs`（CB 戰情室、計算機）原本從 unpkg 載入未鎖版本的 `web-vitals`、從 gstatic 載入 Firebase SDK 10.7.1，改用 npm 套件打包。財務儀表板的 chart.js 改用 npm 套件。CB 計算機拿掉三個沒有作用的 CDN 腳本（溢價圖讀的 `window.CbPremiumHistoryChart` 本來就沒被載入）。
- **舊頁面 CDN 鎖版本加 SRI**: 宿霧、大阪兩頁的 React 18.3.1、Babel standalone 8.1.1，以及兩個 prototype 頁的 chart.js 4.6.1 鎖定確切版本並加 `integrity`；Tailwind Play CDN 鎖在 3.4.17（CDN 不帶 CORS 標頭，無法加 SRI）；Font Awesome 6.0.0（兩個 CB 頁與兩個 prototype 頁）加 `integrity`。

### 已知影響

- 新增或改名旅程沒有部署規則前，那一頁的收藏與購物勾選會寫入失敗。
- Tailwind Play CDN 與 Font Awesome CSS 尚未加 SRI。

---

## [2.12.3] - 2026-11-04 (安全性掃描後修補)

### 安全性 (Security) 🔒

- **Firestore 規則收緊**: `cb_history`（含 `records`）與 `journal_entries` 改成只有站主的 Firebase UID 能寫，原本前者任何人可寫、後者任何 Google 帳號登入即可寫；`system_logs` 關掉公開寫入；旅程頁的收藏、購物、待辦勾選仍開放匿名寫入，但只收 `timestamp`、`userId` 兩個欄位並限制長度。GitHub Actions 與每週 thefew 同步用 service account 寫入，不受影響。規則已手動部署。
- **套件升級**: `firebase` 13.2、`react-router-dom` 7.18.5、`puppeteer` 25、`vitest` 4.1.12；`package.json` 加 `overrides` 把 `@grpc/grpc-js` 拉到 ^1.14.7、`uuid` 拉到 ^11.1.1，`npm audit` 歸零。`firebase-admin` 留在 13：14 版拿掉了 `admin.firestore()`，同步腳本會壞。
- **GitHub Actions 收緊**: 三個 workflow 的 action 鎖定 commit SHA；預設權限只給 `contents: read`，Pages 寫入只開給部署那一步；checkout 不保留 token；每日同步改用 `npm ci`。

### 已知影響

- `npm run dev` 時「我的追蹤」不登入就寫不進去，要用 Google 登入。
- `tools/clean_auto_watchlist.mjs` 沒帶憑證直接打 REST API，會被新規則擋。

---

## [2.12.2] - 2026-11-04 (斜線指令與 skill 改成與 second-brain 共用)

### 變更 (Changed) 🔧

- **`/capture`、`/journal` 改成與 second-brain 共用的 skill**: 正本在 second-brain `.claude/shared-skills/`，symlink 進 `~/.claude/skills/`，本 repo 的兩支指令檔刪除。`TODO.md` 條目改用四格格式（標題／現況／下一步／紀錄），新條目插在區塊最上面，格式寫在 `TODO.md` 檔頭。
- **`/sync`、`/cleanup` 改成與 second-brain 共用的 skill**: 本 repo 兩支指令檔刪除，正本在 second-brain `.claude/shared-skills/`。`/sync` 不再順便 push，推出只走 `/commit`。另外 `repo-iterate`、`/restructure`（原本只在 second-brain）也改成共用，me 叫得到。
- **`/commit` 改成與 second-brain 共用的 skill**: 正本在 second-brain `.claude/shared-skills/commit/`（共通 `SKILL.md` + `references/me.md`），本 repo 的 `.claude/commands/commit.md` 只留指過去的薄殼與權限設定。步驟改用 §1–§6；紅燈改成「這次改壞的修好、改之前就壞的寫進摘要不擋」；比較頁定案即刪。批准問句與部署流程不變。
- **造字詞表改讀共用正本**: `.claude/hooks/coinage-list.mjs` 不再自帶詞表，改讀 second-brain `.claude/shared-data/coinage.json`（兩邊合併成 31 個詞，只在投資語境才算的 7 個標成 second-brain 專用，me 掃 24 個）；掃描範圍仍留在 me。second-brain 不在同一層時 hook 與 `check-smells.mjs` 會直接報錯。

---

## [2.12.1] - 2026-11-04 (UI 改進流程接上 /commit)

### 新增 (Added) 🚀

- **頁面設計規格 `docs/UI_SPEC.md`**: me 各頁共用的 UI 規則與改頁面時的檢查清單，`/site-ui-jud`、`/ui-draft` 都讀這份（兩支 skill 的正本在 second-brain `.claude/shared-skills/`）。
- **文件同步配對**: `check-doc-sync.mjs` 加一組：有比較頁（`draft/`）的頁面改了正式元件，就要動 `docs/UI_SPEC.md`，套用草稿後定下的做法才不會只留在程式裡。
- **README〈UI 改進流程〉**: 一張圖說明需求與挑問題兩條路共用比較頁，套用後的規則寫回 `UI_SPEC.md`。
- **`docs/SKILL_SSOT_AUDIT.md`**: 盤點 me 與 second-brain 的斜線指令與 skill，列出哪些該抽成兩邊共用的單一正本。

---

## [2.12.0] - 2026-11-04 (CB 戰情室：我的追蹤改版)

### 新增 (Added) 🚀

- **溢價率分段**: 狀態數字磚改成溢價 < 20%、20–50%、> 50%（門檻可調、存在本機）加「今天沒成交」；卡片左側色帶用同一套分段色，群組內依溢價率由低到高排。
- **工具列搜尋兼新增**: 拿掉左側欄，卡片吃滿寬；打完代號就跳到那一檔並閃框，被篩選藏住時先解除篩選；查無代號才出現分類下拉與「加入」。
- **更新時間**: 卡片與表格標出每檔資料的最後更新時間（今天只寫時間）。
- **盤中試算**: 分析抽屜的 CB 價、股價可直接改，溢價率即時重算，不存檔。
- **比較頁**: `tools/cb-war-room-draft.html`，左現行、右草稿，只在 dev server 開得到、不寫入資料。

### 修正 (Fixed) 🐛

- **卡片與分析抽屜價格不一致**: 抽屜改用與卡片同一套取價順序（熱門榜 > 每日同步 > 每週價）。

### 變更 (Changed) 🔧

- **開發模式免登入**: `npm run dev` 不用登入就看得到真資料；正式 build 照樣要登入。頭像按鈕看真正的 Google 登入狀態，已登入時點擊可登出。
- **`?tab=watchlist`**: 網址帶這個參數直接開「我的追蹤」。

---

## [2.11.1] - 2026-11-04 (首頁：ABAB 密技)

### 新增 (Added) 🚀

- **ABAB 密技（桌機）**: 1.5 秒內按 A B A B 直接跳到 CB 戰情室的「我的追蹤」；開啟動畫中按 B 可取消。

---

## [2.11.0] - 2026-11-03 (首頁：桌機改為橫式掌機)

### 新增 (Added) 🚀

- **橫式掌機外殼（桌機）**: 視窗寬 ≥ 1024px 時，首頁改為左右手把加中間螢幕的橫式掌機；手機版維持 GameBoy。外殼在 `index.html` 載入前就決定（`<html data-shell>`），跨過 1024px 會重新整理。
- **橫式主畫面**: 五個入口改成橫排大方塊，選中的方塊會決定背後柔光的顏色；下方圓鈕只放系統功能：聯絡我、操作說明、音效、經典模式。
- **經典模式**: 桌機可切回 GameBoy 外殼，選擇記在 `localStorage`，右上角「⇄ SWITCH MODE」切回。
- **鍵盤 A／B 鍵**: 按 A 等於確定、B 等於返回（輸入框中不觸發），手把上對應的按鈕會一起按下。

### 變更 (Changed) 🔧

- **子頁（桌機）**: About、Trips、Journal、Tools 在橫式外殼內改套系統頁樣式（淺灰底、清單列、青色選取框），頁內的 BACK 拿掉，統一用底部提示列的 B Back；手機版不變。
- **About**: 拿掉「AI 應用展示／台股分析自動化」區塊，只留自我介紹。

### 修正 (Fixed) 🐛

- **About 選到 BACK 按 A 卻跳到 Tools**: 隨上面的區塊一起移除。

---

## [2.10.2] - 2026-11-03 (/commit：同意 commit 即接著部署)

### 變更 (Changed) 🔧

- **`/commit` 確認問句**: 改為「要 commit 並部署嗎？（回「只 commit」就停在本地）」。回「go」「允許commit」「好」「可以」就 commit 並接著跑 `/deploy`；回「只 commit」不 push。原本「push 要另外問」推翻，由來記在 `docs/COMMIT_RATIONALE.md`。

---

## [2.10.1] - 2026-11-03 (CB 戰情室：市場熱門一鍵加入追蹤)

### 新增 (Added) 🚀

- **加入追蹤按鈕**: 市場熱門每列「操作」欄多一個星號，按了加到「未分類」；已追蹤顯示實心星號，未登入時改為跳出登入。

---

## [2.10.0] - 2026-11-03 (CB 戰情室「我的追蹤」改版：顏色只表達資料狀態、深色主題)

### 新增 (Added) 🚀

- **狀態數字磚**: 頂部顯示追蹤、折價、接近平價、今天沒成交的檔數，點一塊只看該狀態的標的。
- **追蹤卡片改版**: 溢價率為主數字，下方列 CB 與現股的價格和漲跌；讀主文件 `daily`（`watchRow.js` 統一換算）。
- **分組／表格切換**: 表格預設依溢價率由低到高，每欄可排序。
- **CB 價格區間**: 門檻在頁面上設定（預設 100／120），超出時卡片標示。
- **分類編輯**: 點分類名稱可改名（批次更新該分類所有標的）；篩選列「＋」可直接新增空分類（存在本機）。
- **深色主題**: 通用元件 `src/components/ThemeToggle.jsx` + `src/hooks/useTheme.js`，由 `<html class="dark">` 控制，預設跟系統。
- **開發用假資料**: dev server 網址加 `?mock` 不用登入即可看「我的追蹤」。

### 變更 (Changed) 🔧

- **Ventogrid 外觀**: 圓角磚塊版面（`public/css/cb-theme-vento.css`）。顏色只表達資料狀態：紅漲綠跌、折價萊姆、接近平價長春花、沒成交變淡；分類與選取狀態改為中性色。規則寫在 `src/pages/tools/cb-war-room/STYLE_GUIDE.md`。

### 修正 (Fixed) 🐛

- **追蹤卡溢價率永遠 0.0%**: 原本從熱門榜資料對代號取 `premium`，但熱門榜沒有這個欄位；改為由 `daily` 或價格計算，缺資料顯示「—」。
- **新增標的後分類被篩掉**: 新出現的分類現在會自動勾選。

---

## [2.9.0] - 2026-11-03 (CB 每日同步納入「我的追蹤」，主文件新增 `daily` 當日欄位)

### 新增 (Added) 🚀

- **每日同步納入追蹤標的**: `daily-cb-history.yml` 加上 `--watchlist`，收盤後除了熱門 Top 20，也抓 `cb_history` 中 `category` 非空的標的。
- **主文件 `daily` 欄位**: 每檔寫入當日 CB 收市價、漲跌、成交張數、是否成交、現股收盤與漲跌、轉換價與溢價率，與 `lastRecordDate` 同一次寫入。欄位規格見 `docs/CB_DATA_FLOW.md`。

### 修正 (Fixed) 🐛

- **上櫃現股價格抓不到**: TPEx 舊網址 `st43_result.php` 已 404，改用 `afterTrading/tradingStock`。
- **CB 收盤價取錯欄**: 原本存成當天最低價，改取收市價。11/03 之前的歷史紀錄未回補。
- **TPEx 連續查詢偶發失敗**: 加上重試。

---

## [2.8.2] - 2026-11-03 (CB 戰情室「我的追蹤」顯示名稱、拖拉換群組)

### 新增 (Added) 🚀

- **追蹤標的顯示名稱**: 代號後面接著顯示可轉債名稱（讀 `cb_history` 的 `name`）。
- **拖拉換群組**: 把標的拖到其他群組即更換分類（`useWatchlist` 新增 `moveCB`，只改 `category`）。用瀏覽器原生拖放，手機觸控不支援。

### 修正 (Fixed) 🐛

- **取消追蹤不再刪掉主文件**: 原本按「×」會 `deleteDoc` 整份 `cb_history/{代號}`，轉換價、價格與 `lastRecordDate` 一起消失，每週 thefew 同步也不會補回。改為只清掉 `category`（`firebase-client.mjs` 新增匯出 `deleteField`）。

---

## [2.8.1] - 2026-11-03 (/commit 流程：文件同步與壞味道改腳本檢查、確認點集中)

### 新增 (Added) 🚀

- **`scripts/check-doc-sync.mjs`**: `/commit` 步驟 5 與 `/doc-check` 先跑這支，判「改了 A 就該動 B」的配對（程式→CHANGELOG、CB 管線→CB_DATA_FLOW、npm scripts→README、入口頁增刪→SITEMAP、指令增刪→README、旅程 data.js→spec.md），沒印出「全過」那一行就算沒跑。參考 second-brain 的 `check_doc_sync.py`。
- **`scripts/check-smells.mjs`**: `/commit` 步驟 6 用它掃本次新增的行，判造字、主語是 AI、列出 ⚠️；冗餘、邏輯不通、幻覺仍由人判。參考 second-brain 的 `check_smells.py`。
- **`docs/COMMIT_RATIONALE.md`**: `/commit` 各步驟的由來從指令檔移到這裡，指令檔只留執行時會用到的判準。

### 變更 (Changed) 🔄

- **造字清單只存一份**: 抽到 `.claude/hooks/coinage-list.mjs`，寫檔時的 hook 與 `check-smells.mjs` 都讀它，不再兩處同步。
- **`/commit` 的 `git add` 改為點名檔案**: 不再用 `git add .`／`git add -A`，避免把工作區不相關的改動帶進去。
- **`/commit` 必須停下來的點集中成一節，並附 diff 摘要格式**: 拿掉「使用者已在本次對話明確授權直接提交」的例外；描述之後流程的話（「等推上去以後…」）不算批准。

---

## [2.8.0] - 2026-11-03 (CB 資料流程改版：停用 XQ DDE，改為每週 thefew 同步)

### 新增 (Added) 🚀

- **每週 thefew 同步**: Claude 排程任務 `weekly-thefew-cb-sync` 每週一 09:00 用已登入的 Chrome 抓 thefew 可轉債列表，寫入 `cb_history` 主文件的轉換價、CB 收盤價、股票收盤價與 `priceDate`。新增 `tools/thefew-extract.js`（列表頁解析）與 `tools/sync-thefew-cb.js`（寫入，預設 dry-run）。
- **寫入防呆**: 解析少於 300 筆整批不寫；轉換價單檔變動超過 30% 不寫並列出；寫入前舊值備份到 `tools/.backups/`（已 gitignore）。
- **計算機顯示價格日期**: 選標的後顯示「價格日期」，提醒價格為每週更新、可手動修改。
- **`fetch-cb-history.js --hot`**: 只跑最新熱門榜（`hot_cb_snapshots`）上的標的。

### 變更 (Changed) 🔄

- **`daily-cb-history.yml` 改為 `--hot`**: 每日歷史同步只跑熱門榜 Top 20，不再每天跑全部 CB。

### 移除 (Removed) 🗑️

- **Windows XQ DDE 軌停用**: XQ 回傳的轉換價與股價會被截掉一位數（例：家登五轉換價 488.9 存成 48、群聯股價 1875 存成 184），寫壞上百檔。`xq_bridge.py`、`fetch-hot-cb-dde.py`、`CB_Sync_Master.bat`、`Daily_Hot_CB_Sync.bat`、`setup_scheduler.ps1`、Excel／CSV 匯入匯出腳本與 `tools/lib/` 移到 `tools/archive/deprecated/xq-dde/`；移除 `npm run sync-cb`、`npm run sync:dde`。ADR-007（`docs/adr_cb_maintenance_pipeline.md`）標為已推翻。

### 修正 (Fixed) 🐛

- **Firestore `cb_history` 資料修正**: 以 thefew 目前轉換價更新 279 檔、以證交所／櫃買中心收盤價更新股價，溢價率異常（低於 -15% 或高於 +300%）的標的從 131 檔降到 18 檔。

---

## [2.7.17] - 2026-10-27 (財務儀表板加入 2026 上半年與自動計算)

### 新增 (Added) 🚀

- **2026 Q1、Q2 數據**: 依上市母公司季報附註補入；尚未公告的季度填 `null`，表格顯示「–」、圖表斷點。
- **切換鈕**: 各季比較圖可切換折線／長條，營運成果圖可切換年度／季度，數據表的小字可切換 YoY／QoQ。
- **觀察改成小長條圖**: 每則一張小圖配一句說明，新增近四季滾動（TTM）營收、淨利、淨利率三則。

### 變更 (Changed) 🔄

- **`data.js` 只需維護季度與全年數字**: YoY/QoQ、KPI 卡、表頭期間與觀察小圖改由數字推導，不再手填；觀察的標題與說明仍手寫。
- **`RevenueChart` / `ProfitChart` 合併為 `QuarterChart`**: 營收與淨利共用同一個元件。
- **數據表改為年度為列、季度為欄**: 新增年度只多一列，年度欄在窄畫面固定。
- **營運成果圖拿掉淨利率軸**: 淨利率改寫在年份下方（年度）或滑鼠提示（季度）。

---

## [2.7.16] - 2026-10-27 (財務儀表板改版)

### 變更 (Changed) 🔄

- **財務儀表板（`tools/some-company.html`）改為 Swiss+Minimal 風格**: 風格取自 second-brain 的 UI Room（Swiss 的網格與粗黑數字，加上 Minimal 的留白、細線與單一紅色強調）。樣式集中到 `src/pages/tools/some-company/some-company.css`，圖表配色由新增的 `chartTheme.js` 讀同一組 CSS 變數，不再分散在各元件的 Tailwind class。
- **漲跌顏色統一為漲紅跌綠**: 原本 KPI 卡漲紅、表格漲綠跌紅，前後不一致；虧損數字以括號加綠色表示。
- **數據表**: 拿掉多色底與藍紫淨利率列，改為細線表格；窄畫面在表格內橫向捲動，不會把整頁撐寬。
- 資料（`data.js`）沒有變動。

---

## [2.7.15] - 2026-10-27 (本機不註冊 Service Worker)

### 修正 (Fixed) 🐛

- **`index.html` 在 localhost 不註冊 `sw.js`**: SW 對 `.js`/`.css` 走快取優先，本機開發時會把 Vite 的原始碼模組（例如 `src/lib/firebase.js`）存起來，改完程式後新舊模組混用，首頁選單可能整片空白。現在本機不註冊，之前註冊過的會自動解除、清快取並重新載入一次；正式站不受影響。

---

## [2.7.14] - 2026-10-17 (旅程花費記帳檔)

### 新增 (Added) 🚀

- **`trips/{trip}/expenses.md`**: 每趟旅程的實際花費記帳，手寫，是 `data.js` 的 `expenseData` 的來源草稿；欄位與七種分類對應花費頁。不併進 `spec.md`，因為 `spec.md` 每次同步會整份重寫。流程與對照表見 `trips/TRIP_STYLE_GUIDE.md` §1.2。
  - `tools/new-trip.js` 建立新旅程時自動產生空白 `expenses.md`
  - 2026 沖繩：建立空白架構，待填
  - 2026 東京：由 `data.js` 反向整理出 93 筆對照版，核對發現 `grandTotal` 手填值與明細不符（飲食、伴手禮兩類，日圓合計差 ¥5），記於該檔待確認事項，`data.js` 未改

### 變更 (Changed) 🔄

- **`.agent/workflows/new-trip.md` 與 `trips/TRIP_STYLE_GUIDE.md` 對齊實際行為**: 規劃行程改寫在 `data.js`（原寫「編輯 spec.md」，與 spec 自動生成相矛盾）；補上建立腳本的四個提問、完整產出清單、需手動更新 `docs/SITEMAP.md` 與 `CHANGELOG.md`、部署步驟；註明目前只支援日本行程（幣別只有日圓／台幣、頁首標籤寫死 `JP`）。
- **建立腳本產生的初始 `spec.md`** 開頭改為警告：首次同步會整份覆蓋，勿手寫。

---

## [2.7.13] - 2026-10-08 (行程研究頁)

### 新增 (Added) 🚀

- **`trips/research/`**: 還沒成行的行程研究，一個 slug 一個資料夾（`note.md` 筆記 + `index.html` 靜態單頁），不走 React 旅程模板。慣例見 `trips/TRIP_STYLE_GUIDE.md` §1.3。
- **想去 · 葡萄牙北到南**（`trips/research/portugal-north-to-south/`）: 由 YouTube 影片整理的波多到薩格里什一週路線；已接進 `vite.config.js` 入口與旅程列表。

---

## [2.7.12] - 2026-10-08 (CB 歷史同步只寫新日期)

### 變更 (Changed) 🔄

- **`tools/fetch-cb-history.js --smart --sync` 只寫雲端最後一筆之後的日期**: CI runner 沒有本地 JSON，原本每檔都被當成新標的回補 6 個月並整批重寫 Firestore。現在先讀 `cb_history/{code}` 主文件的 `lastRecordDate`，從該月抓起、只寫 `date >= lastRecordDate` 的 records，寫完回填 `lastRecordDate`；雲端沒有的檔（且沒在指令列指名）直接跳過。細節見 `docs/CB_DATA_FLOW.md`。

---

## [2.7.11] - 2026-09-16 (孤兒腳本 guard)

### 新增 (Added) 🚀

- **`tools/guard/check-orphan-scripts.mjs`（已接進 `npm run guard`，第四支）**: 掃 `scripts/` 底下有沒有「沒有執行入口」的腳本。2.7.9 那條教訓留下的追蹤項——`test-calculator-core.mjs` 的 import 壞了兩個月沒人發現，不是沒人看，而是它沒接進任何 npm script、workflow 或程式碼 import，CI 照不到、人也不會手動跑。
  - 入口指 `package.json` 的 scripts、GitHub workflow、程式碼 import、`.claude/commands` 或 `.agent/workflows` 的步驟；**`CHANGELOG.md`、`tasks/lessons.md` 這類歷史記述不算**——「被談論過」不等於「跑得到」，放寬這條這支就驗不出東西
  - 要留著手動用的腳本走 `ALLOWED_ORPHANS` 並寫明用途
- **`npm run test:calc`**: `scripts/test-calculator-core.mjs`（CB 計算核心的 golden sample 驗證）接上執行入口，從此壞了會被發現。

### 移除 (Removed) 🗑️

- **`scripts/test-placeholder.js`**: 檔案自述是「在有完整測試套件前建立 `npm test` 流程用、之後會被 Vitest 取代」的佔位，vitest 早已是現行 `npm test`，2026-01-07 後未再變動。
- **`scripts/verify-chart-fix.js`**: 目標 URL 指向 `tools/archive/cb-calculator-standalone.html`，該檔已不存在，這支跑起來必然失敗；同類瀏覽器測試由 `tests/` 的 Playwright 承擔。`puppeteer` 依賴保留——CB 抓取工具（`src/utils/cb-fetcher.js` 等四處）仍在用。

### 修復 (Fixed) 🔧

- **`check-orphan-scripts.mjs` 第一版會漏報自己註解舉過的例子**: 註解裡拿 `test-calculator-core.mjs` 當說明案例，掃描時該檔案本身也在搜尋範圍內，於是被舉例的腳本因為「在說明文字裡出現過」而判定為有引用——該報時不報。已排除本檔。

---

## [2.7.10] - 2026-09-16 (commit 確認問句改為不會誤讀的寫法)

### 變更 (Changed) 🔄

- **`/commit` 步驟 8 的確認問句**: 由「要提交嗎？」改為固定寫法 `要 commit 嗎？（只寫本地，不 push）`。中文的「提交」同時可讀成「送出去給別人」，2026-09-16 造成過一次混淆——分不清停在本地還是會推到遠端。這一問從頭到尾只涵蓋 `git commit`，push 是 `/deploy` 的事、另一次確認。2.7.4 寫的「批准必須是對『要提交嗎』這一問的回應」隨之改為「要 commit 嗎」。

---

## [2.7.9] - 2026-09-16 (CB 計算核心去重)

### 重構 (Refactored) 🧹

- **CB 計算核心統一為 `src/lib/cb-logic.mjs`**（實作於 2026-07-07 的 `0cd7e58`，在 worktree 分支上擱置兩個月，2026-09-16 併入主線）: 歷史演進留下三份 `CbCalculatorCore`（`src/lib/cb-logic.mjs`、`src/lib/cb_logic.mjs`、`tools/components/CbCalculatorCore.mjs`）。以 live React app（`useCalculator.js`、`AnalysisDrawer.jsx`）實際使用的 class 版 `cb-logic.mjs` 為現行權威，移除另外兩份舊版及 `cb_logic.test.mjs`；舊測試獨有的覆蓋案例（每張股數、志聖三 golden sample、價內外判定）移植至 `cb-logic.test.mjs`。

### 修復 (Fixed) 🔧

- **`scripts/test-calculator-core.mjs` 壞損 import**: 原 import `../components/CbCalculatorCore.mjs` 指向不存在的根目錄路徑（腳本無法執行），改接 `src/lib/cb-logic.mjs` 並對齊 class API 簽名。
- **`test:unit` script 指向舊檔**: `package.json` 的 `test:unit` 由已刪除的 `cb_logic.test.mjs` 改指 `src/lib/cb-logic.test.mjs`。

---

## [2.7.8] - 2026-09-16 (開工同步檢查擴及整個 session)

### 新增 (Added) 🚀

- **`tools/guard/check-remote-sync.mjs` + `npm run sync-check`**: 檢查本地是否落後遠端，並在落後時一併列出本 repo 的其他 git worktree。2.7.2 把這個檢查做進 `npm run new-trip`，但那只涵蓋「建立新旅程」這一個動作——2026-09-16 開工時本地落後 3 個 commit、`/deploy` 才撞上五處衝突，而那輪根本沒建新旅程，檢查一次都沒跑到。
- **Claude Code 的 SessionStart hook**: `.claude/settings.json` 新增，每次開 session 自動跑上述檢查（只報告不擋——離線、無 remote、不在 repo 時一律放行，妨礙日常的檢查會被學會略過）。
- **`/deploy` 前置檢查補上同步確認**: 落後時先 `git pull --rebase`、重跑 guard 與 test 綠燈，再回到推送這一步。

### 變更 (Changed) 🔄

- **`tools/new-trip.js` 改為呼叫共用模組**（`--strict`，落後即中止），原本那份 55 行的重複實作移除。同一個檢查不留兩份，否則改了一邊另一邊照舊。
- **`README.md` / `CONTRIBUTING.md`**: 補上 `npm run sync-check` 與開工儀式說明。
- **`docs/REFACTOR_GUARD.md` §4**: 補上這支，並說明它為何不掛在 `npm run guard` 上——它管的是開工前、不是提交前。

---

## [2.7.7] - 2026-09-16 (GitHub Actions 升版)

### 變更 (Changed) 🔄

- **三個 workflow 的 action 全面升到目前的最新 major**: `2.7.6` 的部署 run 帶著「Node.js 20 is deprecated，以下 action 被強制跑在 Node.js 24 上」的警告。`deploy.yml` 的 `checkout@v4`→`v7`、`setup-node@v4`→`v7`、`configure-pages@v4`→`v6`、`upload-pages-artifact@v3`→`v5`、`deploy-pages@v4`→`v5`；`daily-hot-cb.yml` 與 `daily-cb-history.yml` 的 `checkout` / `setup-node` 同步。各版本取自 `gh api repos/<action>/releases/latest`，不是一律 v5。
  - `setup-node` 的 `node-version: "20"` 未動——那是 build 用的 Node，與警告所指的 action 執行環境無關。Node 20 已進入維護末期，要升是另一件事，需先確認 build 與 vitest 在新版下的行為。

---

## [2.7.6] - 2026-09-16 (旅程欄位契約 guard)

### 新增 (Added) 🚀

- **`tools/guard/check-trip-schema.mjs`（已接進 `npm run guard`）**: 比對各旅程 `data.js` 實際用到的欄位與 `data.template.js` 的欄位契約，某欄位在 2 個以上旅程出現、模板卻沒有時紅燈。「`data.js` 先長欄位、模板事後才追」已兩次讓產生腳本印出 `undefined`（2.7.0 的 `origin`/`destination`、2.7.5 的 `baggage`；2.7.1 的 `nameJp` 則是腳本內插未防護，機制不同但同屬 `undefined` 家族），都是靠肉眼在產出物裡發現。與 2.7.2 把 `git fetch` 檢查做進 `npm run new-trip` 同一種解法：靠人記得回頭補檔的規則寫進文件都會失效。
  - 只監看兩支產生腳本會讀的 9 個 export；模板以註解示範的選填欄位（`// transport: { … }`）也算已列出契約
  - 例外走腳本內的 `ALLOWED_MISSING`；`VERBOSE=1` 可列出「只有單一旅程使用」的欄位
  - 判準與侷限見 `docs/REFACTOR_GUARD.md` §4

### 修復 (Fixed) 🔧

- **模板三處漏列欄位**（guard 首跑抓出）: `foodData` 的 `recommended`、`shoppingData.wishlist` 的 `category` 與 `shop`，皆已有 2 個以上旅程在用。
- **模板的 `wishlist` 只有空陣列、沒有元素欄位示範**: `ShoppingSection` 實際渲染的是 `wishlist` 而非 `categories`（2.7.1 曾因 `docs/COMPONENTS.md` 寫反而照著填出整片空白），但模板只在 `categories` 底下示範商品欄位。已補上 `wishlist` 的註解示範。
- **`.claude/commands/commit.md` 步驟 3 的 guard 說明未含第三支**: 原本只寫「路徑違規、React 入口接線」，已補上「旅程欄位契約」。
- **`docs/REFACTOR_GUARD.md` §4 標題仍寫「（即將實作）」**: 兩支 guard 早已實作並列為綠燈基準（2026-07-06）。已移除過期標註並補上第三支的說明。

---

## [2.7.5] - 2026-09-16 (沖繩電子書校正補記與模板欄位契約)

### 變更 (Changed) 🔄

- **`2026-okinawa` 依旅行社電子書全面校正**（實作於 2026-09-11 的 `3bf37b1`，本次補記）: 旅行社發布的行程電子書（第一梯 10/02 出發版）與網站原資料的每日順序不同——瀨長島移到 Day 1、Junglia 移到 Day 3（新增 B 行程自由活動 ¥1,000 代金）、古宇利／美麗海移到 Day 4、半潛水艇與海葡萄農場移到 Day 5，各日餐食隨之對調。另補上 09:00 第一航廈集合、T1 航廈、託運 23kg／手提 7kg，飯店最近車站更正為縣廳前站（步行約 7 分），新增 Day 2 那霸景點，美食分類拆成 Day 1/4/5 讓行程卡的美食按鈕能正確跳轉。已重生 `spec.md`。（原 commit 另重生了 `master_guide.html` 並將 `sw.js` 快取升版 v2，這兩項已被 2.7.3 推翻——小書改由 build 產生、不再進 Git，sw 改 Network First 後內容更新也不需遞增 `CACHE_NAME`。）

### 新增 (Added) 🚀

- **`trips/2026-okinawa/trip_notes.md`**: 2.7.1 為 2024-tokyo-disney 立下的 `trip_notes.md` 慣例，沖繩這份漏了。電子書出處、與網站原資料的逐項落差、Day 3 A/B 二擇一行程與 ¥1,000 代金、刻意不收錄的分房表姓名與領隊電話，原本只活在 commit message 裡，現已寫成檔案。
- **`trips/TRIP_STYLE_GUIDE.md` 新增 §1.2 旅程文件檔**: 明確區分 `spec.md`（自動生成、勿手改）與 `trip_notes.md`（手寫、放 `data.js` 承載不了的來源資訊）的職責，並載明「資料來自旅行社外部來源時一律要建 `trip_notes.md`」與個資處理原則。
- **`CONTRIBUTING.md` 新增旅程段落補上指向**: 建立旅程時就看得到 `trip_notes.md` 這條慣例，不必先讀完風格指南才知道。

### 修復 (Fixed) 🔧

- **`data.template.js` 的 `flightData` 缺 `baggage` 欄位**: `scripts/generate-travel-pdf.mjs` 早已直接讀 `flightData.{outbound,inbound}.baggage`，但模板從未列出此欄位——照模板建立的新旅程，離線小書航班卡會印出 `undefined`（2.7.3 起小書由 build 產生，這個 `undefined` 會直接出現在線上版）。此為 2.7.0／2.7.1 修過兩輪的同類問題第三次現身（前兩次是 `nameJp` 與 `origin`/`destination`）。已補進模板並標為 (Optional)。
- **`generate-travel-pdf.mjs` 航班備註區裸接字串**: `baggage` 與 `note` 任一缺值就印 `undefined` 或多餘的 `<br>`。改為兩者過濾後再以 `<br>` 串接，缺值時整行省略。

---

## [2.7.4] - 2026-09-16 (commit 流程補三道防線)

### 新增 (Added) 🚀

- **`/commit` 步驟 0「規則寫回」**: 這一輪在對話裡談定的規則，要寫回定義它的那份檔（指令改 `.claude/commands/`、模板慣例改 `trips/TRIP_STYLE_GUIDE.md`、guard 判準改 `docs/REFACTOR_GUARD.md`、開發流程改 `CONTRIBUTING.md`），不是只改結果。只改結果不改規則，下次跑那支指令會照舊規則長回來。
- **`/commit` 步驟 6「壞味道掃描」**: 每次 commit 只掃本次 diff 新增的行，六格（AI 造字、冗餘、邏輯不通、幻覺、主語是 AI、過期的警語），並強制輸出一行掃描結果——沒有那一行等於沒跑這一步。
- **`.claude/hooks/check-ai-coinage.mjs` + `.claude/settings.json`**: PostToolUse hook，Write/Edit 寫進 `docs/`、`knowledge/`、`teaching/`、`tasks/`、`trips/`、`.claude/commands/`、`.agent/` 與根目錄四份 `.md` 時當場掃 AI 自造詞並擋下。引用原話（含「」）、引言行、程式碼區塊、清單本身這四種情形放行，避免誤報而讓這道檢查被學會忽略。
- **`scripts/sync-memory-backup.mjs` + `/commit` 步驟 7**: 把 Claude Code 的 auto-memory（`~/.claude/projects/.../memory/`，在 repo 外、不受版控、機器一清就沒）單向鏡像進 `.claude/memory-backup/` 隨 commit 保存。找不到來源或來源沒有任何 `.md` 時中止且不刪備份，防「來源路徑錯了就把整份快照清空」。只鏡像、不 commit。

### 變更 (Changed) 🔄

- **`/commit` 步驟重編為 0–10**，並在步驟 8 補兩條批准條款：批准必須是對「要提交嗎」這一問的回應，別的問題上回的「好／對」不算；`/commit` 是流程入口不是提交批准（打這個字時 diff 摘要還不存在）。
- **`.agent/workflows/commit.md` 改為一行指路**: 該檔是指令集遷進 `.claude/commands/` 前的舊版設計，還在教 `git add .`，也沒有 guard/test 綠燈、壞味道掃描、記憶備份這三道。同一個流程存兩份檔就是下次照舊規則長回來的來源，故留指路而非刪檔，舊全文見 git 歷史。
- 以上四項移植自 second-brain 的 `/commit` 與 `check_ai_coinage.py`，改寫為本 repo 的 Node 環境與目錄結構。

---

## [2.7.3] - 2026-09-11 (離線旅遊小書上線)

### 修正 (Fixed) 🐛

- **線上版離線小書 404**: `trips/{trip}/master_guide.html`、`manifest.json`、`sw.js` 從未進過 `dist/`——`trips/` 不在 `public/`，Vite 只輸出 `rollupOptions.input` 的 `index.html`，線上這三個路徑一律回 404 頁，TRIP_STYLE_GUIDE 描述的 PWA 離線備援實際上不存在。新增 `vite.config.js` 的 `trip-offline-book` plugin：含 `sw.js` 的旅程，build 時原樣輸出 `sw.js`/`manifest.json`，並由 data.js 當場產生 `master_guide.html`。
- **旅程 sw 從未被註冊**: 全站沒有任何頁面註冊 `trips/{trip}/sw.js`、也沒有頁面引用其 manifest。改由產生器在 master_guide.html 的 `<head>` 加入 `<link rel="manifest">` 與 sw 註冊，scope 限縮為 `./master_guide.html`，避免同目錄的 React 行程頁被接管而卡在舊版。
- **Service Worker 互相清快取**: Cache Storage 全站共用，但根 sw 與旅程 sw 的 activate 都會刪除「名稱不等於自己」的所有快取——任一方更新就會清掉對方的離線資料。改為只清自己前綴（`timboy-cache-`、`{trip}-trip-`）的舊版。
- **離線小書封面寫死東京**: 產生器的 `<title>`、封面標題與日期寫死「2026 東京 8日旅 / 6/17~6/24」，其他旅程的小書全都掛著東京封面。改由 `tripMeta` 與航班日期產生。

### 變更 (Changed) 🔄

- **旅程 sw 改 Network First**: 小書每次部署都會重新產生，原本的 Cache First 需要手動遞增 `CACHE_NAME` 才會更新；改為連線時取最新版並更新快取，斷網才讀快取（含忽略 query string 的 fallback）。`tools/new-trip.js` 的 sw 模板同步更新。
- **`master_guide.html` 不再進 Git**: 既然由 build 產生，移除已追蹤的 `trips/2026-okinawa/master_guide.html` 並列入 `.gitignore`，與 TRIP_STYLE_GUIDE 原本「不進 Git」的描述一致。`scripts/generate-travel-pdf.mjs` 改為匯出 `renderMasterGuide(tripId)`，CLI 用法不變。
- **`trips/TRIP_STYLE_GUIDE.md` §1.1**: 改寫部署機制、sw 分工與快取前綴規則。

---

## [2.7.2] - 2026-09-06 (new-trip 開工同步檢查)

### 新增 (Added) 🚀

- **`npm run new-trip` 執行前自動檢查遠端同步**: 先跑 `git fetch`，`behind > 0` 時中止並提示 `git pull --rebase`。建立新旅程必然改動 `vite.config.js` 的 `rollupOptions.input` 與 `src/views/TripsView.jsx` 的 `menuItems` 這兩個全域註冊點，分歧開工時兩台機器會在同幾行撞出「各插一行」型的合併衝突——2026-09-06 一天內連續發生兩次（2024-kyoto、2024-tokyo-disney），且第二次是在教訓已寫進 `tasks/lessons.md` 之後。靠人記得讀文件已證明失效，故把檢查落到工具裡。
  - 離線或無 remote 時只警告不擋，不影響離線工作
  - 確定要在落後狀態下建立：`SKIP_SYNC_CHECK=1 npm run new-trip`

### 變更 (Changed) 🔄

- **`README.md` / `CONTRIBUTING.md` / `trips/TRIP_STYLE_GUIDE.md`**: 補記上述檢查行為與被擋下時的處理方式。

---

## [2.7.1] - 2026-09-06 (2024 東京迪士尼回顧行程)

### 新增 (Added) 🚀

- **2024 東京迪士尼五日行程頁 (`trips/2024-tokyo-disney/`)**: 第二個「回顧型」旅程頁，沿用 2.7.0（2024-kyoto）建立的回顧型慣例。與京都不同的是資料源為**旅行社行程表 PDF + 紙本收據**而非 Google Maps 時間軸：2024/09/25~09/29 第四梯、桃園出發、Day 2 走迪士尼 A 路線，八頁籤完整。
- **收據記帳 (`expenses.csv` + 花費頁)**: 判讀紙本收據 20 張建立逐筆明細（¥65,506），花費頁只計當地自費；團費 NT$64,800 記在 `budgetData`，若併入記帳會佔去 81% 而壓垮其他分類的圓餅圖比例。
- **`trip_notes.md` 慣例**: 存放 `data.js` 承載不了、但不該遺失的資訊——原始行程表出處、旅行社報價條件（團費級距、加價選項、費用包含與不含）、未採用的班次與路線、實際走法與行程表的落差。與自動生成的 `spec.md` 互補，補上 2024-kyoto 未涵蓋的「來源與實況」面向。
- **`ShoppingSection` 新增 `dayLabel` prop**: 標題日期徽章原本寫死 `"Day 1-8"`（為 2026-tokyo 而寫），非 8 天的旅程一律顯示錯誤天數。改為可傳入，預設值不變、既有旅程行為不受影響。

### 變更 (Changed) 🔄

- **`.gitignore` 新增 `trips/*/source_*.pdf`**: 旅行社原始行程表含業務聯絡個資（姓名、手機、Line ID、Email），本 repo 為公開 repo，原始檔只留本機，內容已整理進 `spec.md` 與 `trip_notes.md`。已檢查 `trips/2026-tokyo/` 既有三份 PDF 皆為自動產生的行程小書，無第三方個資。
- **回顧型旅程的 badge 標註**: 沿用 2024-kyoto 的 `· 回顧` 後綴（`JP · TYO · 2024 · 5D · 回顧`），讓回顧型與規劃型在 Header 上一眼可辨。

### 修復 (Fixed) 🔧

- **`docs/COMPONENTS.md` 的 `ShoppingSection` 文件與實作不符**: 文件寫 `categories` 是資料來源，實際上元件只渲染 `wishlist`，照文件填資料會得到整片空白的購物頁——本次即照文件填而踩中。已更正並補上常見錯誤提示。
- **待辦事項空區塊仍渲染**: `todoData` 為空陣列時仍顯示空的「待辦事項」卡片（`weatherData`、`stationMapping` 本來就有長度守衛，獨缺這個），於 2024-tokyo-disney 的 `App.jsx` 補上。
- **`sync-travel-spec.mjs` 購物章節的 `nameJp` 未防護**: 2.7.0 修掉三處未防護的字串內插，購物段的 `${item.nameJp}` 是漏網的第四處。既有三份 spec 剛好每筆商品都有日文名才沒觸發，本旅程有 5 筆無日文名的商品（UNIQLO 三件組、Chromecast、吹風機、迪士尼鑰匙圈、LAWSON 零食）當場印出 `(undefined)`。已比照辦理：缺值時省略括號。
- **`recommendedRoutes` 補上 `origin` / `destination` / `type`**: 本旅程 `data.js` 是在 2.7.0 的模板契約更新前寫的，缺這三個欄位而印出 `(undefined ➔ undefined)`。補齊後重生 spec.md，`undefined` 歸零。

---

## [2.7.0] - 2026-09-06 (2024 京都回顧行程)

### 新增 (Added) 🚀

- **2024 京都・嵐山・宇治 8日旅 (`trips/2024-kyoto/`)**: 本站第一個「回顧型」旅程頁面，資料全數由 Google Maps 時間軸截圖（2024/03/09-03/16）與訂位紀錄還原，而非事前規劃稿。以 Trip Scaffold v4.0 產生，8 頁籤架構完整，含 40 個實際造訪點、4 間住宿、8 段每日交通路線與 3 階段分段（京都東山 / 嵐山 / 採買返程）。

### 變更 (Changed) 🔄

- **回顧型旅程的資料原則**: `data.js` 僅記錄時間軸實際存在的資訊；缺漏處（房價、消費金額、被截圖裁切的行程段）明確標註「時間軸未記錄」而不以推測填補，`todoData` 改作資料補完清單使用。
- **行程頁只保留造訪點**: 純移動段（僅有距離與耗時、無具名地點者）一律不進 `itineraryData`，其交通資訊改併入抵達點的 `subText` 與 `transport`，逐段距離時間則完整保存於交通頁籤的 `recommendedRoutes`。
- **`recommendedRoutes` 補上 `origin` / `destination`**: `scripts/sync-travel-spec.mjs` 產生交通章節時需要這兩個欄位，缺少時 spec.md 會印出 `(undefined ➔ undefined)`。2024-kyoto 已補齊。

### 移除 (Removed) 🗑️

- **SPA 遷移遺留的三個孤兒入口**: `src/pages/about/main.jsx`、`src/pages/tools/main.jsx`、`src/pages/trips/main.jsx` 自 `ae64e68` 改為 SPA 後就沒有任何 HTML 入口或 `vite.config.js` 設定引用，屬純死碼；`src/pages/trips/main.jsx` 的選單甚至還列著不存在的 2026-hokkaido。`src/pages/tools/` 底下的 cb-calculator / cb-war-room / some-company 仍是活的獨立入口，未受影響。

### 修復 (Fixed) 🐛

- **`sync-travel-spec.mjs` 產出 `undefined` 字串**: 三處字串內插未防未定義值，且壞法是「產出看起來正常的檔案」而非拋錯，2026-tokyo 的 spec.md 因此帶著 3 個 `undefined` 存活數月。修正內容：(1) `origin` / `destination` 補上 `options[0]` 回退，與既有的 `steps` 回退對齊；(2) 起訖點兩者皆缺時整段省略而非印出 `(undefined ➔ undefined)`；(3) `act.transport.station` 缺值時省略括號。修正後重生 2026-tokyo 與 2024-kyoto 兩份 spec.md，`undefined` 歸零。
- **`data.template.js` 補齊 `recommendedRoutes` 欄位契約**: 模板原本沒列 `origin` / `destination` / `type`，照模板填的旅程必然踩到上述問題；並註明多方案路線時起訖點改放在各 `option` 內。
- **2026-tokyo Day 5 多方案路線**: 三個方案（輕井澤 / 高崎 / 草津溫泉）補上 `origin` / `destination`。
- **2026-okinawa Day 2 路線**: 同樣缺 `origin` / `destination`（該旅程建立時模板尚未列出此欄位），補齊後重生 spec.md。至此三份自動同步的 spec 皆無 `undefined`。
- **文件中的路由路徑全面對齊現況**: 主站是 `HashRouter`（GitHub Pages 不支援 SPA rewrite），about / trips / tools / journal 的網址是 `/#/xxx`，但 `docs/SITEMAP.md`、`docs/FEATURES.md`、`docs/COMPONENTS.md`、`README.md` 仍停留在 SPA 遷移前的世界，把它們寫成 `/trips/`、`about.html`、`trips/index.html` 等實體路徑——這些檔案早在 `ae64e68` 遷移時就已刪除，實測 `/me/trips/`、`/me/about/`、`/me/tools/`、`/me/journal/` 線上全為 404。另修正 `docs/FEATURES.md` 列出不存在的 `2026-hokkaido/` 目錄、並補上 `2026-okinawa/`。

---

## [2.6.1] - 2026-08-29 (Repo 架構總覽圖)

### 新增 (Added) 🚀

- **Repo 全貌架構圖規格 (`docs/diagrams/repo-overview.architecture.json`)**: 以 archify skill 描述的全 repo 架構，涵蓋三條主線——建構部署（開發機 → Vite 多入口 → deploy.yml → GitHub Pages）、前端執行期（靜態頁 → Firestore，Firebase Auth 守 Journal）、CB 資料雙軌（Actions 雲端軌 + Windows XQ DDE 本地軌 → Firestore）。含 3 組 Guided View 定義，source 參照釘在 commit `5c871f6`。渲染出的互動式 HTML 屬可再生產物，不進版控。

### 變更 (Changed) 🔄

- **README 新增「架構總覽圖」章節**: 說明圖分三條主線（建構部署、前端執行期、CB 資料雙軌）、如何開啟、以及「規格進版控、HTML 可再生」的策略與重生指令。
- **`.gitignore` archify 規則收斂**: 改為只讓規格 JSON 進版控，忽略 `docs/diagrams/*.html` 與 `*.png`，並在註解內附上重生圖表的 `archify deliver` 指令。
---

## [2.6.0] - 2026-07-06 (Trip Scaffold v4.0 & /commit Workflow)

### 新增 (Added) 🚀

- **旅遊 Scaffold v4.0 (`tools/new-trip.js`)**: 依 2026-tokyo 最終架構全面改寫。新旅程改為複製 `src/pages/trips/template/` 產生，目錄命名統一為 `{year}-{location}`，並自動產生 PWA 離線小書檔案（`manifest.json` + `sw.js`）、可同步的 `spec.md`，且自動註冊 `vite.config.js` 入口點。
- **ExpenseSection 模板元件**: 將東京行程的雙幣（JPY/TWD）實際記帳總覽（圓餅圖 + 分類明細）通用化並納入模板，匯率與天數改為參數驅動。
- **`/commit` 自訂指令 (`.claude/commands/commit.md`)**: 固化 commit workflow —— guard/test 驗證 → 文件同步檢查（CHANGELOG、docs、TRIP_STYLE_GUIDE）→ 分主題提交。
- **前代指令遷移 (Workflow P1)**: 自 `.agent/workflows/`（Antigravity 時代的 33 個指令）遷移六個高價值指令至 `.claude/commands/`：`/doc-check`、`/deploy`、`/sync`、`/journal`、`/capture`、`/cleanup`，內容依 Claude Code 環境與現況改寫（deploy 說明 push 即自動部署、cleanup 改用 mac 相容指令等）。
- **new-trip 首頁選單自動註冊**: `tools/new-trip.js` 產生新旅程時自動將選單項插入 `src/views/TripsView.jsx`（最新在前），補上 scaffold 最後一哩。

### 變更 (Changed) 🔄

- **TODO 單軌化**: 根目錄 `TODO.md` 為專案唯一 backlog；`tasks/todo.md`（前代 /advisor checkpoint）標記棄用，`tasks/lessons.md` 保留。
- **CB_DATA_FLOW.md 對齊現實**: 補記 GitHub Actions 雲端軌（每交易日 13:40 / 14:15 自動同步）與本地 XQ DDE 軌的 Windows 平台前提，更新架構圖。
- **WORKFLOW_GUIDE.md**: 日常流程與速查表改指向新的 `.claude/commands/` 指令集。

### 修復 (Fixed) 🔧

- **PWA 離線快取指向已改名檔案**: `trips/2026-tokyo` 的 `sw.js`/`manifest.json`（與 new-trip 模板）仍指向歷史名稱 `travel-book.html`，統一修正為現行產生器輸出的 `master_guide.html`（cache 版本遞增至 v3）；TRIP_STYLE_GUIDE 新增「離線旅遊小書」章節記錄三檔協作關係。
- **首頁選單死連結**: 移除 `TripsView.jsx` 中指向已刪除目錄的「2026 北海道 (TBD)」選單項。
- **測試防線紅燈常態化**: 新增 `vitest.config.js` 限定單元測試掃描 `src/**`，不再誤掃 `tests/` 的 Playwright spec（原本 3 個 suite 必紅）；`npm test` 回歸綠燈基準。
- **Guard 誤報修正**: `check-datapath.js` 新增合法模式白名單（`/me/favicon`、`/me/?booted=true` 屬 vite base 下的刻意用法）並修復 `/g` regex lastIndex 殘留；`verify-dom.js` 由過時的靜態 DOM ID 檢查改為 React 入口接線驗證（mount point + module script 存在性）。`npm run guard` exit code 重新有意義。
- **Workflow 體檢**: 新增 `docs/WORKFLOW_AUDIT_2026-07-06.md` 全面盤點七大 workflow；`/commit` 指令合併 `.agent/workflows/commit.md` 原版設計（提交前清理、TODO 歸檔、旅遊 spec 自動同步、提交前確認）。

### 優化 (Improvements) 🚀

- **旅程模板同步 tokyo 架構**: `template/App.jsx` 升級為 8 頁籤（總覽/行程/交通/景點/美食/購物/住宿/花費），含視差 Hero、匯出 PDF 小書按鈕、住宿估算明細與 Firebase 收藏/購物同步；所有標題、Hero 圖、匯率、晚數改由 `data.js` 的 `tripMeta` 驅動，建立新旅程後通常僅需填資料。
- **資料模板 schema 對齊**: `data.template.js` 補齊 `tripMeta`、`stationMapping`、`attractionData`、`accommodationData`、`expenseData` 等匯出，與 `scripts/sync-travel-spec.mjs`、`scripts/generate-travel-pdf.mjs` 完全相容。
- **TRIP_STYLE_GUIDE.md**: 架構章節由過時的「單一 HTML + CDN」描述更新為 Vite + React 資料驅動工作流程。

---

## [2.5.5] - 2026-07-05 (Tokyo Trip Complete & Travel Book Automation)

> 補記：2026-05-12 至 2026-07-05 約 55 個 commit 的彙總（東京行程開發期）。

### 新增 (Added) 🚀

- **2026 東京行程完工**: 8 日行程（東京・橫濱・輕井澤）從 v1.3 規格到全部定稿——8 頁籤架構（總覽/行程/交通/景點/美食/購物/住宿/花費）、獨立景點分頁、Day 4/5 多方案動態切換（輕井澤/高崎/草津溫泉）、住宿最終預訂與跨幣別估算。
- **離線旅遊小書機制**: `scripts/generate-travel-pdf.mjs`（由 data.js 產生高保真離線 HTML/PDF，含目錄錨點）+ PWA（manifest/sw）離線快取 + Header 一鍵匯出 PDF。
- **行程規格自動同步**: `scripts/sync-travel-spec.mjs` 由 data.js 單向產生 spec.md，消除雙向維護。
- **ExpenseSection 實際記帳**: 雙幣（JPY/TWD）記帳統一台幣顯示、依佔比排序的圓餅圖與分類明細。
- **購物清單雲端化**: wishlist + Firebase 已購狀態即時同步、商品詳情 Modal 與實拍圖。

### 優化 (Improvements) 🚀

- **視覺系統**: 森林綠/莫蘭迪主題、玻璃擬態卡片（mask-image Hero）、視差滾動首圖、珊瑚朱分類標籤、全站日期標籤對齊（72px）與標點統一。
- **交通分頁**: 結構化逐段步驟卡（月台/票價/時刻表/官方連結）、N'EX 官方時刻表同步、行程↔交通↔美食跨分頁跳轉定位。
- **共用元件**: 萃取 `ShoppingSection` 至 shared、旅程 template 首次補齊（TRIP_ID/weatherData/vegetarianCard 等）。

### 修復 (Fixed) 🔧

- **TWSE API Rate Limiting**: `fetch-cb-history` 改循序請求 + 100ms 延遲。
- **GameBoyShell 白畫面**: 修復重新整理時 `isPoweredOn` 初始狀態問題。
- **N'EX 回程時刻**: 修正 D8 精確抵達時間與樂桃 MM625 航班資訊。

---

## [2.5.0] - 2026-05-12 (TWII Bias Tool & Mobile Optimization)

### 新增 (Added) 🚀

- **大盤熱度分析工具 (TWII Bias)**: 實作 `tools/twii-bias.html`，提供加權指數 (^TWII) 的 5MA/20MA/60MA 乖離率 (Bias) 分析。
- **Plotly 互動圖表**: 整合 Plotly.js 繪製 K 線圖與乖離率走勢，支援極端門檻標示與均線切換。
- **乖離率熱圖**: 實作歷史極端乖離統計表格，輔以顏色分級標示熱度強度。

### 優化 (Improvements) 🚀

- **行動裝置適應性**:
  - 加入 `viewport-fit=cover` 與 `user-scalable=no` (Plotly) 以優化全螢幕體驗。
  - 實作響應式表格佈局，在手機版自動調整寬度與字體大小。
  - 配置 Plotly `dragmode: 'pan'` 與 `scrollZoom: true` 以支援觸控縮放與平移手勢。
  - 修正 CSS Media Queries，確保圖表容器在各尺寸螢幕下比例正確。

---

## [2.4.0] - 2026-05-09 (Tokyo Trip Bootstrap & Firebase Resilience)

### 新增 (Added) 🚀

- **2026 東京行程 (Bootstrap)**: 建立 `src/pages/trips/2026-tokyo/` 與 `trips/2026-tokyo/` 骨架，完成 Vite+React 架構初始化。
- **旅程導覽更新**: 在 SPA (`TripsView.jsx`) 與 Legacy (`src/pages/trips/main.jsx`) 選單中新增「2026 東京」導覽入口。
- **React 旅程模板 (`src/pages/trips/template/`)**: 建立標準化行程模板，供未來新行程複用。

### 安全性加固 (Security) 🛡️

- **Firebase 韌性初始化**: 重構 `src/lib/firebase.js`，加入 `isFirebaseConfigValid` 防護層。環境變數缺失時改為 Graceful Degradation（輸出警告）而非崩潰。
- **環境變數設定**: 新增 `.env` 與 `serviceAccountKey.json`（已由 `.gitignore` 排除）。

### 清理 (Cleanup) 🧹

- **移除北海道 Legacy 頁面**: 刪除 `trips/2026-hokkaido/` 目錄（`index.html`, `spec.md`, `hero.png`）。
- **Vite 設定更新**: 將 `trips-hokkaido` MPA 入口替換為 `trips-tokyo`。

---

## [2.3.1] - 2026-04-29 (GCP Firestore Write Optimization)

### 優化 (Improvements) 🚀

- **Delta Check (`xq_bridge.py`)**: 實作差異比對機制。同步腳本現在只會在 DDE 抓取到的數值與 Firestore 現有數值**不同**時才執行寫入，大幅降低盤後與股價盤整期間的寫入費用。
- **防重複快照 (`hot-cb-cloud.js`)**: `saveSnapshotToCloud` 在寫入前會先檢查今日快照是否已存在。若已存在，直接返回並輸出提示訊息，避免同日多次執行時重複扣費。
- **停用閒置 GCP 服務**: 停用 `Dataform`、`Dataplex`、`Firebase Test Lab` 三個未使用的服務，消除潛在的隱藏計費來源。

---

## [2.3.0] - 2026-04-28 (GCP Billing Audit & Cost Optimization)

### 安全性加固 (Security) 🛡️

- **API Key Hardening**: 實施 API 金鑰網域限制 (HTTP Referrer)，防止 `My Landing Page Web` 金鑰被他人盜用。
- **API Cleanup**: 停用專案中未使用的高額 Google Maps Platform 服務（如 Solar, Roads, Routes 等），徹底消除潛在扣款。

### 優化 (Improvements) 🚀

- **Firestore Delta Check**: 在 `xq_bridge.py` 中實作「差異比對」機制。
  - 只有在 DDE 數據與資料庫內容不一致時才執行寫入。
  - **節費效果**：大幅減少盤後與股價盤整期間的無效寫入費用。
- **Billing Audit**: 建立 [gcp_billing_audit_20260428.md](file:///c:/Users/forev/myDev/me/docs/gcp_billing_audit_20260428.md) 專項審核報告，確認費用來源為 `Daily Hot CB Sync` (13:40) 觸發的寫入高峰。

### 變更 (Changed) ⚙️

- **Maintenance Pipeline**: 更新 `TODO.md`，將 GCP 費用監控提升至 P0 最高優先權。

---

## [2.2.0] - 2026-02-06 (Calculator React Transformation)

### 重構 (Refactor) 🛠️

- **React Migration (v3.0)**: `cb-calculator.html` 全面遷移至 React/Vite 架構。
  - 拆分 `SearchInput`, `InputPanel`, `ResultsPanel` 等獨立元件。
  - 復用 `useCalculator` hook 與 `cb-logic.mjs` 核心演算法。
  - 移除 1700+ 行舊版 HTML/JS 代碼 (保留 legacy 備份)。

### 錯誤修復 (Fixes) 🐛

- **UI Overflow**: 修復搜尋下拉選單 (Dropdown) 因父容器 `overflow` 屬性導致的截斷問題，並修正 `absolute` 定位偏移。
- **Font Consistency**: 修正輸入框與標的卡片字體過大問題，統一降級為 `text-sm` 以符合設計規範。

### 優化 (Improvements) 🚀

- **Visual Hierarchy**: 優化計算結果面板視讀性，將 Premium Rate 提升為 `4xl` 重點顯示，並統一輔助標籤樣式。

## [2.1.3] - 2026-02-06 (Typography Unification & Style Guide)

### 新增 (Added) 🚀

- **Style Guide**: 建立 `STYLE_GUIDE.md` 設計規範文件，定義 CB 工具統一的字體、顏色、間距標準。

### 變更 (Changed) ⚙️

- **Typography Unification**: 統一 CB 戰情室與 CB 計算機的字體規範：
  - 主要資訊：`text-sm font-semibold`
  - 輔助資訊：`text-xs font-medium`
- **Visual Noise Reduction**: 批次移除 `font-black`、`font-bold`、`text-[9/10/11px]` 等非標準樣式。
- **MarketPulse**: 統一現價與漲跌欄字體為相同大小 (`text-sm`)。
- **Watchlist**: 精簡卡片顯示，統一分類標籤樣式。

## [2.1.2] - 2026-02-05 (Legacy Revert & DDE Sort)

### 變更 (Changed) ⚙️

- **Sync Strategy**: 由於 DDE 數據部分欄位缺漏，將自動化腳本 (`Daily_Hot_CB_Sync.bat`) 暫時切回 Legacy Crawler (`fetch-hot-cb.js`)，改由 PChome 獲取完整漲跌幅數據。
- **DDE Improvement**: 雖已切換回舊版，但仍優化了 `fetch-hot-cb-dde.py` 腳本，加入成交量 (Volume) 遞減排序邏輯，以備未來切換回 DDE 時使用。

### 錯誤修復 (Fixes) 🐛

- **SyntaxError**: 修復 `WarRoom/utils.js` 中的 `import` 語句位置錯誤，解決導致頁面全白的嚴重 Bug。

### 新增 (Added) 🚀

- **Automation**: 新增 `Daily_Hot_CB_Sync.bat` 批次檔，方便使用者設定 Windows Task Scheduler 進行每日自動更新。

### 新增 (Added) 🚀

- **Hybrid DDE Sync**: 引入 `tools/fetch-hot-cb-dde.py`，透過本地 XQ 客戶端直接獲取即時報價，彻底解決 PChome 爬蟲被封鎖的問題。
- **DDE Fallback**: 針對無量跌停標的 (如 35831)，實作 `Price` -> `PreClose` 自動回補機制，確保戰情室數據完整。
- **Diagnostic Tool**: 新增 `tools/test_dde_connection.py` 用於診斷 DDE 連線與欄位對應。
- **Local History Backfill**: 新增 `npm run fetch:history:full` 指令，支援使用本地算力與 IP 進行全量歷史 K 線補齊。

### 變更 (Changed) ⚙️

- **Quota Protection**: 修改 `fetch-cb-history.js`，增加對 Firebase `RESOURCE_EXHAUSTED` 錯誤的攔截與降級處理 (Graceful Degradation)，防止因寫入額度耗盡導致腳本崩潰。
- **Docs**: 更新 `README.md`，納入 DDE 操作指南與架構說明。

### 錯誤修復 (Fixes) 🐛

- **Sync Stability**: 修復因 Anti-Bot 導致的 Hot CB 資料間歇性空白問題。

### 新增 (Added) 🚀

- **React Migration**: 全面將 CB 戰情室遷移至 React 元件架構，提升代碼可維護性。
- **Metadata Recovery**: 於 `AnalysisDrawer` 實作靜態 metadata 池救援機制，修復資料缺失顯示 `--%` 的問題。
- **Unified Testing**: 整合 React 專屬與冒煙測試至 `tests/war-room.spec.js`。

### 變更 (Changed) ⚙️

- **UI Restoration**: 恢復 DateNavigator 經典的大尺寸、置中樣式與智慧日期切換邏輯。
- **Tab Styling**: 優化導航標籤顏色 (Indigo) 與底線動畫，改善視覺深度。
- **Build Infrastructure**: 更新 Vite 配置，支援混合式 (MPA + SPA) 構建路徑。

### 錯誤修復 (Fixes) 🐛

- **TypeError**: 修復 `allMetadata.find` 不是函式的解析報錯（`cb-data.json` 格式解構修正）。
- **Compatibility**: 修正 `useMarketPulse` 中對 Firestore `Timestamp` 與遺留資料格式的相容性解析。
  - [ ] 手動驗證：本地 `npm run dev` 預覽。

## [2.0.0-rc3] - 2026-02-03 (War Room Core Stability)

### 錯誤修復 (Fixes) 🐛

- **Blank Premium Rate**: 修正戰情室轉換議價率空白問題。將 `cb-war-room` 的資料讀取邏輯重構為 On-Demand 模式，直接從 `cb_history` 讀取含 `conversionPrice` 的完整中繼資料，解決 `hot_cb_snapshots` 欄位缺失問題。
- **Invalid Hook Call**: 透過 `vite.config.js` 的 `resolve.alias` 強制 React 單一本體，解決因依賴衝突導致的白畫面與 Hooks 報錯。
- **Custom Element**: 修正防護腳本中的元素名稱檢測 (`ace` -> `mce`)，有效抑制第三方元件重複註冊錯誤。
- **Data Decoupling**: 徹底移除本地 `cb-data.json` 並恢復 `.gitignore` 設定，完成雲端原生架構的最後一哩路。
- **Date Sync**: 修正 `useMarketPulse` 下拉更新邏輯。當當日資料尚未產生而自動回退至歷史快照時，UI 日期標題現在會同步更正為實際資料日期，避免產生「未來資料」的誤解。
- **Watchlist Grouping**: 恢復追蹤清單的分組顯示功能，並新增 **Filter Chips** (分類篩選) 與 **Category Dropdown** (新增分類選單)，大幅提升清單管理效率。
- **Cloud Sync Fix**: 修正 `fetch-cb-history.js` 中的 `docSnap.exists` 類型錯誤 (Prop vs Func)，恢復 GitHub Actions 自動同步功能。

## [2.0.0-rc2] - 2026-02-03 (React Migration & UI Restoration)

### 新增 (Added) 🚀

- **Console Guard**: 引入 `tests/console-guard.spec.js` 守衛機制，自動攔截瀏覽器 Console 錯誤與 Page Errors，確保靜默崩潰 (Silent Crash) 能被即時發現。
- **Centralized Logic**: 建立 `src/lib/cb-logic.mjs` 與 `src/lib/cb-logic.test.mjs`，達成計算公式的 100% 複用。

### 變更 (Changed) ⚙️

- **Refactoring Phase 1 & 2**: 重構 `cb-war-room.html` 與 `cb-calculator.html` 改由共用模組驅動。
- **CSS Architecture**: 提取 `public/css/cb-theme.css` 作為工具箱主題規範。

### 錯誤修復 (Fixes) 🐛

- **ReferenceError**: 修復 `cb-calculator.html` 中 `measureFetch` 參考無效導致的靜默崩潰。
- **Firestore Index**: 透過 Console Guard 成功識別並修復 `hot_cb_snapshots` 集合跨組查詢缺索引的問題。

### 2026-02-02 (13:50)

- [x] **Logic Core Refactoring**: 成功將 CB 計算邏輯抽離至 `src/lib/cb-logic.mjs`，消除 `cb-war-room` 與 `cb-calculator` 的代碼重複。
- [x] **Console Guard**: 實作 `tests/console-guard.spec.js` 主動偵測執行期錯誤，成功修復 `measureFetch` 未定義問題並發現 Firestore 索引缺失漏洞。
- [x] **Library Consolidation**: 集中管理 Firebase Client 與共用樣式 (`cb-theme.css`)。

### 2026-02-02 (20:30)

## [1.9.7] - 2026-02-02 (Scope Correction & Watchlist Polish)

### 新增 (Added) 🚀

- **Data Status Indicator**: 戰情室新增「資料狀態儀表」，明確區分「今日資料 (Today)」與「歷史快照 (Snapshot)」，解決盤中資訊不對稱問題。

### 變更 (Changed) ⚙️

- **Scope Correction (用語修正)**：全面移除戰情室中暗示「即時串流報價 (True Realtime)」的用語與圖示，回歸「每日快照」的準確定義。
- **Watchlist Logic**: 強化追蹤清單過濾器，僅顯示具備明確 `category` 的標的，自動隱藏系統同步產生的背景資料。

## [1.9.6] - 2026-02-02 (Firebase Key Standardization)

### 錯誤修復 (Fixes) 🐛

- **Firebase Utils**: 修復 `serviceAccountKey.json` 檔名不一致的問題，統一全專案工具鍊 (Python & JS) 的憑證讀取邏輯。
- **Data Sync**: 修復 `/sync-cb` 工作流程因憑證錯誤導致的同步失敗問題。

## [1.9.5] - 2026-01-30 (Mobile-First Experience)

### 新增 (Added) 🚀

- **Mobile-First Core**: 升級 `viewport` 設定 (`viewport-fit=cover`) 並啟用 PWA `standalone` 模式，提供全螢幕沈浸體驗。
- **手勢控制**: 新增 `useSwipe` Hook 並實作全站「右滑返回」手勢。
- **觸覺優化**: 為 GameBoy 按鈕加入 `active` 縮放動畫與擴大點擊熱區，移除 iOS 預設灰色高亮。

### 重構 (Refactor) 🛠️

- **Firebase Utils**: 提取 `tools/firebase-utils.js` 統一管理金鑰讀取邏輯，消除多個工具腳本中的重複代碼。

### 優化 (Improvements) 🚀

- **Performance (Quick Win)**: 實作字體非阻塞載入 (Preload + Swap)，LCP 從 11.5s 降至 2.3s (Lighthouse 90分)。

## [1.9.0] - 2026-01-30

### 新增 (Added) 🚀

- **自動化測試基礎建設**：導入 Vitest (單元測試) 與 Playwright (E2E 測試) 框架。
- **邏輯模組化架構**：建立 `src/lib/cb_logic.mjs` 作為統一計算權威，實現邏輯與 UI 徹底解耦。
- **測試覆蓋**：完成 9 筆核心算力測試與 3 筆 UI 冒煙測試，確保財務工具的長期穩定性。

## [1.8.0] - 2026-01-30 (Data-Code Decoupling & Cloud Authority)

### 新增 (Added) 🚀

- **數據與代碼解耦 (ADR-007)**：將頻繁變動的 `cb-data.json` 移出 Git 版本控制，解決倉庫冗餘問題。
- **Firestore 權威驅動**：重構 `CB 計算機` 轉向直接由雲端 Firestore 同步全市場標的中繼資料。
- **前端 LocalStorage 緩存**：實作 1 小時效期的數據緩存機制，平衡即時性與加載效能。

### 變更 (Changed) ⚙️

- **架構升級**：更新 `CB_DATA_FLOW.md` 與 `ARCHITECTURE.md` (新增 ADR-007)，全面切換至數據解耦新架構。
- **文檔整合**：移除臨時性的顧問策略文件，將核心決策歸檔至正統 ADR 體系。

### 優化 (Improvements) 🚀

- **效能監控實作**：全站導入 `logPerfEvent` 與 `measureFirestore` 監控雲端執行耗時，提升開發者診斷效率。

## [1.7.0] - 2026-01-30 (CB Metadata Automation Pipeline)

### 新增 (Added) 🚀

- **一鍵自動化同步 (Master Sync)**：建立 `CB_Sync_Master.bat` 與 `/sync-cb` 工作流，實現 DDE 同步至 JSON 導出的全自動流水線。
- **Excel 批次匯入工具**：開發 `import_cb_xlsx.py`，支援直接從 Excel 同步高精度轉換價至 Firestore。
- **ADR-007 (CB Maintenance Pipeline)**：確立「Excel -> Firestore -> JSON」的單一真相來源架構。

### 變更 (Changed) ⚙️

- **DDE 橋接器強化**：`xq_bridge.py` 正式支援名稱補正（移除問號、補序號）、標代號智慧推算，以及 CVP（已轉換比例）同步。
- **數據品質保護**：實作 `Precision Protection` 邏輯，防止 DDE 整數數值覆蓋資料庫中的精確轉換價。

### 優化 (Improvements) 🚀

- **全市場清理**：完成 358 筆標的名稱自動清洗與補正，提升戰情室數據整潔度度。

## [1.6.0] - 2026-01-29 (Sitewide Typography & Layout Unification)

### 新增 (Added) 🚀

- **排版規範小紅書 (Typography Plan)**：建立全站 H1-H3、Body、Label 的 Tailwind 字體標準，解決頁面切換時的 Header 跳動問題。
- **全方位呼吸感 (Sitewide Spacing)**：所有 View 元件導入 `px-6 py-4` 緩衝區，根本解決文字貼邊導致的視覺壓迫感。
- **Workflow**: 在 check-change 中加入 Mock UI 殘留檢查規則。

### 變更 (Changed) ⚙️

- **UI**: 移除內部視圖 (About, Trips, Tools, Journal) 的頂部 Header，釋放垂直空間。
- **UX**: 實作「簡約置底」導航佈局，移除導航區冗餘粗線邊框，視覺更輕量化。
- **Font**: 移除所有選單項的 `font-bold` 權重，修復繁體中文字體渲染回退 (Fallback) 問題。
- **選單邊框還原 (Border Restoration)**：在保留 `px-6 py-4` 緩衝區的基礎上，還原選單項目的顯性邊框。
- **UI 結構與排版規範化**：同步全站 Header、標題與選單字體級別，達成 100% 視覺語言一致性。

## [1.5.2] - 2026-01-29 (Calculator Metadata Hotfix)

### 錯誤修復 (Fixes) 🐛

- **計算機崩潰 (JSON Error)**：修復 `cb-calculator.html` 嘗試載入已移除的 `cb-data.json` 導致的 "Unexpected token" 錯誤。改為 On-Demand 查詢 Firestore `cb_history` 集合。
- **初始化競爭 (Race Condition)**：解決 `handleSearch` 在 `db` 初始化前執行導致的 "Cannot access 'db' before initialization" 與 "System Idle" 卡死問題，統一使用 `window.db` 全域引用。

## [1.5.1] - 2026-01-29 (UI Stability & Hotfix)

### 錯誤修復 (Fixes) 🐛

- **戰情室 UI 崩潰 (SyntaxError)**：將 `cb-fetcher.js` 的偵錯日誌重新導向至 `stderr`，防止其污染 API 的 JSON 輸出流，徹底解決 `Unexpected token 'F'` 報錯。
- **Firebase V10 兼容性**：強化 `logPerfEvent` 與 `measureFetch` 的防禦性邏輯，排除所有殘留的 V8 `db.collection` 鏈式調用風險。
- **雲端同步引擎**：修正 `hot-cb-cloud.js` 中 `updateMasterMetadata` 的 `batch.set` 參數錯誤，解決因同步失敗觸發的「模擬數據覆蓋真實數據」Bug。
- **快取一致性**：實作智慧快取判定機制，當本地 IndexedDB 中存有異常少量的資料（如之前錯誤快取的 4 筆模擬數據）時，會自動穿透快取並強制從雲端拉取 20 筆真實數據。

### 優化 (Improvements) 🚀

- **建構環境清理**：腳本化強制刪除 `dist/` 目錄，確保瀏覽器載入完全編譯後的最新版 Modular SDK 腳本。

## [1.5.0] - 2026-01-29 (Cloud-Native Data Refactor)

### 新增 (Added) 🚀

- **雲端中繼資料中心 (Cloud Metadata)**：徹底移除本地 `cb-data.json`。系統現在會從 Firestore 動態拉取標的中繼資料，並支援 UI 即時修正儲存。
- **DDE 模組化架構**：將 `xq_bridge.py` 拆解為「通訊層 (`lib/xq_dde.py`)」與「業務層 (`lib/cb_service.py`)」，支援批次更新與預覽模式。
- **資料自動校驗**：腳本現在會自動過濾無效標的，並支援透過 CLI 參數驅動。

### 變更 (Changed) ⚙️

- **資料存儲策略**：取消 Git commit 存回 JSON 的舊邏輯，改為純 Firebase 寫入。
- **性能優化**：同步引擎改用 Firestore Batch Write，大幅減少 API 調用負擔。

### 錯誤修復 (Fixes) 🐛

- **金像電 (23683)**：修正轉換價缺失問題，並導入雲端儲存機制。
- **Python 快取清理**：更新 `.gitignore` 並清理機械產生的 `__pycache__` 檔案。

### 錯誤修復 (Fixes) 🐛

- **自動註冊漏洞封堵 (Deep Fix)**：修正 `fetch-cb-history.js` 同步邏輯。現在定時補漏任務在寫入任何子集合（records）數據前會先驗證母文件是否存在，徹底阻斷 Firestore 自動創建「幽靈標的」的特性。
- **分析抽屜崩潰**：修復了 `cb-war-room.html` 中因 `classList` 存取 null 元素導致ের報錯問題，全面導入 `Null Guard` 增強前端穩定性。
- **資料正確性**：修正金像電三 (23683) 轉換價錯誤 (450 -> 154.2)，確保溢價率與折價分析計算精準。

### 優化 (Improvements) 🚀

- **自動註冊漏洞封堵**：修正 `fetch-cb-history.js` 同步邏輯。現在定時補漏任務僅對「已在追蹤清單」的標的進行心跳更新，防止全市場 250+ 檔標的自動擠爆追蹤清單。
- **同步引擎升級**：`xq_bridge.py` 現在會自動從 Master DB (`cb-data.json`) 撈取轉換價進行雲端補正，防止 DDE 資料污染。
- **工作區清理**：移除了 10+ 個開發期間產生的臨時調試腳本與備份檔，保持專案架構整潔。

### 修正 (Fixed) 🐛

- **GitHub Action 修復**：修正 `Daily CB History Sync` 流程因 `cb-data.json` 移除導致的腳本崩潰問題，改採 Firestore 回退機制。
- **金鑰路徑標準化**：統一所有工具 (`fetch-cb-history`, `migrate`, `backfill`) 的 Firebase 金鑰檢查邏輯。現在同時支援 `service-account.json` (專案預設) 與 `serviceAccountKey.json` (舊慣例)。

## [1.4.0] - 2026-01-25 (Widget Pattern & Component Refactor)
