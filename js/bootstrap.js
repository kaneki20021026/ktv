            // ========================================
            // Firebase 配置
            // ========================================
            const firebaseConfig = {
                apiKey: "AIzaSyA_uBESf6A9gSP6CPhpIdISNKw5C5DHUuA",
                authDomain: "ktv-queue-system.firebaseapp.com",
                databaseURL: "https://ktv-queue-system-default-rtdb.asia-southeast1.firebasedatabase.app",
                projectId: "ktv-queue-system",
                storageBucket: "ktv-queue-system.firebasestorage.app",
                messagingSenderId: "152366647471",
                appId: "1:152366647471:web:d2936422e308c017b5ec5a"
            };

            // 初始化 Firebase
            firebase.initializeApp(firebaseConfig);
            const database = firebase.database();
            const queueRef = database.ref('queue');
            const currentIndexRef = database.ref('currentSongIndex');
            const historyRef = database.ref('history');

            // ========================================
            // 應用狀態管理 - 封裝所有全局變數
            // ========================================
            const mobileLyricsDevice = matchMedia('(max-width:768px)').matches;
            const AppState = {
                // 播放器相關
                player: null,
                isPlaying: false,

                // 資料相關
                queue: [],
                history: [],
                currentSongIndex: -1,

                // UI 相關
                currentTab: 'queue',

                // 歌詞相關
                lyrics: {
                    current: [],
                    updateInterval: null,
                    currentIndex: -1,
                    overlay: !mobileLyricsDevice,
                    songUrl: '',
                    requestId: 0,
                    autoScroll: true           // 自動跟隨滾動（預設開啟）
                },

                // 歌詞同步相關
                lyricsSync: {
                    isMasterDevice: false,          // 是否為主要裝置
                    deviceId: null,                 // 當前裝置 ID
                    syncEnabled: false,             // 是否啟用同步
                    lastSyncTime: 0,                // 最後同步時間
                    syncInterval: null,             // 同步定時器
                    hasMasterDevice: false,         // 是否有其他主要裝置
                    masterDeviceId: null            // 主要裝置 ID
                },

                // 搜尋相關
                search: {
                    results: [],
                    currentPage: 1,
                    nextPageToken: null,
                    prevPageToken: null,
                    currentQuery: ''
                },

                // 設定相關
                settings: {
                    autoplayEnabled: (() => {
                        const saved = localStorage.getItem('autoplayEnabled');
                        if (saved === null) {
                            localStorage.setItem('autoplayEnabled', 'false');
                            return false;
                        }
                        return saved === 'true';
                    })()
                },

                // Firebase 同步狀態
                sync: {
                    isSaving: false,
                    pendingUpdates: [],
                    // 記錄上一次從 Firebase 看到的播放狀態，避免音量更新誤觸發播放切換
                    lastRemoteIsPlaying: null,
                    hasSeenRemoteState: false,
                    // 最近一次本機寫入 player_state 的時間，用於忽略短時間內的回撥
                    lastLocalPlayerStateWriteAt: 0
                },

                // DOM 快取
                domCache: {
                    elements: new Map(),

                    get(id) {
                        if (!this.elements.has(id)) {
                            this.elements.set(id, document.getElementById(id));
                        }
                        return this.elements.get(id);
                    },

                    clear() {
                        this.elements.clear();
                    }
                },

                // UI 更新批次處理
                uiUpdateQueue: {
                    pending: new Set(),
                    rafId: null,

                    schedule(updateFn) {
                        this.pending.add(updateFn);
                        if (!this.rafId) {
                            this.rafId = requestAnimationFrame(() => {
                                this.flush();
                            });
                        }
                    },

                    flush() {
                        this.pending.forEach(fn => fn());
                        this.pending.clear();
                        this.rafId = null;
                    }
                }
            };

            const YOUTUBE_API_KEY = "AIzaSyBaHFfk-ewb5c9aZ_EghYjT_cxAO_WLZvY"; // YouTube API Key

            // 初始化裝置 ID
            AppState.lyricsSync.deviceId = getDeviceId();

            const playerControllerId = AppState.lyricsSync.deviceId + ':' + newSessionId();

            // Firebase 引用
            const lyricsSyncRef = firebase.database().ref('lyrics_sync');
            const playerStateRef = firebase.database().ref('player_state');

            // 監聽 Firebase 數據變化
            let initialQueueReady = false, initialIndexReady = false;
            // DVD screensaver: local visual only; no player or Firebase writes.
            const dvdIdle = {frame:0,last:null,x:18,y:12,dx:1,dy:1,color:0};
            const dvdIdleColors = ['#ffc675','#ff5353','#4f9cff','#4bdf9a','#e88bff','#f8e64b','#ffffff','#40dbe6'];

            // ========================================
            // 播放控制功能
            // ========================================

            let lyricsConnected=false, lyricsServerOffset=0, localLyricsSession=null, latestLyricsSession=null, lyricsWriteBusy=false, lyricsActionBusy=false;
            const byId = id => document.getElementById(id);
            const stage = document.querySelector('.player-section');
            const viewport = byId('player-container');
            let idleTimer;

            document.addEventListener('fullscreenchange', () => {
                if (!document.fullscreenElement) stage.classList.remove('fake-fullscreen', 'idle');
            });
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
                    stage.classList.remove('fake-fullscreen', 'idle');
                }
            });
            stage.addEventListener('pointermove', wakeScreen);
            stage.addEventListener('pointerdown', wakeScreen);
            byId('expandBtn').onclick = toggleFakeFullscreen;

            const lyricDefaults = Object.freeze({overlay:!mobileLyricsDevice,band:false,preview:false,size:8,gap:2,fullSize:85});

            // Measure only the displayed lines. A long line may wrap in a narrow portrait viewport.
            let fitFrame = 0;

            new ResizeObserver(scheduleCaptionFit).observe(viewport);
            // Ignore artwork insertions: only a row or section state change needs refitting.
            new MutationObserver(scheduleCaptionFit).observe(byId('lyricsSection'), {
                subtree:true, attributes:true, attributeFilter:['class']
            });
            new MutationObserver(scheduleCaptionFit).observe(byId('lyricsContainer'), {childList:true});
            // LRC gives line timestamps. Interpolate between lines rather than assuming word timing.
            let captionPaintLayer = null, captionPaintRatio = 0, captionPaintTime = 0;

            initCaptions();

            const fullLyricPanel = byId('fullLyricsContainer');
            // A long song should not hold a high-resolution bitmap for every line.
            const lyricLayers = window.IntersectionObserver && new IntersectionObserver(entries => {
                for (const {target,isIntersecting} of entries) {
                    if (target.parentNode !== fullLyricPanel) continue;
                    target.toggleAttribute('data-nearby',isIntersecting);
                    if (isIntersecting) {
                        if (!target.querySelector('[data-painted]')) paintFullRow(target);
                    } else if (!target.classList.contains('current')) releaseFullRow(target);
                }
            }, {root:fullLyricPanel, rootMargin:'320px 0px'});
            mobileLettering.addEventListener('change',()=>{
                scheduleFullLyricFit();
                scheduleCaptionFit();
            });
            const fullLyricSizeKey = 'siamKtv.fullLyricSize';
            let fullLyricScale = lyricDefaults.fullSize / 100;

            const fullLyricMeasure = document.createElement('canvas').getContext('2d');
            let fullLyricFrame = 0, fullLyricWidth = 0;

            let savedFullLyricSize = lyricDefaults.fullSize;
            try { savedFullLyricSize = localStorage.getItem(fullLyricSizeKey) || lyricDefaults.fullSize; } catch (_) {}
            setFullLyricSize(savedFullLyricSize, false);
            byId('fullLyricSize').addEventListener('input', event => setFullLyricSize(event.target.value));

            byId('resetFullLyricSize').addEventListener('click', resetLyricSettings);
            new ResizeObserver(()=>{
                const width=fullLyricPanel.clientWidth;
                if(width && width!==fullLyricWidth){fullLyricWidth=width;scheduleFullLyricFit()}
            }).observe(fullLyricPanel);
            if(document.fonts) document.fonts.ready.then(scheduleFullLyricFit);
            fullLyricPanel.addEventListener('transitionend',event=>{
                if(event.propertyName==='font-size' && event.target.classList.contains('full-lyric-line') && event.target.classList.contains('current')) followLine(event.target);
            });

            // B7 visual state is independent of the shared player and queue.
            const b7 = {shown:null,wanted:null,p:0,frame:0,phase:'closed',repeat:0,delay:false,readySince:null,waitTimer:0,ending:false,needleTimer:0,pauseRequested:false,pauseTimer:0,pauseConfirmed:false};

            matchMedia("(min-width:769px)").addEventListener("change",()=>b7Draw(b7.p));

            // Cache bounded, shared crop results. Never block the original artwork.
            const b7CropCache=new Map();

            // Reuse the actual header artwork, preserving its viewBox and proportions.
            const b7IdleSleeve = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><rect width=\"100\" height=\"100\" fill=\"#f1dfbf\"/><rect x=\"5\" y=\"5\" width=\"90\" height=\"90\" fill=\"none\" stroke=\"#b2946d\" stroke-width=\".8\"/><text x=\"10\" y=\"16\" font-family=\"Arial,sans-serif\" font-size=\"8\" font-weight=\"800\" fill=\"#362219\" text-anchor=\"start\">SIAM</text><text x=\"90\" y=\"16\" font-family=\"Arial,sans-serif\" font-size=\"7\" font-weight=\"800\" fill=\"#77543d\" text-anchor=\"end\">C90</text><rect x=\"9\" y=\"25\" width=\"82\" height=\"52\" rx=\"4\" fill=\"#fffbf1\" stroke=\"#362219\" stroke-width=\"1.2\"/><circle cx=\"13\" cy=\"29\" r=\"1.5\" fill=\"#b69b78\" stroke=\"#77543d\" stroke-width=\".4\"/><path d=\"M12 29h2\" stroke=\"#77543d\" stroke-width=\".6\"/><circle cx=\"87\" cy=\"29\" r=\"1.5\" fill=\"#b69b78\" stroke=\"#77543d\" stroke-width=\".4\"/><path d=\"M86 29h2\" stroke=\"#77543d\" stroke-width=\".6\"/><circle cx=\"13\" cy=\"73\" r=\"1.5\" fill=\"#b69b78\" stroke=\"#77543d\" stroke-width=\".4\"/><path d=\"M12 73h2\" stroke=\"#77543d\" stroke-width=\".6\"/><circle cx=\"87\" cy=\"73\" r=\"1.5\" fill=\"#b69b78\" stroke=\"#77543d\" stroke-width=\".4\"/><path d=\"M86 73h2\" stroke=\"#77543d\" stroke-width=\".6\"/><rect x=\"17\" y=\"31\" width=\"66\" height=\"13\" rx=\"1\" fill=\"#e4c18d\"/><text x=\"21\" y=\"40\" font-family=\"Arial,sans-serif\" font-size=\"7\" font-weight=\"800\" fill=\"#362219\" text-anchor=\"start\">SIDE A</text><text x=\"79\" y=\"40\" font-family=\"Arial,sans-serif\" font-size=\"7\" font-weight=\"800\" fill=\"#362219\" text-anchor=\"end\">90</text><rect x=\"17\" y=\"46\" width=\"66\" height=\"17\" rx=\"3\" fill=\"#362219\"/><rect x=\"30\" y=\"50\" width=\"40\" height=\"9\" fill=\"#8e755a\"/><circle cx=\"30\" cy=\"54.5\" r=\"8\" fill=\"#f5e7cd\" stroke=\"#362219\" stroke-width=\".8\"/><circle cx=\"30\" cy=\"54.5\" r=\"6.16\" fill=\"none\" stroke=\"#77543d\" stroke-width=\".8\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(0 30 54.5)\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(60 30 54.5)\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(120 30 54.5)\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(180 30 54.5)\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(240 30 54.5)\"/><rect x=\"28.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(300 30 54.5)\"/><circle cx=\"30\" cy=\"54.5\" r=\"2.24\" fill=\"#362219\"/><circle cx=\"70\" cy=\"54.5\" r=\"8\" fill=\"#f5e7cd\" stroke=\"#362219\" stroke-width=\".8\"/><circle cx=\"70\" cy=\"54.5\" r=\"6.16\" fill=\"none\" stroke=\"#77543d\" stroke-width=\".8\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(0 70 54.5)\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(60 70 54.5)\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(120 70 54.5)\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(180 70 54.5)\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(240 70 54.5)\"/><rect x=\"68.5\" y=\"49.3\" width=\"3\" height=\"3.04\" rx=\".5\" fill=\"#362219\" transform=\"rotate(300 70 54.5)\"/><circle cx=\"70\" cy=\"54.5\" r=\"2.24\" fill=\"#362219\"/><path d=\"M24 77l7-10h38l7 10\" fill=\"#e4c18d\" stroke=\"#77543d\" stroke-width=\".7\"/><text x=\"50\" y=\"89\" font-family=\"Arial,sans-serif\" font-size=\"7\" font-weight=\"800\" fill=\"#362219\" text-anchor=\"middle\">STEREO CASSETTE</text></svg>");
            const b7IdleVinyl = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" viewBox=\"0 0 100 100\"><defs><radialGradient id=\"black\"><stop stop-color=\"#34302d\"/><stop offset=\".7\" stop-color=\"#171513\"/><stop offset=\"1\" stop-color=\"#302b28\"/></radialGradient><path id=\"words\" d=\"M90 50 A40 40 0 0 0 10 50\"/></defs><circle cx=\"50\" cy=\"50\" r=\"50\" fill=\"url(#black)\"/><g fill=\"none\" stroke=\"#625a52\" stroke-width=\".6\" opacity=\".7\"><circle cx=\"50\" cy=\"50\" r=\"47\"/><circle cx=\"50\" cy=\"50\" r=\"44\"/><circle cx=\"50\" cy=\"50\" r=\"41\"/><circle cx=\"50\" cy=\"50\" r=\"38\"/><circle cx=\"50\" cy=\"50\" r=\"35\"/><circle cx=\"50\" cy=\"50\" r=\"32\"/><circle cx=\"50\" cy=\"50\" r=\"29\"/><circle cx=\"50\" cy=\"50\" r=\"26\"/><circle cx=\"50\" cy=\"50\" r=\"23\"/></g><circle cx=\"50\" cy=\"50\" r=\"19\" fill=\"#ffc675\" stroke=\"#362219\"/><circle cx=\"50\" cy=\"50\" r=\"15\" fill=\"none\" stroke=\"#362219\" stroke-width=\".7\"/><text font-family=\"sans-serif\" fill=\"#fffbf1\" stroke=\"#171513\" stroke-width=\"1.8\" paint-order=\"stroke fill\" font-size=\"11\" font-weight=\"900\"><textPath xlink:href=\"#words\" startOffset=\"50%\" text-anchor=\"middle\">冇點歌啊老細！</textPath></text><circle cx=\"50\" cy=\"50\" r=\"7\" fill=\"#fffbf1\" stroke=\"#362219\" stroke-width=\"2\"/></svg>");

            const channelCache=new Map(), channelPending=new Map();

            let progressUpdateInterval = null;

            // 手機版：更新進度條
            
            const lyricsNow=()=>Date.now()+lyricsServerOffset;
            let remoteModeWas=false, remoteCommandSeen=null;

            // A saved ticket permits a conditional renewal only. An absent or replaced
            // Firebase record always wins, even after a long sleep or an offline reset.
            const masterKey = 'siamKtv.master.' + AppState.lyricsSync.deviceId;
            let savedSession = null;
            try { savedSession = sessionStorage.getItem(masterKey); } catch (_) {}
            // Older browsers may copy sessionStorage to a newly opened page.
            // Only a reload/history restoration can reuse that copy without a lock.
            if (!navigator.locks && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
                saveMasterSession(null);
            }
            let pageSuspended = false, connectionEpoch = 0, lyricsRevision = 0;
            let verifyingSession = null;
            let lockedSession = null, unlockSession = null, nextRestoreAt = 0;
            let reconcileEntertainment = () => {};

            // 設置 SortableJS
            let sortableInstance = null;

            // Shared asynchronous A5 notice queue. Cancel, Escape and backdrop resolve safely.
            let noticeQueue=Promise.resolve();

            // Modal 控制
            const addSongModal = document.getElementById('addSongModal');
            const controlModal = document.getElementById('controlModal');
            const qrCodeModal = document.getElementById('qrCodeModal');
            const songListModal = document.getElementById('songListModal');
            const addSongBtn = document.getElementById('addSongBtn');
            const controlPanelBtn = document.getElementById('controlPanelBtn');
            const qrCodeBtn = document.getElementById('qrCodeBtn');
            const qrHome = qrCodeBtn.parentElement;
            const qrHeader = qrHome.parentElement;
            const qrMobile = matchMedia('(max-width:768px)');

            positionQrButton();
            if (qrMobile.addEventListener) qrMobile.addEventListener('change', positionQrButton);
            else qrMobile.addListener(positionQrButton);
            const songListBtn = document.getElementById('songListBtn');

