# 暹羅唱房 · SIAM KTV — 開發進度

更新日期：2026-12-20
- Repository: https://github.com/kaneki20021026/ktv
- Branch: main
- 正式網站：https://kaneki20021026.github.io/ktv/
- 最新功能提交：6972ba7e043e3eddeb946c17fc280c32b0e53d70
- 測試網址：https://kaneki20021026.github.io/ktv/?v=6972ba7

## 架構及現有功能
- 單一 index.html，包含 HTML、CSS、JavaScript；GitHub Pages 部署。
- YouTube IFrame API 播放、搜尋、貼上連結、點歌佇列、歷史紀錄、排序、上一首／下一首、播放／暫停、音量、自動播放。
- LRCLIB 同步歌詞、獨立自動跟隨、影片／完整歌詞顯示、全螢幕。
- Firebase 多裝置同步：queue、currentSongIndex、history、lyrics_sync、player_state。
- QR code 連接網站；勿在開發測試中任意清除正式資料。
- 復古米色主題：ink #362219、paper #fffbf1、cream #f8eddd、honey #ffc675、muted #77543d；卡片 22px 圓角、2px 外框、3px 4px 陰影。

## 已完成：手機版
- B7 唱片封套及唱片動畫；歌曲封面填滿圓形唱片，中心孔及金色外圈。
- 唱針動畫：播放穩定後展開、唱針接觸後旋轉；暫停先收唱針再收唱片；手動切歌立即重設；單曲循環保留旋轉。
- 自動裁切 YouTube 縮圖黑邊，失敗回退原圖；快取及防止過期請求覆蓋。
- 五鍵控制列：循環、上一首、播放／暫停、下一首、音量；循環模式為本機設定。
- 音量滑桿、避免雙擊／輸入框縮放。
- 保留手機版現有 CSS 與操作邏輯，不因電腦版調整而改動。

## 已完成：電腦版（min-width:769px）
- 現正播放標題及 Icon 在左，自動播放在右。
- 110px 唱片封套，左側額外 offset 0px，與標題 Icon 左緣對齊。
- 半開式唱片：translateX(55*t)%、動態 reserve 60.5*t px；封套保留可見。
- 圓形唱片以完整歌曲封面顯示，14px 中心孔及金色外圈；唱針使用原有 SVG。
- 歌名 20px、頻道名稱 13px；歌曲資訊 padding-left 8px、向上 10px。
- 頻道名稱從搜尋結果／影片資料取得，舊歌曲按需查詢並快取，不批量遷移資料。
- 最新選定方案 E：右側精簡三鍵（上一首、播放／暫停、下一首），直接重用手機按鈕與事件；桌面隱藏循環及音量按鈕。
- 普通按鈕 44px、主按鈕 50px、Icon 23px／27px，沿用黃色背景及陰影。
- 不新增獨立自製進度條；YouTube controls:1 恢復原生控制列（手機及電腦均受影響）。

## 字幕與推薦影片
- 現有 cc_load_policy:0，並於播放器初始化及既有播放流程嘗試 unloadModule('captions') / unloadModule('cc')。
- 目標是預設關閉 YouTube CC、保留手動開啟；實際效果可能受 YouTube 偏好及 API 行為影響，需實測。網站同步歌詞獨立。
- rel:0 只能限制相關影片來源，不能完全關閉推薦。
- 未實作暫停遮罩或其他推薦介面處理；不應視為已完成。

## 重要提交紀錄
- 1dbe6aa：縮圖黑邊裁切。
- 7f49017：手機唱針位置及動畫。
- 203776d：更新 QR 圖片。
- 5f3df69：移除舊獨立進度條及桌面控制列。
- 441ab24：桌面現正播放卡片及動畫。
- 36787ca：桌面頻道名稱及半開唱片。
- ce14b7f：桌面唱針位置修正。
- 0bbfa9c：桌面方案 C，110px 封套及 20px 歌名。
- 4a0c8d0：桌面唱片左移 15px。
- 0e66d3a：歌曲資訊靠近唱片並上移 10px。
- 810abe4：封套與 Icon 對齊、唱片完整封面。
- 6d20437：桌面方案 E、恢復 YouTube 原生進度條。

## 待驗證及下一步
- 最新功能提交已通過 inline JavaScript 語法檢查；尚未實際瀏覽器／手機播放驗證。
- 檢查桌面三鍵、長歌名、唱針與唱片展開是否重疊；檢查無歌曲狀態。
- 驗證原生進度條、拖動進度、全螢幕、CC 預設關閉、歌詞與跨裝置同步。
- 確認是否需要進一步處理 YouTube 更多影片推薦；不承諾完全隱藏。
- 每次修改先讀取最新 index.html 與本文件，核對實際程式，僅修改指定範圍。
- /html 先提供可操作預覽及多方案切換，未經明確要求不修改 GitHub。預覽應保留原主題及手機版設計，示範資料不等於正式功能。
- 正式提交後提供帶 commit 短 SHA 的測試網址，並更新本文件，明確區分已完成與待測試事項。

## 2026-12-16 補充更新（f529f5c）
- 電腦掃碼加入按鈕改用原有 SVG 示意 Icon，移除按鈕 QR 縮圖；彈窗內正式 QR Code 保留。
- 移除掃碼彈窗品牌文字上方的貓圖及複製 Logo 邏輯。
- 參考歷史提交 b511059 的完整歌詞描邊：白字黑描邊、當前句藍字白描邊，移除黃色高亮背景及左側色條；保留目前 18px／手機 17px 字級及卡片排版，已唱句亦保留描邊以適應米色背景。
- JavaScript 語法檢查通過，尚未實際瀏覽器驗證。

