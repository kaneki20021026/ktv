# KTV 點歌系統：專案閱讀與總結

> 整理日期：2026-12-15（香港時間）  
> 專案：[kaneki20021026/ktv](https://github.com/kaneki20021026/ktv)  
> 閱讀版本：`main` 分支的 [`f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba`](https://github.com/kaneki20021026/ktv/commit/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba)  
> 該次提交時間：2026-02-27 04:59:38（香港時間）

## 1. 專案概述

這是一個繁體中文介面的網頁 KTV 點歌與排隊系統。使用者可以貼上 YouTube 連結或搜尋影片加入歌單，在網頁中播放影片、管理排隊次序、查看歌詞，並透過 Firebase Realtime Database 在多個裝置之間同步資料。

整個應用的 HTML、CSS 與 JavaScript 都放在 `index.html`，沒有獨立的自建後端、前端框架或建置流程。它採用「靜態網頁 + 雲端即時資料庫 + 外部影音與歌詞服務」的架構，適合多人聚會、共用螢幕等點歌情境。

本文件依據儲存庫檔案與程式碼靜態閱讀整理；未連線測試正式資料庫、實際播放影片或驗證線上網站。功能說明代表程式碼包含的實作，並非所有情境都已通過執行測試。

## 2. 檔案結構

閱讀版本的儲存庫共有五個檔案：

```text
ktv/
├── index.html          # 完整網頁應用，約 308 KB
├── ktv_qr_code.png     # 網頁內展示的固定 QR Code 圖片
├── 1.gif
├── 2.gif
└── 3.gif
```

- `index.html` 是主要入口，包含樣式、視窗、狀態管理、外部 API 呼叫與事件綁定。
- `ktv_qr_code.png` 用於 QR Code 視窗與桌面頁首；程式沒有動態產生 QR Code。圖片實際編碼的網址未在本次閱讀中解碼確認。
- 三個 GIF 在主要 HTML 中未找到引用，本次未檢視其影像內容，因此不推定用途。
- 未見 README、套件清單、測試檔、CI 工作流程、Firebase 規則檔或 LICENSE。

來源：[版本目錄](https://github.com/kaneki20021026/ktv/tree/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba)。

## 3. 主要功能

| 功能 | 實作內容與行為 |
| --- | --- |
| 貼上連結點歌 | 從 YouTube 網址解析影片 ID，自動取得標題並加入歌單。 |
| 搜尋點歌 | 使用 YouTube Data API v3 搜尋影片，每次要求 20 筆結果，支援上一頁、下一頁。 |
| 播放影片 | 使用 YouTube IFrame Player API，提供播放、暫停、上一首、下一首、音量與進度控制。 |
| 自動播放 | 提供開關，設定保存在本機；影片結束事件會呼叫下一首。實際自動播放仍取決於瀏覽器政策。 |
| 歌單管理 | 顯示「排隊中」「所有歌曲」「歷史記錄」，支援刪除與清空歌單。 |
| 拖曳排序 | 使用 SortableJS 重排尚未播放的歌曲。 |
| 隨機排序 | 只打亂等待中的歌曲，保留已播放與目前歌曲的順序。 |
| 歷史記錄 | 加歌時即記錄，依影片 ID 去重，可再次加入；因此它是點歌歷史，不能直接視為播放完成紀錄。 |
| 歌詞 | 解析影片標題中的歌手與歌名，查詢 LRCLIB，顯示時間軸歌詞或純文字歌詞。 |
| 歌詞呈現 | 提供影片上的歌詞、完整歌詞、目前歌詞高亮、自動跟隨與部分前奏倒數提示。 |
| 多裝置同步 | Firebase 同步歌單、目前歌曲索引、部分播放控制與主裝置歌詞進度。 |
| 行動版介面 | 以 CSS 媒體查詢與手機控制列適配不同螢幕，主要切換條件為 768px。 |
| 大螢幕模式 | 透過頁面樣式切換提供模擬全螢幕介面。 |
| QR Code | 顯示預先準備的圖片，方便分享入口。 |

歌單允許重複加入同一首歌，歷史記錄則會去重。「所有歌曲」是目前 `queue` 的完整內容，並不是另外維護的永久曲庫。

來源：[頁面與操作介面](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L2333-L2599)、[歌單與播放邏輯](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L5536-L6409)。

## 4. 技術架構

```mermaid
flowchart LR
    A[桌面或手機瀏覽器\nindex.html] <--> B[Firebase Realtime Database\n歌單、歷史、播放與歌詞狀態]
    A --> C[YouTube IFrame API\n影片播放]
    A --> D[YouTube Data API v3\n搜尋與標題]
    A --> E[YouTube oEmbed / noembed\n標題查詢備援]
    A --> F[LRCLIB\n歌詞查詢]
```

| 技術／服務 | 用途 |
| --- | --- |
| HTML、CSS、原生 JavaScript | 網頁、響應式樣式、彈出視窗與互動邏輯。 |
| Firebase compat SDK 10.7.1 | 初始化 Firebase，讀寫與監聽 Realtime Database。 |
| SortableJS 1.15.0 | 歌單拖曳排序。 |
| YouTube IFrame Player API | 建立及控制嵌入式播放器。 |
| YouTube Data API v3 | 搜尋影片與讀取影片標題。 |
| LRCLIB API | 取得 LRC 時間軸歌詞或純文字歌詞。 |
| localStorage | 保存裝置 ID 與自動播放偏好。 |

外部 JavaScript 直接從 CDN 載入，不需要先執行 npm 安裝或前端編譯。這也代表載入與核心功能依賴網路及外部服務。

來源：[外部腳本、設定與 AppState](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L2601-L2758)。

## 5. 狀態與資料結構

### 瀏覽器端

`AppState` 集中保存播放器、歌單、歷史、目前索引、歌詞、主裝置狀態、搜尋結果與設定。另設有 DOM 快取及以 `requestAnimationFrame` 排程的 UI 更新機制。

本機儲存項目：

- `ktv_device_id`：以時間與隨機字串產生的裝置識別碼，並非登入身分。
- `autoplayEnabled`：自動播放偏好，初次預設為開啟。

歌曲資料大致如下：

```json
{
  "songName": "歌手 - 歌名",
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "addedAt": "ISO 8601 日期時間字串"
}
```

### Firebase Realtime Database

| 根節點 | 主要內容 |
| --- | --- |
| `queue` | 完整歌曲陣列，包含已播放、目前與等待中的歌曲。 |
| `currentSongIndex` | 目前歌曲在 `queue` 中的索引，初始為 `-1`。 |
| `history` | 按影片 ID 去重的點歌歷史。 |
| `lyrics_sync` | 主裝置 ID、播放時間、歌詞索引、歌曲識別、歌詞資料與更新時間。 |
| `player_state` | 播放／暫停、音量、控制裝置 ID 與更新時間。 |

目前使用固定根節點，程式中未見房間 ID 或多房間命名空間；使用同一份 Firebase 設定的用戶端會共用這些資料。

`saveToFirebase()` 先覆寫整個 `queue`，再寫入 `currentSongIndex`，沒有以單次原子更新或 transaction 合併兩者。本機的 `isSaving` 旗標只暫停部分監聽處理，不能作為跨裝置互斥鎖。

來源：[Firebase 監聽](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L2761-L2923)、[儲存與歷史](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L3641-L3697)。

## 6. 核心流程

### 點歌與播放

1. 使用者貼上連結，或用關鍵字搜尋 YouTube。
2. 連結方式依序嘗試 YouTube Data API、YouTube oEmbed、noembed 取得標題；搜尋結果則直接提供標題。
3. `addSong()` 將歌曲加入本地陣列，建立去重歷史，再儲存至 Firebase。
4. 如果是空歌單的第一首，設定目前索引並呼叫 `playSong(0)`。
5. 其他裝置收到 Firebase 更新後刷新介面，索引改變時也會載入對應影片。
6. 影片結束後進入下一首；沒有下一首時停止播放器並清除歌詞。

### 歌詞查詢與同步

1. `parseSongTitle()` 從標題推測歌手與曲名，清除部分版本與影片描述文字。
2. 使用不同搜尋組合查詢 LRCLIB；有影片長度時，優先挑選時長相差不超過兩秒的結果，再優先選擇同步歌詞。
3. `parseLRC()` 把時間標籤解析為 `{ time, text }` 陣列；本地高亮每 250ms 更新一次。
4. 設為主要裝置後，在播放器、歌詞開關及歌詞資料符合條件時，每 500ms 寫入歌詞內容與進度。
5. 其他裝置依相同歌曲的主裝置進度更新歌詞高亮，程式包含提前約 0.5 秒顯示的調整。

主裝置機制主要用於歌詞進度，並未建立影音串流或所有播放器嚴格對時的機制。各裝置仍各自使用 YouTube 播放器；不能將它理解為已實作精準同步的多螢幕播放。

來源：[主裝置同步](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L3313-L3542)、[歌詞查詢與解析](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L4016-L4216)、[影片標題查詢](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L5128-L5206)。

## 7. 啟動與部署方式

以下是依現有檔案結構推導的啟動方式，並非儲存庫原有的安裝文件：

```bash
git clone https://github.com/kaneki20021026/ktv.git
cd ktv
python3 -m http.server 8000
```

以瀏覽器開啟 `http://localhost:8000`。網頁不需要建置，但 Firebase、YouTube、歌詞查詢及 CDN 腳本仍需要網路。

若要建立自己的部署：

1. 建立自己的 Firebase 專案與 Realtime Database，替換 `firebaseConfig`，並設定資料庫存取規則。
2. 配置自己的 YouTube Data API v3 金鑰，替換 `YOUTUBE_API_KEY`，確認啟用服務、來源限制與配額。
3. 將 `index.html` 與所需圖片放到靜態網站託管服務，例如 GitHub Pages。
4. 重新產生指向新部署網址的 `ktv_qr_code.png`，避免使用舊入口圖片。
5. 用桌面與手機驗證點歌、歌單同步、播放控制、歌詞與自動播放行為。

複製原始檔案而不替換設定，會繼續指向程式內原有的 Firebase 專案。儲存庫中未提供正式環境設定範本或部署工作流程。

## 8. 維護觀察與限制

以下是靜態閱讀可辨識的項目；涉及服務端設定或實際執行的部分仍需進一步驗證。

| 項目 | 觀察與影響 |
| --- | --- |
| 單檔維護成本 | 樣式、資料操作、API 與 UI 集中在一個大型檔案，修改時容易互相影響，可逐步拆成模組。 |
| 重複函式宣告 | `togglePlayPause`、`toggleMobilePlayPause`、`updatePlayPauseButton`、`updateMobileControlButtonsState` 有重複宣告；後面的版本會覆蓋前面版本。 |
| 播放控制差異 | 後面的桌面 `togglePlayPause()` 未寫入 Firebase；手機版保留狀態寫入，因此不能假設桌面與手機控制的跨裝置行為完全一致。 |
| 多人同時修改 | 歌單以整個陣列覆寫，多人同時新增或重排可能互相覆蓋；歌單與索引分開寫入也可能產生短暫不一致。 |
| 歌詞同步流量 | 主裝置符合條件時，每 500ms 寫入包含完整歌詞的物件；可考慮只在換歌時傳內容，平時更新時間與狀態。 |
| 主裝置生命週期 | 未見 `onDisconnect()` 清理或以更新時間判斷逾時的機制；斷線後的主裝置狀態需要驗證。 |
| 身分與權限 | 未見登入、角色或管理員限制；實際資料庫可讀寫權限取決於未收錄在專案中的 Firebase 規則，不能僅由前端判定。 |
| 前端金鑰 | Firebase 設定與 YouTube API 金鑰直接出現在 HTML。Firebase 用戶端設定本來就可見，資料保護須依靠規則；YouTube 金鑰則應配置來源與 API 限制。 |
| 動態 HTML | 歌名與部分歌詞直接插入 `innerHTML` 或行內事件字串，未見一致的輸出轉義；需檢查特殊字元與內容注入問題。 |
| 外部服務依賴 | 搜尋受 YouTube API 配額影響；標題與歌詞查詢可能受 CORS、網路、資料缺漏及服務異常影響。 |
| 歌詞準確度 | 歌詞來自標題推測及搜尋匹配，翻唱、現場版與剪輯版不一定和取得的歌詞時間軸吻合。 |
| 自動播放一致性 | 部分路徑依開關選擇 `loadVideoById` 或 `cueVideoById`，但播放器初始化仍直接載入影片，結束事件也直接切下一首，需驗證開關涵蓋的實際行為。 |
| 工程配套 | 未見自動化測試、錯誤監控、設定文件或授權文件，後續交接與再利用前需補齊。 |

重複函式例證：[前段版本](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L2990-L3024)、[後段版本](https://github.com/kaneki20021026/ktv/blob/f2b26e92f9b5cfcb580272bf0a2dae6c5f71ffba/index.html#L6177-L6314)。

## 9. 建議優先改善方向

1. **統一播放與同步邏輯**：移除重複函式，讓桌面、手機及遠端狀態共用同一組控制流程。
2. **改善資料一致性**：使用穩定歌曲 ID、合適的 transaction 或原子更新，並設計多人加歌及拖曳衝突處理。
3. **補齊部署與權限設定**：加入 README、設定範本與 Firebase 規則；依使用情境決定是否加入房間及角色。
4. **拆分程式與安全處理輸出**：分離樣式、播放、資料與歌詞模組，統一外部內容的 DOM 輸出方式。
5. **驗證關鍵情境**：多人同時加歌、主裝置斷線、API 配額耗盡、影片無法嵌入、行動版自動播放與歌詞版本不符。

## 10. 專案定位

這個專案已包含點歌、排隊、YouTube 播放、歌詞及多裝置協作的主要前端流程，特色是部署結構簡單、介面功能集中。後續擴充的重點是統一控制行為、提高多人操作的一致性，以及補上權限與維護文件。