addSongBtn.onclick = () => {
                document.querySelectorAll('#addSongModal .add-song-tab-content').forEach(panel => panel.classList.toggle('active', panel.id === 'searchTabContent'));
                addSongModal.showModal();
            };

            songListBtn.onclick = () => {
 returnToList();
                songListModal.showModal();
                updateUI();
            };

            controlPanelBtn.onclick = () => {
                controlModal.showModal();
                updateControlPanel();
            };

            qrCodeBtn.onclick = () => {
                qrCodeModal.showModal();
            };

            // Tab 切換
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const tabName = this.getAttribute('data-tab');

                    // 檢查是否是加入歌曲 Modal 的 Tab
                    if (tabName === 'url' || tabName === 'search') {
                        // 加入歌曲 Modal 的 Tab 切換
                        document.querySelectorAll('#addSongModal .tab-btn').forEach(b => b.classList.remove('active'));
                        document.querySelectorAll('#addSongModal .add-song-tab-content').forEach(c => c.classList.remove('active'));

                        this.classList.add('active');
                        document.getElementById(tabName + 'TabContent').classList.add('active');
                    } else {
                        // 歌曲列表 Modal 的 Tab 切換
                        document.querySelectorAll('#songListModal .tab-btn').forEach(b => b.classList.remove('active'));
                        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

                        this.classList.add('active');
                        document.getElementById(tabName + 'Tab').classList.add('active');

                        AppState.currentTab = tabName;
                        
                    }
                });
            });

            let searchRequest=0, searchTimer=0, searchController=null, pendingSearchKey=null, completedSearchKey=null, composingSearch=false;

            // Live search: debounce committed input, not IME intermediate text.
            const liveSearchInput=document.getElementById('searchInput');
            const clearSongSearch=document.getElementById('clearSongSearch');

            clearSongSearch.addEventListener('click',()=>{
                liveSearchInput.value='';composingSearch=false;
                syncSearchClear();cancelLiveSearch();searchYouTube('');
                liveSearchInput.focus({preventScroll:true});
            });
            syncSearchClear();

            liveSearchInput.addEventListener('compositionstart',()=>{
                composingSearch=true;cancelLiveSearch();completedSearchKey=null;
            });
            liveSearchInput.addEventListener('compositionend',()=>{composingSearch=false;syncSearchClear();scheduleLiveSearch();});
            liveSearchInput.addEventListener('input',e=>{syncSearchClear();if(!e.isComposing)scheduleLiveSearch();});
            liveSearchInput.addEventListener('paste',e=>{
                const value=e.clipboardData?.getData('text')?.trim();
                if(value&&pastedVideoId(value)){e.preventDefault();liveSearchInput.value=value;composingSearch=false;syncSearchClear();searchYouTube(value);}
            });
            document.getElementById('searchBtn').onclick=()=>{if(!composingSearch)searchYouTube(liveSearchInput.value);};
            liveSearchInput.addEventListener('keydown',e=>{
                if(e.key==='Enter'&&!e.isComposing&&!composingSearch&&e.keyCode!==229){e.preventDefault();searchYouTube(liveSearchInput.value);}
            });
            addSongModal.addEventListener('close',()=>{clearTimeout(searchTimer);searchTimer=0;});

            document.querySelectorAll('dialog:not(#ktvNotice)').forEach(dialog => {
                dialog.querySelector('.close').onclick = () => dialog.close();
                dialog.onclick = event => {
                    if (event.target !== dialog) return;
                    const rect = dialog.getBoundingClientRect();
                    if (event.clientX < rect.left || event.clientX > rect.right ||
                        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
                };
            });

const Lab={ccEpoch:0,source:null,items:[],sheet:null,version:'',loading:'',selection:0,search:0,id:'',meta:null,shift:0,linear:false,remote:null,geom:new WeakMap(),time:0,clock:null,lastInfo:0,pin:false,preview:null};

let labRAF=0;

document.addEventListener('visibilitychange',()=>{if(!document.hidden)startLyricsSync()});

if(typeof module!=='undefined')module.exports={vocalText,vocalLine};

// Edition hints only. Do not use hardcoded onset times.
const mvProfiles={
 '07rwyBuh2Mg':{duration:262,ids:'16416217 16295001 26445301 16982325 35072790 25475910 38739498'.split(' ')},
 'g1GBE8eeNyM':{duration:279,ids:['40323302','35308063']}
};

// The source switch owns text selection. Alignment operates only on a copy of its clock.
const alignmentKey=id=>'siam.lyrics.alignment.v1.'+id;
const timingCache=new WeakMap();

// Apply once to the master clock, keeping cached cues and manual adjustments unchanged.
const subtitleLeadMs=300;

// Per-video choice is private to this browser. Followers take the published sheet.
const sdPrefKey=id=>'siam.supadata.use.v1.'+id;


let lyricsWorker,lyricsSequence=0;
const lyricsRequests=new Map();


const L=id=>document.getElementById('lab'+id),labSong=()=>AppState.queue[AppState.currentSongIndex];

bindAlignment();sdBind();

setInterval(()=>{labCheckDuration();if(Lab.id){if(!labRAF)startLyricsSync();const slave=!!followerSession();if(slave!==L('UseSD').disabled){labFlags();if(!slave){Lab.remote=null;Lab.ccTrackId='';sdClear();labDropSheet();sdStartSong()}else{Lab.ccEpoch++;Lab.search++;Lab.sdOriginal=null}}}},550);
labFlags();

            // 初始化
            document.addEventListener('DOMContentLoaded', () => {
                console.log('KTV System initialized');
                // 立即設置 Firebase 監聽器，不等待 YouTube Player
                setupFirebaseListeners();
                setupKtvFx();

                // 控制面板按鈕
                const prevBtn = AppState.domCache.get('prevBtn');
                const nextBtn = AppState.domCache.get('nextBtn');
                const randomBtn = AppState.domCache.get('randomBtn');
                const clearQueueBtn = AppState.domCache.get('clearQueueBtn');
                const clearHistoryBtn = AppState.domCache.get('clearHistoryBtn');

                console.log('Control panel buttons:', {
                    prevBtn: !!prevBtn,
                    nextBtn: !!nextBtn,
                    randomBtn: !!randomBtn,
                    clearQueueBtn: !!clearQueueBtn,
                    clearHistoryBtn: !!clearHistoryBtn
                });

                if (prevBtn) prevBtn.onclick = playPrevious;
                if (nextBtn) nextBtn.onclick = playNext;
                if (randomBtn) randomBtn.onclick = playRandom;
                if (clearQueueBtn) clearQueueBtn.onclick = clearQueue;
                if (clearHistoryBtn) clearHistoryBtn.onclick = clearHistory;

                // 手機版控制按鈕
                const mobilePrevBtn = document.getElementById('mobilePrevBtn');
                const mobileNextBtn = document.getElementById('mobileNextBtn');
                const mobilePlayPauseBtn = document.getElementById('mobilePlayPauseBtn');
                const mobileVolumeBtn = document.getElementById('mobileVolumeBtn');
                const mobileVolumeSlider = document.getElementById('mobileVolumeSlider');

                if (mobilePrevBtn) mobilePrevBtn.onclick = playPrevious;
                if (mobileNextBtn) mobileNextBtn.onclick = playNext;
                if (mobilePlayPauseBtn) mobilePlayPauseBtn.onclick = toggleMobilePlayPause;
                byId('settingPlayPause').onclick = toggleMobilePlayPause;
                byId('b7Repeat').onclick=()=>{
                    b7.repeat=(b7.repeat+1)%3;
                    byId('b7Repeat').classList.toggle('active',b7.repeat!==0);
                    byId('b7RepeatOne').style.display=b7.repeat===2?'inline':'none';
                    byId('b7Repeat').setAttribute('aria-label','循環播放：'+['關閉','歌單循環','單曲循環'][b7.repeat]);
                    b7Sync();
                };
                if (mobileVolumeBtn) mobileVolumeBtn.onclick = toggleMobileVolume;
                if (mobileVolumeSlider) mobileVolumeSlider.oninput = (e) => setVolume(e.target.value);

                // 假全螢幕按鈕
                AppState.domCache.get('fakeFullscreenBtn').onclick = toggleFakeFullscreen;

                // 全螢幕關閉按鈕
                const fullscreenCloseBtn = document.getElementById('fullscreenCloseBtn');
                if (fullscreenCloseBtn) {
                    fullscreenCloseBtn.onclick = toggleFakeFullscreen;
                }

                // 主要裝置按鈕
                const masterDeviceBtn = document.getElementById('masterDeviceBtn');
                if (masterDeviceBtn) {
                    masterDeviceBtn.onclick = setAsMasterDevice;
                    updateMasterDeviceButton();
                }

                // 重置主裝置按鈕
                const resetMasterDeviceBtn = document.getElementById('resetMasterDeviceBtn');
                if (resetMasterDeviceBtn) {
                    resetMasterDeviceBtn.onclick = resetAllMasterDevices;
                }

                // 自動播放開關按鈕
                const toggleAutoplayBtn = AppState.domCache.get('toggleAutoplayBtn');
                if (toggleAutoplayBtn) {
                    toggleAutoplayBtn.onclick = toggleAutoplay;
                    // 初始化按鈕狀態
                    if (AppState.settings.autoplayEnabled) {
                        toggleAutoplayBtn.classList.add('active');
                    }
                    console.log('🎬 自動播放初始設定:', AppState.settings.autoplayEnabled ? '開啟' : '關閉');
                }

                // 歌詞開關按鈕
                AppState.domCache.get('toggleLyricsBtn').onclick = toggleLyrics;

                // 自動跟隨開關按鈕
                const toggleAutoScrollBtn = document.getElementById('toggleAutoScrollBtn');
                if (toggleAutoScrollBtn) {
                    toggleAutoScrollBtn.onclick = toggleAutoScroll;
                    // 初始化按鈕狀態
                    if (AppState.lyrics.autoScroll) {
                        toggleAutoScrollBtn.classList.add('active');
                    }
                    console.log('📜 自動跟隨初始設定:', AppState.lyrics.autoScroll ? '開啟' : '關閉');
                }

                // 🔥 初始化手機控制按鈕狀態
                updateMobileControlButtonsState();

                updateUI();
            });