## 2026-12-16 補充更新（3fb2af6）
- 完整歌詞採用已選方案 B：白字、深棕色 #362219 文字描邊 2.8px，當前句蜜糖黃 #ffc675；分離描邊與填色圖層，不加入文字陰影或高亮底色。
- 普通歌詞以卡片實際可用寬度計算共同基準字級（V4 基準的 90%），短歌詞不額外放大；當前句為該句基準的 110%，有 240ms 字級過渡，支援 reduced motion。
- 長歌詞優先單行或雙行，按實際文字寬度、標點及單詞平衡換行；極長歌詞必要時多行。預留當前句放大空間，切換高亮時不重建分行；ResizeObserver 及字型載入後重新計算。
- 完整歌詞內容左右有效內距約 10px；保留卡片標題、外框、高度及自動跟隨開關，保留 data-index 及現有本地／遠端同步流程。未修改影片內歌詞、Firebase 或其他卡片；預覽專用測試控制未加入正式網站。
- 驗證：完整 inline JavaScript 語法檢查通過；以合成文字寬度測試 5 種寬度、7 種文字，共 35 組，確認無文字遺失及計算寬度溢出。GitHub 回讀核對成功。尚未實際瀏覽器、iOS 或 YouTube/Firebase 跨裝置播放驗證。

## 2026-12-16 補充更新（88a72c1）
- 手機版（max-width:768px）隱藏頁首「大螢幕」按鈕，保留電腦版及原有全螢幕事件、YouTube 原生控制與其他 UI。僅修改一條手機版 CSS；語法檢查及 GitHub 回讀通過，尚未實際瀏覽器驗證。

## 2026-12-16 補充更新（42090c2）
- 手機及電腦共用的播放三角形 SVG 向右平移 2px，補償按鈕陰影造成的視覺偏差；暫停 Icon、按鈕大小、外框、陰影、播放事件均不變。JavaScript 語法檢查及 GitHub 回讀通過，尚未實際瀏覽器驗證。

## 2026-12-16 補充更新（b680c16）
- 等待點歌時，手機及電腦播放控制列的停用按鈕保持原色（opacity:1）；保留 disabled 行為，避免無歌時誤操作。有歌時的停用樣式及其他按鈕不變。JavaScript 語法檢查及 GitHub 回讀通過，尚未實際瀏覽器驗證。

## 2026-12-16 等待畫面更新（52be81b）
- 使用使用者上傳的 544ED660-0F2B-4DAE-AA9C-3213B6E232F4.png 替換等待畫面舊插畫，object-fit:contain，保留點第一首歌按鈕及原有歌曲狀態切換。語法及回讀檢查通過，尚未實際瀏覽器驗證。

## 2026-12-16 更新（351946e）
- 等待畫面使用新上傳 PNG 78F41770-B253-4EA0-963A-8E9BA5E9A497.png，移除混色及遮罩，保留背景與獨立按鈕排版。
- B7 切歌後持續播放確認門檻由 1000ms 改為 500ms；其他同步間隔不變。語法及回讀通過，尚未驗證 PNG alpha 或實際播放。

## 2026-12-16 更新（ff2f626）
- 歌單固定高度：桌面 88dvh、手機 92dvh；三分頁內容獨立滾動，標題及分頁固定。
- 四個 dialog 初始焦點改為標題，避免關閉按鈕自動高亮；點歌搜尋框不再自動聚焦，保留鍵盤焦點提示。
- 前序更新：566cf44 放大等待圖片；30be2ec B7 持續播放確認改為 100ms。
- 語法及回讀檢查通過，尚未實際瀏覽器驗證。

## 2026-12-17 最新進度（以本節覆蓋前文過時描述）
- a1bfbca：等待畫面須待 Firebase 初始歌單及索引確認才顯示，避免有歌時刷新閃現。
- ddd6083：歌曲名稱 HTML entity 解碼；f675a66：搜尋分頁重設及 API 錯誤提示；840e32d：點歌視窗固定高度；72084e4：歌單加入共用搜尋分頁。
- c5ca95c：移除焦點外框（鍵盤焦點提示亦受影響）；7881992：接下來加入卡片；96c0151：LRCLIB 移除自訂 User-Agent，尚未確認手機網路根因。
- 095ad0b：手機 QR 按鈕移至右上；4d6d5b0、2608596、dfbed4e、e8d86fd：手機現正播放排版、兩行省略、半開唱片、歌名同步移動及米白中心環；9f8b2d6、7d98974、ee0df7a、d762337、5aa5ad1：封套細硬陰影、圖層及標題 Icon；ba01c6b：限制橫向溢出。
- 7fbfad6：即時歌詞雙色同步描邊、三點倒數由右至左消失；2225c8b：裁切過渡平滑化及放大提示點；5a690ba：即時歌詞可見描邊 2px；2b7224f：控制台標籤改為即時歌詞大小；dad182a：完整歌詞黑色描邊 2px。
- 540308f、e82d49e：修復即時歌詞 DOM 高亮及同步回退，使用者確認恢復；根因未完全確認。
- 7d8f890：手機五個獨立圓形控制按鈕、G3-D 復古推桿；1a9284b：移除控制列殘留陰影，音量區高度 44px；1bd1ef3：手機卡片統一奶油色 #f8eddd。
- 638a236、cc3a19c、9759751：曾試驗 C、B、G1 卡片內部分隔，均已撤回，不屬於現行設計。
- 838a821：依使用者要求將 index.html 完整還原至 1bd1ef3281935da046774de570155b9ced07cbf5，內容 SHA ac4becdb55f5e0d70d67ba756099ac5fdcf9f413 完全一致。保留 Git 歷史，未修改 Firebase 或其他資產。
- 現行手機版：所有卡片奶油色背景，不設新增米白內框；保留五鍵控制、G3-D 推桿、44px 音量區及原有唱片動畫。電腦版保持原樣。
- 驗證：還原檔案 SHA 一致、inline JavaScript 語法通過。尚未實際驗證 GitHub Pages 部署、iPhone 播放、歌詞同步及跨裝置行為。


### 2026-12-17 — Mobile A2 card separation
- Previous production commit `42859be`: individual upcoming song cards use `#fffbf1`.
- UI commit `7184d53dca260106e6fc664e912c75d608b8ee1e`: mobile-only (max-width 768px) paper background behind the existing artwork/title grid row, using a non-interactive grid pseudo-element with 11px radius; controls and volume remain on the original cream background. Complete lyrics container uses paper background and 11px radius, with no added border or shadow. Upcoming queue remains unchanged (no shared paper content area).
- Existing HTML, JavaScript, animation and desktop CSS unchanged. Existing mobile channel visibility retained. Source diff checked; live browser/iOS and Firebase playback regression tests remain pending.

