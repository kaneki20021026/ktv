
            // 從 YouTube URL 提取影片 ID
            function extractVideoId(url) {
                if (!url) {
                    console.warn('⚠️ extractVideoId: URL is empty');
                    return null;
                }

                console.log('🔍 Extracting video ID from:', url);

                // 清理 URL（去除空白）
                url = url.trim();

                // 方法 1: 處理 youtu.be 短網址
                let match = url.match(/youtu\.be\/([^?&]+)/);
                if (match) {
                    console.log('✅ Matched youtu.be format:', match[1]);
                    return match[1];
                }

                // 方法 2: 處理標準 youtube.com 網址
                match = url.match(/[?&]v=([^&]+)/);
                if (match) {
                    console.log('✅ Matched youtube.com format:', match[1]);
                    return match[1];
                }

                // 方法 3: 處理 embed 網址
                match = url.match(/\/embed\/([^?&]+)/);
                if (match) {
                    console.log('✅ Matched embed format:', match[1]);
                    return match[1];
                }

                // 方法 4: 處理 /v/ 格式
                match = url.match(/\/v\/([^?&]+)/);
                if (match) {
                    console.log('✅ Matched /v/ format:', match[1]);
                    return match[1];
                }

                // 方法 5: 舊的正則表達式作為最後備用
                const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
                match = url.match(regExp);
                const videoId = (match && match[7].length === 11) ? match[7] : null;

                if (videoId) {
                    console.log('✅ Matched fallback regex:', videoId);
                } else {
                    console.error('❌ Could not extract video ID from URL:', url);
                }

                return videoId;
            }

            // 獲取 YouTube 縮圖 URL
            function getThumbnailUrl(videoId) {
                return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
            }

            // ========================================
            // YouTube 相關函數
            // ========================================

            // 從 YouTube API 獲取影片標題
            async function getVideoTitle(videoId) {
                console.log('🎵 Fetching title for video ID:', videoId);

                // 驗證 Video ID
                if (!videoId || videoId.length !== 11) {
                    console.error('❌ Invalid video ID:', videoId);
                    return `YouTube 影片 (無效 ID)`;
                }

                // 方法 1: 使用 YouTube Data API v3（最可靠）
                if (YOUTUBE_API_KEY && YOUTUBE_API_KEY !== "YOUR-API-KEY") {
                    try {
                        // 使用 snippet 部分獲取標題
                        const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`;
                        console.log('🔍 Trying YouTube API v3...');

                        const response = await fetch(apiUrl);
                        console.log('📥 API Response status:', response.status);

                        if (response.ok) {
                            const data = await response.json();
                            console.log('📦 API Response data:', data);

                            if (data.items && data.items.length > 0) {
                                const title = decodeTitle(data.items[0].snippet.title);
                                rememberChannel(videoId,data.items[0].snippet.channelTitle);
                                console.log('✅ Successfully fetched from YouTube API:', title);
                                return title;
                            } else {
                                console.warn('⚠️ No items found in API response');
                            }
                        } else {
                            const errorText = await response.text();
                            console.error('❌ YouTube API error:', response.status, errorText);
                        }
                    } catch (error) {
                        console.error('❌ YouTube API failed:', error.message);
                        console.error('Error details:', error);
                    }
                }

                // 方法 2: 使用 oEmbed API（備用）
                try {
                    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
                    console.log('🔍 Trying oEmbed API...');
                    const response = await fetch(oembedUrl);

                    if (response.ok) {
                        const data = await response.json();
                        if (data.title) {
                            console.log('✅ Successfully fetched from oEmbed:', data.title);
                            rememberChannel(videoId,data.author_name);
                            return decodeTitle(data.title);
                        }
                    }
                } catch (error) {
                    console.error('❌ oEmbed API failed:', error.message);
                }

                // 方法 3: 使用 noembed.com（第二備用）
                try {
                    const noembedUrl = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`;
                    console.log('🔍 Trying noembed.com...');
                    const response = await fetch(noembedUrl);

                    if (response.ok) {
                        const data = await response.json();
                        if (data.title) {
                            console.log('✅ Successfully fetched from noembed:', data.title);
                            rememberChannel(videoId,data.author_name);
                            return decodeTitle(data.title);
                        }
                    }
                } catch (error) {
                    console.error('❌ noembed failed:', error.message);
                }

                // 所有方法都失敗，返回預設名稱
                console.warn('⚠️ All methods failed, using default name');
                return `YouTube 影片 (${videoId})`;
            }

            // YouTube IFrame API 準備就緒時的回調
            function onYouTubeIframeAPIReady() {
                AppState.player = new YT.Player('player', {
                    height: '100%',
                    width: '100%',
                    playerVars: {
                        'autoplay': 0,
                        'controls': 1,
                        'rel': 0,              // 關閉相關影片推薦
                        'showinfo': 0,         // 關閉影片資訊
                        'modestbranding': 1,   // 簡化 YouTube Logo
                        'cc_load_policy': 0,   // 預設關閉字幕
                        'iv_load_policy': 3,   // 關閉影片註解
                        'fs': 1,               // 允許全螢幕
                        'disablekb': 0,        // 允許鍵盤控制
                        'playsinline': 1       // 行動裝置內嵌播放
                    },
                    events: {
                        'onReady': onPlayerReady,
                        'onStateChange': onPlayerStateChange
                    }
                });
            }

            function onPlayerReady(event) {
                console.log('Player ready');

                // 設置初始音量
                if (AppState.player && AppState.player.setVolume) {
                    const initialVolume = 100;
                    AppState.player.setVolume(initialVolume);

                    // 同步更新手機端顯示（若元素已存在）
                    if (typeof updateMobileVolumeDisplay === 'function') {
                        updateMobileVolumeDisplay(initialVolume);
                    }
                    console.log('🔊 初始音量設置為 100%');
                }

                // 強制關閉字幕
                try {
                    if (AppState.player && AppState.player.unloadModule) {
                        AppState.player.unloadModule('captions');
                        AppState.player.unloadModule('cc');
                        console.log('YouTube captions disabled');
                    }
                } catch (error) {
                    console.log('Could not unload captions:', error);
                }

                scheduleUIUpdate();

                // 載入初始歌曲（恢復原本的邏輯，不限制主裝置）
                if (AppState.currentSongIndex >= 0 && AppState.currentSongIndex < AppState.queue.length) {
                    const currentSong = AppState.queue[AppState.currentSongIndex];
                    const videoId = extractVideoId(currentSong.url);
                    if (videoId) {
                        if (AppState.settings.autoplayEnabled) AppState.player.loadVideoById(videoId);
                        else AppState.player.cueVideoById(videoId);
                    }
                }
            }

            function onPlayerStateChange(event) {
                if(remoteOnly()){if(event.data===YT.PlayerState.PLAYING||event.data===YT.PlayerState.BUFFERING)AppState.player.pauseVideo();AppState.isPlaying=false;stopProgressUpdate();stopLyricsSync();updateMobilePlayPauseButton();return;}
                if(event.data!==YT.PlayerState.PAUSED)b7CancelPauseCheck();
                // 當影片結束時自動播放下一首
                if (event.data === YT.PlayerState.ENDED) {
                    stopProgressUpdate();
                    if(b7.repeat!==2)updateMobilePlayPauseButton();
                    if(b7.repeat===2 && AppState.queue[AppState.currentSongIndex]){
                        AppState.player.seekTo(0,true);AppState.player.playVideo();
                    }else if(b7.repeat===1 && AppState.currentSongIndex===AppState.queue.length-1 && AppState.queue.length){
                        playSong(0);
                    }else playNext();
                    stopLyricsSync();
                }

                // 更新播放/暫停按鈕狀態（所有設備）
                if (event.data === YT.PlayerState.PLAYING) {
                    b7.pauseRequested=false;
                    AppState.isPlaying = true;
                    updatePlayPauseButton(true);
                    startProgressUpdate(); // 開始更新進度條

                    // 更新手機版播放按鈕
                    updateMobilePlayPauseButton();

                    // 開始歌詞同步
                    if (AppState.lyrics.current.length > 0) {
                        startLyricsSync();
                    }
                } else if (event.data === YT.PlayerState.PAUSED) {
                    b7SchedulePauseCheck();
                    AppState.isPlaying = false;
                    updatePlayPauseButton(false);
                    stopProgressUpdate(); // 停止更新進度條

                    // 更新手機版播放按鈕
                    updateMobilePlayPauseButton();

                    // 暫停歌詞同步
                    stopLyricsSync();
                } else if (event.data === YT.PlayerState.CUED) {
                    // 影片已載入但未播放
                    AppState.isPlaying = false;
                    updatePlayPauseButton(false);
                    stopProgressUpdate();

                    // 更新手機版播放按鈕
                    updateMobilePlayPauseButton();

                } else if (event.data === YT.PlayerState.BUFFERING) {
                    b7.pauseRequested=false;
                    // Restart the post-switch waiting period if playback buffers.
                    if(b7.delay){b7.readySince=null;clearTimeout(b7.waitTimer);b7.waitTimer=0;}
                    console.log('⏳ 影片緩衝中...');
                }
            }
