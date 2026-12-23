            function setupFirebaseListeners() {
                // 監聽排隊列表變化
                queueRef.on('value', (snapshot) => {
                    // 如果正在保存數據，跳過這次更新避免衝突
                    if (AppState.sync.isSaving) {
                        console.log('⏭️ Skipping Firebase update (saving in progress)');
                        return;
                    }

                    initialQueueReady = true;
                    const data = snapshot.val();
                    if (data) {
                        AppState.queue = normalizeSongTitles(data);
                    } else {
                        AppState.queue = [];
                    }
                    refreshWelcomeVisibility();
                    scheduleUIUpdate();
                });

                // 監聽歷史記錄變化
                historyRef.on('value', (snapshot) => {
                    const data = snapshot.val();
                    if (data) {
                        AppState.history = normalizeSongTitles(data);
                    } else {
                        AppState.history = [];
                    }
                    scheduleUIUpdate();
                });

                // Authoritative session listener, including global reset.
                database.ref('.info/serverTimeOffset').on('value',s=>{lyricsServerOffset=Number(s.val())||0;});
                database.ref('.info/connected').on('value', snapshot => {
                    lyricsConnected = snapshot.val() === true;
                    recheckMasterSession();
                });
                lyricsSyncRef.on('value', snapshot => {
                    lyricsRevision++;
                    handleLyricsSyncUpdate(snapshot.val());
                });
                window.addEventListener('pagehide', () => {
                    pageSuspended = true;
                    recheckMasterSession();
                    releaseTabLock();
                });
                window.addEventListener('pageshow', event => {
                    if (!event.persisted) return;
                    pageSuspended = false;
                    recheckMasterSession();
                });
                document.addEventListener('visibilitychange', () => {
                    if (!document.hidden && !pageSuspended) recheckMasterSession();
                });
                setInterval(() => {
                    if (AppState.lyricsSync.hasMasterDevice && !activeLyricsSession()) {
                        applyLyricsOwnership();
                    }
                    restoreMasterSession();
                }, 500);

                // 監聽播放狀態變化
                playerStateRef.on('value', (snapshot) => {
                    const data = snapshot.val();
                    if (data && AppState.player?.getPlayerState) {
                        handlePlayerStateUpdate(data);
                    }
                });

                // 監聽當前播放索引變化
                currentIndexRef.on('value', (snapshot) => {
                    // 如果正在保存數據，跳過這次更新避免衝突
                    if (AppState.sync.isSaving) {
                        console.log('⏭️ Skipping Firebase index update (saving in progress)');
                        return;
                    }

                    initialIndexReady = true;
                    const index = snapshot.val();
                    if (index !== null && index !== AppState.currentSongIndex) {
                        const oldIndex = AppState.currentSongIndex;
                        AppState.currentSongIndex = index;
                        b7Sync();

                        // 如果索引改變且播放器已準備好，載入新歌曲
                        if (oldIndex !== index && AppState.currentSongIndex >= 0 && AppState.currentSongIndex < AppState.queue.length) {
                            const song = AppState.queue[AppState.currentSongIndex];
                            const videoId = extractVideoId(song.url);

                            console.log('🔄 Firebase 切歌: 從索引', oldIndex, '到', AppState.currentSongIndex, '歌曲:', song.songName);

                            // 載入影片（恢復原本的邏輯，不限制主裝置）
                            if (videoId && AppState.player) {
                                // 根據自動播放設定使用不同的方法
                                if (AppState.settings.autoplayEnabled) {
                                    console.log('🎬 Firebase 更新: 自動播放已開啟，使用 loadVideoById');
                                    if (AppState.player.loadVideoById) {
                                        AppState.player.loadVideoById(videoId);
                                    }
                                } else {
                                    console.log('⏸️ Firebase 更新: 自動播放已關閉，使用 cueVideoById');
                                    if (AppState.player.cueVideoById) {
                                        AppState.player.cueVideoById(videoId);
                                    }
                                }
                            }
                        }
                        scheduleUIUpdate();
                    }
                    refreshWelcomeVisibility();
                });
            }

            // ========================================
            // 歌詞同步功能
            // ========================================

            // 處理播放狀態更新（從 Firebase 接收其他設備的控制）
            function handlePlayerStateUpdate(data) {
                if (!data || !AppState.player) return;

                // 避免處理自己發出的更新（防止循環）
                if (data.controller_device_id === playerControllerId) {
                    console.log('⏭️ 跳過自己的控制指令');
                    return;
                }

                console.log('📡 收到其他設備的播放狀態更新:', data);
                // 若是我們剛剛在極短時間內才寫入（例如 800ms 內），忽略這次回撥以避免抖動
                const now = Date.now();
                if (now - (AppState.sync.lastLocalPlayerStateWriteAt || 0) < 800) {
                    console.log('⏭️ 忽略短時間內的本機回撥');
                    return;
                }

                // 更新播放/暫停狀態
                if (!remoteOnly() && typeof data.is_playing === 'boolean') {
                    // 第一次收到遠端狀態：只記錄，不觸發播放切換
                    if (!AppState.sync.hasSeenRemoteState) {
                        AppState.sync.lastRemoteIsPlaying = data.is_playing;
                        AppState.sync.hasSeenRemoteState = true;
                    } else if (AppState.sync.lastRemoteIsPlaying !== data.is_playing) {
                        // 僅在 is_playing 改變時才處理
                        const currentState = AppState.player.getPlayerState();
                        const isPlaying = currentState === YT.PlayerState.PLAYING;
                        if (data.is_playing && !isPlaying) {
                            console.log('▶️ 其他設備要求播放');
                            AppState.player.playVideo();
                            updatePlayPauseButton(true);
                        } else if (!data.is_playing && isPlaying) {
                            console.log('⏸️ 其他設備要求暫停');
                            b7.pauseRequested=true;
                            AppState.player.pauseVideo();
                            updatePlayPauseButton(false);
                        }
                        // 記錄最新狀態
                        AppState.sync.lastRemoteIsPlaying = data.is_playing;
                    } else {
                        // 狀態未變更，忽略
                    }
                }

                // 更新音量
                if (typeof data.volume === 'number') {
                    const currentVolume = AppState.player.getVolume();
                    if (Math.abs(currentVolume - data.volume) > 1) { // 避免微小差異造成頻繁更新
                        console.log('� 同步音量:', data.volume);
                        AppState.player.setVolume(data.volume);
                        updateMobileVolumeDisplay(data.volume);
                    }
                }
            }

            // 批次處理 UI 更新，避免頻繁的 DOM 操作
            function scheduleUIUpdate() {
                AppState.uiUpdateQueue.schedule(() => {
                    updateUI();
                });
            }

            // 保存數據到 Firebase
            async function saveToFirebase() {
                try {
                    AppState.sync.isSaving = true;
                    console.log('💾 Saving to Firebase - currentIndex:', AppState.currentSongIndex, 'queue length:', AppState.queue.length);
                    await queueRef.set(AppState.queue);
                    await currentIndexRef.set(AppState.currentSongIndex);
                    console.log('✅ Data saved to Firebase successfully - currentIndex:', AppState.currentSongIndex);

                    // 短暫延遲後重新啟用監聽器更新
                    setTimeout(() => {
                        AppState.sync.isSaving = false;
                        console.log('🔓 Firebase saving lock released');
                    }, 500);
                } catch (error) {
                    console.error('❌ Error saving to Firebase:', error);
                    AppState.sync.isSaving = false;
                }
            }

            // 保存歷史記錄到 Firebase
            function saveHistoryToFirebase() {
                historyRef.set(AppState.history);
            }

            // 添加到歷史記錄（去重）
            function addToHistory(song) {
                console.log('🎵 Adding to history:', song);
                const videoId = extractVideoId(song.url);
                console.log('📹 Video ID:', videoId);

                // 檢查本地歷史是否已存在
                const exists = AppState.history.some(h => extractVideoId(h.url) === videoId);
                console.log('🔍 Already exists:', exists);

                if (!exists) {
                    // 添加到本地數組開頭（最新的在前面）
                    const newHistoryItem = {
                        songName: song.songName,
                        ...(song.channelTitle?{channelTitle:song.channelTitle}:{}),
                        url: song.url,
                        addedAt: new Date().toISOString()
                    };

                    AppState.history.unshift(newHistoryItem);
                    console.log('✅ Added to history:', newHistoryItem);
                    console.log('📊 History length:', AppState.history.length);

                    // 保存到 Firebase
                    historyRef.set(AppState.history).then(() => {
                        console.log('💾 Saved to Firebase successfully');
                        scheduleUIUpdate();
                    }).catch((error) => {
                        console.error('❌ Firebase save error:', error);
                    });
                } else {
                    console.log('⚠️ Song already in history, skipping');
                }
            }