## 2026-12-17 A2.1 方案 B 均衡留白（8f02fc8）
- 手機版現正播放：標題下方 8px、唱片上下 10px、控制列間距 16px；米白區與完整歌詞區統一左右 inset 2px（相對卡片原有 padding），完整歌詞較前版增加 4px 左右外距。現正播放為對齊歌詞區，實際左右外距較 A2 增加 8px，而非預覽的 4px。
- 完整歌詞標題下方 10px，保留 11px 圓角、原有歌詞描邊及滾動邏輯。接下來、電腦版、HTML、JavaScript、Firebase 不變。
- 尚未實際驗證手機瀏覽器排版、唱片動畫及 GitHub Pages 部署。

## 2026-12-17 手機版 A2.1 邊框方案 D（da61d5c）
- 現正播放米白區及完整歌詞容器新增 1.5px #362219 內描邊及 2px 2px 同色硬陰影（使用 inset box-shadow 模擬實線邊框，避免改變盒模型尺寸及留白）。保留 11px 圓角及 A2.1 全部間距。
- 接下來、電腦版、HTML、JavaScript、唱片動畫、Firebase 均不變。僅修改兩條手機 CSS；尚未實際驗證 iPhone 渲染及 Pages 部署。

## 2026-12-17 手機歌名右側留白（42b82fc）
- 參考 1bd1ef3 的 deck 右側 padding 12px（359px 以下 8px），現有米白區右邊緣向內 2px，故歌名 padding-right 設為 14px／10px，以米白區外緣計算還原 12px／8px 留白。僅手機歌名 CSS 改動，保留動畫及其他設定。實機顯示尚未驗證。

## 2026-12-17 現正播放上下留白方案 B（2d34f75）
- 手機版現正播放米白區上下內距由 10px 增至 16px；第二列高度由 cover + 28px 改為 cover + 40px，增加 12px。保留唱片尺寸、歌名右側留白、邊框、硬陰影、標題與控制列外距及無封面狀態。其他 CSS、HTML、JS 不變。
- 尚未實機驗證或確認 Pages 部署。

## 2026-12-17 設定名稱更新（d757afa）
- 將控制台入口按鈕及彈窗標題改為「設定」，保留 Icon、ID、樣式及功能。重置失敗訊息中的控制台指瀏覽器開發者控制台，維持原文。未實機驗證 Pages 部署。

## 2026-12-17 現正播放左右對稱留白 B（dcffee8）
- 手機米白區左右邊緣相對 grid 向內 2px，唱片左 margin 與歌名右 padding 統一 14px，對應區域外緣 12px；唱片欄增加 6px 補償位移，保留原有動畫變數、歌名裁切及上下 16px 內距。取消窄屏右側 10px 特例。
- 其他卡片、桌面及 JS 不變；尚未實機驗證動畫及部署。完整歌詞大小設定未包含於本次。

## 2026-12-17 完整歌詞大小設定（943c223）
- 設定彈窗新增獨立完整歌詞 fieldset，70–150%、步進 5%、預設 100%、即時百分比與恢復預設按鈕。
- localStorage `siamKtv.fullLyricSize` 本機保存，讀寫失敗時仍可調整；不寫入 Firebase。
- 在原完整歌詞測量及換行演算法加入比例，沿用原描邊、填色、高亮及自動跟隨；100% 保留原計算。純文字歌詞亦套用比例。影片即時歌詞及大螢幕不改。
- 已回讀核對設定及程式碼，尚未進行實機與 Pages 部署驗證。

## 2026-12-17 完整歌詞高度穩定（c6e5503）
- 將完整歌詞容器由僅 max-height 改為固定相對視窗高度：桌面 48vh、手機 38dvh，保留原高度上限及內部捲動，使用 border-box。
- 歌詞載入、換行、高亮、大小設定不再因內容高度改變而推動下方卡片；無歌詞時亦保留高度。未修改同步、描邊、動畫或其他卡片。
- 尚未實機驗證；手機動態視窗高度變化仍可能影響容器高度。


### 2026-12-17 — 影片待機畫面：DVD 方案 C
- index.html commit: `aff046a29409823c8445aa596229b474349b552c`。
- 純黑背景，單行「點歌啦契弟」SVG 字形 skewX(-17)、垂直縮放 .8、描邊 1.3；下方扁平 CD（rx 96、ry 8）。
- Logo 斜向移動、碰邊反彈及八色輪換；有歌曲時取消動畫，保留 Firebase 初始隊列與索引就緒判斷。支援 reduced motion。
- 移除待機圖片及畫面內點第一首歌按鈕；原有頁首點歌入口不變。其他卡片（包括現正播放）不變。
- 已通過 inline JavaScript 語法檢查；尚未進行實機及 GitHub Pages 部署驗證。


### 2026-12-17 — 現正播放復古黑膠待機設計
- 功能提交：f178cba4f126652e6862d1467bd27b5b75b05e44。
- 無歌曲且 Firebase 初始隊列及索引就緒時，顯示暹羅貓 SVG 封套、黑膠紋理、純蜜糖黃色中心（無 SIAM KTV 文字）、反向弧形「冇點歌啊老細！」及 6 秒旋轉，沿用 B7 唱針與排版。
- 顯示等待點歌及加入歌曲，開始播放；有歌曲時退出待機並回復原 B7 歌曲封面及動畫。支援 reduced motion；不修改播放器、Firebase 資料或 DVD 待機畫面。
- 手機與桌面沿用各自既有尺寸；已通過 JavaScript 語法檢查，尚未實機驗證及確認 Pages 部署。


### 2026-12-17 — 待機唱片封套還原原有暹羅貓圖片
- 功能提交：245c013b90fcf65e781cf77fb7100319d8feb259。
- 僅將 b7IdleSleeve 改為原影片待機使用的 `78F41770-B253-4EA0-963A-8E9BA5E9A497.png`，移除新繪 SVG 封套；沿用原封套 object-fit:cover。
- 黑膠、旋轉、唱針、DVD 待機及其他功能不變。已確認資源存在及 JavaScript 語法通過；尚未實機檢查裁切效果或部署。


### 2026-12-17 — 待機封套使用網站左上角原版 Logo
- 功能提交：7858d2b93ea531889c8db85afe7c11b3b7914691。
- 直接 clone header h1 svg，保留原圖路徑、顏色及 156×144 viewBox；置中於 180×180 米白色 #fffbf1 SVG 封套，左右 12、上下 18 單位留白，完整比例不裁切。
- 僅替換 b7IdleSleeve，黑膠及其他功能不變。JavaScript 語法檢查通過，尚未實機驗證及確認 Pages 部署。


### 2026-12-17 — 黑膠反光移除及 DVD 文字縮小
- 功能提交：e09dc5df7b71a56a85ccad98170cc784c3544011。
- 移除待機黑膠 SVG 的兩側扇形反光 path，保留黑膠底色、紋理、中心、外圈文字及旋轉。
- DVD 文字群組以 (105,45) 為中心縮放至 85%，保留原斜體及壓縮比例；CD 橢圓、Logo 容器、反彈轉色動畫不變。
- 已通過 JavaScript 語法檢查，尚未實機驗證及確認 Pages 部署。


## 2026-12-17 待機封套方案 S（d5f389b）
- 按互動預覽替換共用 b7IdleSleeve 為奶油白錄音帶 SVG：暖米色背景 #f1dfbf、奶油白帶身 #fffbf1、香檳金標籤 #e4c18d、雙轉軸及 SIAM / C90 / SIDE A / STEREO CASSETTE 字樣。
- 僅替換無歌曲時的方形封套圖像；保留頁首暹羅貓、黑膠、唱針、動畫、排版、控制及資料同步。無新增外部資源。
- inline JavaScript 語法檢查及 GitHub index.html 回讀一致；尚未實際瀏覽器或部署驗證。


## 2026-12-17 完整歌詞待機提示及穩定高度（b97b3e2）
- 未點歌提示「點歌後會在這裡顯示歌詞」重用 full-lyrics-not-found 置中樣式，水平及垂直置中。
- 手機完整歌詞高度及最大高度由 38dvh 改為 38svh（38vh 相容回退），避免瀏覽器工具列收合造成動態高度變化；桌面 48vh 不變。
- 保留歌詞滾動、同步、字級及自動跟隨；未修改其他功能或資料。inline JavaScript 語法及 GitHub 回讀通過；尚未實機驗證滑動問題是否完全解決。


## 2026-12-17 接下來待機提示置中（756eb91）
- 僅將 #nextSongDisplay .empty-queue 的 text-align:left 改為 center，手機及桌面提示「還沒有下一首，點歌加入歌單」水平置中，其他樣式及功能不變。
- JavaScript 語法及 GitHub 回讀通過，尚未實際瀏覽器驗證。


## 2026-12-17 DVD 待機文字縮小（284aba1）
- 「點歌啦契弟」文字以現有尺寸再縮小 30%，SVG scale(.85) 改為 scale(.595)，保留中心縮放基準、CD 尺寸、顏色及反彈動畫。
- JavaScript 語法及 GitHub 回讀通過，尚未實際瀏覽器驗證。


## 2026-12-17 現正播放初始載入修正（72c1467）
- 初始 b7-loading 隱藏未就緒的歌名及封套，手機保留正常內容列高度；Firebase queue/index 均就緒後同步封套再解除隱藏。
- 無封套時修正歌名寬度及 inline-size containment，避免文字擠成直列。正常播放及待機設計不變。
- JavaScript 語法及 GitHub 回讀通過，尚未實機驗證慢速載入。


## 2026-12-17 彈跳暹羅貓 Loading M（6726662）
- 原有頁首貓咪 SVG 路徑複製至獨立載入區，加入彈跳、搖尾、眨眼、口水伸縮及三點動畫，保留原 Logo。
- 沿用 b7-loading 及 Firebase queue/index 就緒判斷，無固定等待時間；手機維持既有內容列高度，桌面載入區最低110px，支援 reduced motion。
- 正常封套、播放及資料不變；JavaScript 語法及 GitHub 回讀通過，尚未實機或部署驗證。


- 方案 M 重新發布兩次：e80e7982262187b4a1281b4a3a540e9141ff71dc、5496cee7862b4a37804491e300a3146cb27bf978。兩次回讀一致，僅更新部署註解，未改動畫或功能；Pages 部署尚未驗證。


## 2026-12-18 DVD 待機 KTV Logo（ae47635）
- 採用最新預覽：中文下移4 SVG單位（基線47），KTV字距-9（字母中心-29/0/29），大小100%，17度斜體，中文黑描邊3.5。
- 光碟半徑62/5，中心孔15/1.75，中心105/56。保留原碰撞、變色、黑背景及載入邏輯。
- 增加專用CSS避免既有文字stroke覆蓋中文黑描邊。JS語法及GitHub回讀通過，未實機或部署驗證。


## DVD 可見邊界碰撞修正（5640d68）
- 以 SVG getBBox 及 viewBox 縮放計算四邊碰撞，排除透明留白；保留 Logo、速度、顏色及其他功能。getBBox 預設不含描邊，可能有細微差異。JS 語法及回讀通過，未實機驗證。


## 2026-12-18 統一彈窗 A / 歌單 A2（af9dd44）
- 歌單、點歌、設定統一復古外框、按鈕、卡片及陰影；歌單使用共用膠囊分頁及頂部本地篩選。
- 移除歌單獨立 YouTube 搜尋分頁，點歌保留 YouTube 搜尋與連結；篩選期間暫停拖曳避免索引錯誤，清除恢復。保留原資料及操作。
- JS 語法及回讀通過，未實機或部署驗證。測試：https://kaneki20021026.github.io/ktv/?v=af9dd44


### 2026-12-18 — 歌單搜尋及 UI 更新
- Commit: `94d7e1c2da69eaf8a4590c6f53f4d36815ded166`
- 採用 I / I1 內嵌搜尋框，歌單頂部直接使用原有 YouTube 搜尋、分頁及點歌功能；搜尋結果與點歌視窗共用 DOM，移除本地篩選。
- A2 膠囊分頁 B：中文置中、數字獨立靠右；恢復待唱縮圖，歌曲列固定 67px、單行省略號，移除歌單標題圖示，刪除垃圾桶、再點及加入加號。
- 保留原有 Firebase、排序、播放、歷史及貼上連結流程。已讀回原始碼並通過 inline JS 語法檢查；未進行實機、YouTube API 或 Pages 部署驗證。


### 2026-12-18 — 歌單間距修正
- Commit: `1e8d03185246022138e691a85d5c8083bcaa0668`
- 搜尋按鈕鎖定 36×36px，搜尋框內距 5px，避免全域尺寸影響。
- 手機待唱列左內距 9→4px，拖曳把手水平內距 4→1px，後續內容同步左移，右側刪除按鈕及列高度不變。
- JavaScript 語法檢查通過；未進行實機或部署驗證。


### 2026-12-18 — 歌單操作改善
- Commit: `734539b71b50bf6ddf7fe893581bb0fd528ed526`
- 刪除、再點及搜尋加入按鈕鎖定 31×31px，保留原有圓角配色。
- SortableJS 移除限定拖曳把手，整個待唱歌曲列可拖曳，觸控長按延遲 250ms，排除按鈕等互動元素，保留原有排序及 Firebase 儲存流程。
- JavaScript 語法檢查通過；未實機驗證觸控及部署。


### 2026-12-18 — 統一彈窗 UI 修正版
- Commit: `fe1f49b550a55c43b24ccb8abbfa17c8ae500e1f`
- 移除點歌及設定標題 Icon，三個彈窗關閉按鈕鎖定 32×32px 正圓形。
- 點歌搜尋框套用 I/I1，搜尋按鈕 36×36px，載入完成恢復 SVG；保留原有 YouTube 搜尋、分頁及連結功能。
- 設定現正播放摘要固定 67px、歌名單行省略號；沿用原有歌曲列 67px、加入按鈕 31×31px 規格。
- JavaScript 語法檢查通過，未進行實機或部署驗證。


### 2026-12-18 — 設定歌曲圖片放大
- Commit: `9ab1948750710c4da5218bbe5c8628fcfefeb404`
- 設定現正播放縮圖寬度 62→124px，高度 78px（維持16:10），摘要卡高度 67→98px，歌名仍單行省略號。修正縮圖 class 位於容器本身的 CSS 選擇器。
- 其他彈窗不變；JS 語法檢查通過，未實機驗證。


### 2026-12-18 — 設定現正播放文字排版
- Commit: `8d371c56fd23de65cb0d3b0a309e047215371cae`
- 現正播放標籤與縮圖頂部對齊，歌名最多兩行，超出省略；標籤與歌名間距4px。
- 保留124×78px縮圖及98px摘要卡高度，其餘不變。JS語法檢查通過，未實機或部署驗證。


### 2026-12-18 — 設定現正播放垂直置中
- Commit: `c14a76f95cecbaf394fc10755a3493409963e93a`
- 文字整體 align-self 改為 center，保留兩行省略、4px 間距、124×78px 圖片及98px卡片高度。
- JS 語法檢查通過，未實機或部署驗證。


## 2026-12-18 — F3-I K2 settings redesign
- Implementation commit: `ca88a9a6a1684e24eb2406c2c352be9024aeb0fd`.
- Settings-only paper cards, icon-only cassette transport, red play/pause linked to existing player and Firebase control handler. Previous/next/shuffle disabled keys remain depressed, opaque #FFE5B8; active selection #FFC675. 6px depth, 10px transport radius, 1.5px outline #403A35, side #654631; pressed outline #362219.
- Merged lyric settings, retro faders with value display, existing caption preferences and full lyric scale retained; master-device status card and existing synchronization actions retained. No preview test controls shipped.
- Inline JavaScript syntax and duplicate HTML ID checks passed before commit. Live browser, YouTube/Firebase integration and Pages deployment not verified.


### Settings regression fixes — 2026-12-18
- Commit `c05bae3e871c665e8395344934b9cef6cbb782e7`: override active switch background/shadow; restore main G3-D 5px track, 44px touch area, 16x24px thumb; refresh settings song metadata immediately on playSong and current-song UI updates; clear stale thumbnail when empty.
- Inline JS syntax passed. Actual iOS rendering and live playback not yet verified.


## 2026-12-18 B7 唱針奶油米白方案 A（15012bb）
- 功能提交：15012bb93314a7229d02188ab9dc37ebb4261bb2。
- 僅修改共用 b7Needle SVG 三個色值：唱臂 #FFF4DB、轉軸外圈 #EBD8B9、唱頭 #D1BFA2。保留原深啡描邊、轉軸中心、形狀、尺寸、位置、動畫及其他程式。
- GitHub 原始碼回讀一致；未實機驗證或確認 Pages 部署。
- 測試：https://kaneki20021026.github.io/ktv/?v=15012bb


## 2026-12-18 B7 唱針針尖垂直修正（310c89d）
- 僅修改 b7Needle 最尾端 path 向量，補償播放時唱臂 -14° 旋轉，使針尖垂直向下；保留起點、原長度（√20）、1.8 描邊、米白配色、唱頭角度及所有動畫。
- 原始碼回讀一致；未驗證 Pages 部署或實機播放。
- 測試：https://kaneki20021026.github.io/ktv/?v=310c89d


## 2026-12-18 B7 針尖與唱頭中軸對齊（07e14a4）
- 取代畫面垂直補償方案：針尖從唱頭底部中央 (76,74) 延伸至 (76,80.5)，共用唱頭 rotate(35 76 65)，長度 6.5 SVG 單位、描邊 1.8。
- 保留唱頭、米白配色、唱臂、播放與待機動畫及其他功能。原始碼回讀一致；未驗證實機或 Pages 部署。
- 測試：https://kaneki20021026.github.io/ktv/?v=07e14a4


## 2026-12-18 B7 針尖縮短（5b8dde9）
- 僅將針尖終點由 (76,80.5) 改為 (76,78.5)，長度 6.5 → 4.5 SVG 單位；保留唱頭中軸、35° 旋轉、1.8 描邊、配色及所有動畫。
- 原始碼回讀一致；未驗證實機或 Pages 部署。
- 測試：https://kaneki20021026.github.io/ktv/?v=5b8dde9


## 2026-12-18 方案 C 卡式開關（affa09c）
- 統一影片顯示歌詞、預告下一句、自動播放及自動跟隨；OFF 米白立體、ON 蜜糖黃下沉，深啡側面 #654631、描邊 #403a35。
- 保留原有 ID、位置、文字、事件及狀態；showNext 保留原生 checkbox 並以相鄰 span 顯示外觀。窄屏首頁開關縮至 45px，其他為 53px。
- JavaScript 原文未改；原始碼回讀一致。未驗證實機或 Pages 部署。


## 2026-12-18 首頁 A 細型復古滑動（f015370）
- 自動播放、自動跟隨改為 38×18px 滑動開關，1.3px 深啡描邊、米白圓形滑塊，ON #ffc675、OFF #e6d5bd，移除立體陰影及 ON/OFF 文字。
- 設定頁兩個歌詞開關維持 C 卡式；HTML、JavaScript、原有位置與事件不變。原始碼回讀一致；未驗證實機或 Pages 部署。


## 2026-12-18 B7 拖動進度防誤收回及首頁開關描邊（bc242d9）
- 同一影片非播放狀態時，只有顯示 0:00（0–<1s）、最後 2 秒（單曲循環原例外保留），或明確由站內控制鍵／遠端同步要求暫停，才觸發收回；中段緩衝及未確認來源的 PAUSED 保持唱片與唱針位置。YouTube 原生暫停與拖動回報可能相同，故中段原生暫停不觸發收回。
- 原有切歌、唱片動畫時長及唱針時序不變。首頁自動播放／自動跟隨外框由 1.3px 改為 2px，尺寸、顏色及設定頁不變。
- 11 項收回條件測試通過、1 段內嵌 JS 語法檢查通過、原始碼回讀一致。未驗證實機 YouTube 或 Pages 部署。


## 2026-12-18 首頁 A1 均衡比例（e0bdf14）
- 自動播放及自動跟隨：38×22px、2px 外框、11px 圓角、滑塊中心線半徑 7px、1.5px 描邊；保留米白滑塊、蜜糖黃開啟、米啡關閉及無立體陰影。
- 僅替換首頁開關 CSS，設定頁 C 卡式按鍵、HTML、JavaScript 及 B7 防誤收回修正不變。原始碼回讀一致；未驗證實機或 Pages 部署。


## 2026-12-18 B7 原生暫停確認（f229011）
- YouTube PAUSED 持續 500ms 且影片 ID、實際播放器狀態仍一致時收回；離開 PAUSED、切歌或待機取消計時。站內／遠端明確暫停保留立即收回。保留 0:00、最後 2 秒、單曲循環例外、原動畫及 A1 首頁開關。
- 12 項模擬條件／計時測試通過，1 段 JS 語法檢查通過，原始碼回讀一致。YouTube 原生拖動若持續回報 PAUSED 超過 500ms 仍可能誤判，實機及 Pages 部署未驗證。


## 2026-12-18 歌詞設定 B1-A 恢復預設（3f95601）
- 原 resetFullLyricSize 按鈕移至歌詞設定標題右側，文字改為恢復預設；85×25px、1.5px 描邊、6px 圓角、3px 深啡側面、15.6px 圓形復原 SVG、5px 間距、11px/750 字體，按壓蜜糖黃下沉。
- 原重設範圍（完整歌詞大小）及 JavaScript 完全不變；JS 語法檢查通過，原始碼回讀一致。未驗證實機或 Pages 部署。


## 2026-12-18 六項歌詞預設（38cf62b）
- 預設影片歌詞 ON、疊在影片上、即時大小 8、底部留白 2、預告 OFF、完整大小 85%。B1-A 恢復預設一次重設六項，沿用現有 UI、歌詞更新及 localStorage；新增影片歌詞開關持久化，既有已儲存值保留。
- 首次初始化、舊設定保留、六項重設及開關儲存模擬測試通過，JS 語法通過，原始碼回讀一致；實機及 Pages 部署未驗證。


## 2026-12-18 D 歌詞平滑描邊（3575567）
- 即時歌詞黑邊、演唱高亮原有白邊及完整歌詞黑邊改為 32 方向、半徑 2px、零模糊 text-shadow，取代 4px text-stroke，避免尖角延伸。保留原有填色、高亮裁切、字重、尺寸、換行及同步。
- 32 方向半徑驗證、JS 語法、JS 原樣保留及原始碼回讀通過；未驗證 Safari 實際渲染、效能及 Pages 部署。


## 2026-12-18 D2 混合描邊修正（344aca0）
- 因 iPhone 實測 D 黑邊消失，恢復 1px 基礎 text-stroke，保留 32 方向半徑 2px 零模糊輪廓；即時 caption-base 與完整 full-lyric-fill 直接套用黑邊，避免只依賴底層合成；演唱高亮保留白邊及原裁切。
- JS 原樣保留、語法及原始碼回讀通過；Safari 根因、實機效果及 Pages 部署尚未驗證。


## 2026-12-18 首頁開關文字顏色修正（79c980a）
- 僅自動播放及自動跟隨 A1 開關固定文字 #362219，覆蓋 hover、active、focus、focus-visible、開關狀態，避免觸控後殘留 hover 啡色；保留原焦點提示及開關樣式。
- CSS 修改範圍核對、JS 語法及原始碼回讀通過；未驗證 iPhone 實機或 Pages 部署。


## 2026-12-18 移除歌單搜尋列（23a0319）
- 移除歌單搜尋列、結果分頁、專屬 CSS 及事件；搜尋結果與分頁固定留在點歌視窗，移除共用 DOM 搬移及已刪除搜尋按鈕的 loading 引用。
- 保留首頁、點歌 HTML、待唱／全部／歷史及既有操作。JS 語法、殘留引用與回讀檢查通過；實機及 YouTube API 未驗證。


## 2026-12-18 統一點歌搜尋（0d3b82e）
- 移除兩個點歌分頁，統一搜尋及貼上影片連結；使用 YouTube videos API 取得單一影片，沿用加入按鈕。
- B 右上「已點」標籤以待唱 queue.slice(currentSongIndex+1) 判定，D 箭頭分頁使用真實 token。
- JS 語法與原始碼回讀通過；實機及 API 未驗證。


## 2026-12-18 已點標籤配色 C（156c222）
- 僅將右上角已點標籤背景改為 #FFC675，保留文字及外框 #362219、尺寸、位置與待唱判定邏輯。原始碼回讀核對通過。


## 2026-12-18 即時點歌搜尋（aa017fd）
- 搜尋框16px，保留viewport及手動縮放；600ms debounce、IME composition、貼上影片連結即時查詢、按鈕及Enter立即搜尋。
- AbortController及請求序號防止過期結果覆蓋，同一查詢去重，清空時重設結果及分頁。
- JS語法及回讀通過，實機及YouTube API未驗證。


## 2026-12-18 搜尋清空按鈕（1e5d69e）
- 獨立深啡色 SVG X，無背景、外框及陰影，搜尋鍵左側，有內容才顯示；隱藏原生清除按鈕。
- 清空取消計時及請求、重設結果及分頁，保留16px與600ms即時搜尋。JS語法及回讀通過，實機未驗證。


## 2026-12-18 零延遲即時搜尋（ea88032）
- 移除600ms debounce等待，已提交輸入立即查詢；保留IME、去重、取消請求、過期結果防護及原有UI。JS語法及回讀通過，實機與API未驗證。


## 2026-12-18 完整歌詞括號排版（8b0c5a2）
- 半形及全形括號組合優先整組換行，內側2px、同行主歌詞間隔3px；超長組合可換行。雙圖層使用相同渲染，原始歌詞及影片字幕不變。
- JS語法、模擬寬度案例及回讀通過，實機未驗證。


## 2026-12-18 歌詞同步權限修復（6a07756）
- 全域監聽撤銷本地session及定時器；手動建立唯一session，500ms心跳以Transaction驗證權限及10秒有效期，使用Firebase伺服器時間，斷線撤銷本地權限、重連只讀驗證。
- 保留原UI、歌單及播放控制。10項純函數競態條件模擬、JS語法及回讀通過；未連接正式Firebase測試，所有舊版頁面需重新整理，舊版無條件寫入仍可覆蓋資料。


## 2026-12-18 A5 全站自製提示視窗（4643977）
- 方案A復古卡片，44px無底框圖示，紅色#D64C40警告、綠色#608B50剔號；手機及桌面置中。
- 取代11個alert及4個confirm呼叫（無prompt），共用Promise佇列，取消、Escape、外部點擊及焦點恢復；保留既有dialog及操作邏輯。
- JS語法、原生呼叫掃描及回讀通過；實機與Firebase未測試。


## 2026-12-18 G1 + Q3-R4-A + N3 娛樂控制（edab152）
- 手機播放音量展開後顯示三分類、白色立體鍵、N3 彈幕、獨立音效拉桿及八段實際 Web Audio RMS 電平。R4-A 停止鍵 50×23px、4px 側面、#E77E70、白色方形及文字；無重設或速度控制。
- 原創合成測試音效，48 聲源及 240 畫面元素上限，支援重疊；停止只清除娛樂內容。獨立 entertainment_events_v1 Firebase 事件、時間戳、去重、短效事件及離線本機模式；遠端音效只在已解鎖桌面播放，發送端本機亦播放。音量於放手時同步。
- JS 語法及 index.html 回讀一致。未驗證正式 Firebase 規則、跨裝置音效、實機排版或 Pages 部署；合成音效並非真人錄音。


## 2026-12-18 娛樂功能主裝置專屬輸出（66e1b88）
- 移除發送端本機執行，改用 entertainment_events_v2，事件綁定有效歌詞主裝置 session_id，只有持有本地有效 session 的主裝置接收，不以螢幕尺寸判定。去重、8秒有效期、重連過期防護；換主、重置、斷線清除效果，未設定主裝置使用自製提示。
- entertainment_meter_v2 同步主裝置實際音效 RMS 八段電平及音量；控制端驗證 session、裝置、時間戳，過期歸零。保留 UI、歌曲及歌詞同步原碼；音量放手同步。
- JS 語法及原始碼回讀通過；正式 Firebase 規則、跨裝置及 Pages 部署未驗證。所有裝置須刷新；舊版事件不相容，瀏覽器音效仍需主裝置手勢解鎖。電平不含 YouTube 音訊。


## 2026-12-19 — V4-T1 錐形雙彩炮
- index.html commit: `4f8d58bf5ead02b1f43ecd431a9d9175135dbcac`。
- 僅替換彩紙特效（visual index 0）：沿用確認的 V4 截圖還原動畫，炮口 60、炮底 30，金紋沿錐形輪廓裁切。左右各 95 粒，獨立配色，3 秒粒子動畫，炮身 2.3 秒內同步收回；連按疊加彩紙，不增加炮身。
- Canvas 隨播放器尺寸及 DPR 調整，最多保留 20 次粒子發射；停止、主裝置失效或動畫結束時清理。其他七款特效、音效、彈幕、歌曲、歌詞及 Firebase Rules 不變。
- JavaScript 語法檢查通過；實機跨裝置及 Pages 部署仍待確認。


## 2026-12-19 — 遙控模式及自動播放預設 OFF
- 功能提交 `27110e9eb9ea08d4961893dc4c831dc0df2b6512`。
- 有有效主裝置且本機非主裝置、自動播放 OFF：本機影片暫停，阻止 iframe 點擊及遠端廣播啟動；播放鍵以現有 lyrics_sync Session ID 交易發送目標指令，主裝置驗證有效期及去重後執行。即時歌詞暫時隱藏，不覆寫偏好；完整歌詞保留。
- 主裝置心跳附帶實際播放狀態、影片 ID、長度、循環及暫停確認；非主裝置 B7 動畫使用主裝置資料，沿用原動畫規則。主裝置失效或切換時重新判斷模式。
- 首次使用及恢復預設自動播放 OFF，既有 localStorage 設定保留。音量更新不再附帶本機播放狀態，以免遙控設備暫停狀態誤控制主裝置。
- 無新增 Firebase 節點或 Rules；JavaScript 語法及提交回讀已檢查。跨裝置、YouTube 自動播放限制及實際 Pages 部署待測；所有設備應刷新至同一版本。


### 2026-12-19 — 遙控模式初始化緊急修正
- `1eb80726abc4b7ecda6c0a0f5d2fa2ba806b75f5`：將 lyricsConnected 等同步狀態宣告提前至字幕初始化之前，避免 initCaptions → setLyricsOverlay → remoteOnly → followerSession 存取尚未初始化的 let 變數而中斷整個腳本。保留遙控功能及其他設計。語法檢查通過，實機及部署待確認。

## 2026-12-20 — V7 畫面特效正式版

- 功能提交 [6972ba7](https://github.com/kaneki20021026/ktv/commit/6972ba7e043e3eddeb946c17fc280c32b0e53d70) 採用已確認的 V7。手機展開音量後進入「畫面特效」，按鍵圖案及名稱依序對應 visual 0–7。
- 八款各 3 秒，依序為星光彩紙、愛心、飛吻、掟雞蛋、貓咪、掉咪、冷場烏鴉、走音警察。彩紙採三段星光爆發，蛋白邊緣圓滑並會滴落，橘貓沿底邊探頭揮爪，掉咪採正面握咪、攤手、咪頭向右下墜的動作。
- 同款及混合連按時，第一個維持 100%，後續固定 90%，依現有特效位置尋找空位。畫面清空後重新由 100% 開始。共用一個 Canvas，最多同時顯示 10 組，超額時保留最先觸發的一組並替換第二早的一組。
- 沿用 `entertainment_events_v2`、`entertainment_meter_v2` 及 `lyrics_sync` 主設備 session。只有持有有效 session 的主設備執行，保留 8 秒時效及事件去重。停止、主設備失效或切換時清場。控制端與主設備都要重新整理，以使用一致的按鍵及動畫。
- 已通過內嵌 JavaScript 語法檢查、V7 預覽與整合版 144 組畫面逐像素比對，以及 Chrome 320–768px 七種寬度的按鍵排版檢查。兩個離線頁面模擬 Firebase，驗證主設備專屬顯示、連按、停止、過期及重複事件、錯誤 session、主設備撤銷、彈幕與音效指令。
- GitHub Pages 已成功部署。從[正式網址](https://kaneki20021026.github.io/ktv/?v=6972ba7)讀回的首頁與功能提交的 `index.html` 完全一致。
- 待實機驗證：正式 Firebase 跨裝置操作、iPhone Safari 效能，以及 YouTube 播放中使用特效與音效的表現。


## 2026-12-20 — A4 + D3 畫面特效按鈕
- 八款畫面特效按鈕改為 A4 黑色 SVG 線框，冷場烏鴉採 D3 圓潤輪廓及三條冷場線。保留原名稱及索引。
- 白色鍵帽按壓轉 #FFC675、下沉 3px、陰影 4px→1px、60ms 過渡；放開及快速點擊保留 180ms 回饋，長按保持下沉。僅畫面特效按鈕使用新回饋。
- 保留 36px 高度、四欄、手機 16/20px 圖示比例、原 V7 動畫及 Firebase 指令路徑；按壓計時不阻塞 emit。
- 已核對替換錨點及原指令路徑；尚未執行實機或瀏覽器測試。


## 2026-12-20 — 特效按鈕簡稱與圖示尺寸統一
- 掟雞蛋／冷場烏鴉／走音警察改為雞蛋／烏鴉／警察，保留索引及指令。
- 八款 SVG 保留 32×32 viewBox 及手機 16/20px 顯示尺寸；依實際圖形邊界等比例縮放至最長邊 26 單位並置中，不拉伸圖案。保留 A4 + D3 路徑與按壓回饋。
- 已核對修改位置，尚未完成實機測試。


## 2026-12-20 — G3-B + H1-A 彈幕
- 原有五色保留，新增淡紫第六色及第七個自訂色票；首次加號，確認後顯示色票，支援 HSV、HEX、取消及本機保存。
- 無框 A 字 20/32/44px，預設32，選中蜜糖黃；與色票同列。
- 三個固定快捷及最後成功手動傳送文字，本機保存，省略號但完整重發；快捷不覆蓋。
- 主設備驗證 HEX 與大小，舊指令兼容；保留原同步及音效控制。
- 靜態 JavaScript 語法檢查通過，未實機跨設備測試。


## 2026-12-20 — H1-B 自訂顏色重設
- 選色區關閉鍵左側新增17px逆時針 SVG，26px點擊範圍，深啡無框無陰影。
- 重設清除本機自訂色，還原加號並收起選色區；自訂色使用中回蜜糖黃，其他預設色保持不變。
- 保留其餘功能與樣式；JavaScript 靜態語法檢查通過，未實機測試。


## 2026-12-20 — H1-C 選色區底部等高
- 色票、HEX 輸入框、確定按鈕統一26px外框高度，保留8px間距及置中。
- HEX padding 0 7px，保留16px字體；確定鍵保留原配色、外框及陰影。
- 僅修改三項 CSS，JavaScript 語法檢查通過；未實機測試。


## 2026-12-20 — 設定彈窗邊框裁切
- 檢查發現設定彈窗仍由 dialog 本身捲動，標題使用 sticky；與歌單、點歌的獨立捲動結構不同，可能造成 iOS 合成層邊框穿透。
- 設定改為固定標題與獨立內容捲動區，外層 overflow:hidden，保留原圓角、外框、陰影及內容寬度，內部預留3px陰影空間。
- JavaScript 未修改，靜態語法檢查通過；尚未實機確認 iOS 渲染。


## 2026-12-20 — L2 歌詞換句效能
- 以 0964954 還原後版本為基礎，不重新加入已撤回 P1。
- 本地及 Firebase 換句共用差異 class 更新，保留各自原倒數判定；拖曳跳句仍更新所有實際變化狀態。
- 完整歌詞最終字級與排版保留，移除逐幀 font-size transition，改文字 segment transform 240ms；行高在換句時一次變更。
- 自動跟隨合併至下一動畫幀，移除50ms及字級 transitionend 重複請求。
- JS 語法與差異更新基本測試通過；尚未實機驗證動畫、FPS、Firebase 或完整回歸。
