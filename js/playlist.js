
            // 優化的 UI 更新 - 只更新需要更新的部分
            function updateUI() {
                updateCurrentSong();
                updateNextSong();
                updateQueue();
                updateAllSongs();
                updateHistory();
                updateControlPanel();
            }

            // 選擇性更新特定 UI 組件（避免全部重繪）
            function updateUIComponents(...components) {
                const updateMap = {
                    'current': updateCurrentSong,
                    'next': updateNextSong,
                    'queue': updateQueue,
                    'all': updateAllSongs,
                    'history': updateHistory,
                    'control': updateControlPanel
                };

                components.forEach(component => {
                    if (updateMap[component]) {
                        updateMap[component]();
                    }
                });
            }

            // 更新當前播放的歌曲顯示
            // 更新下一首歌曲顯示
            function updateNextSong() {
                const nextSongDisplay = AppState.domCache.get('nextSongDisplay');

                // 計算下一首歌曲（最多顯示3首）
                const nextSongs = AppState.queue.slice(AppState.currentSongIndex + 1, AppState.currentSongIndex + 4);

                if (nextSongs.length === 0) {
                    nextSongDisplay.innerHTML = '<div class="empty-queue">還沒有下一首，點歌加入歌單</div>';
                    return;
                }

                nextSongDisplay.innerHTML = nextSongs.map((song, index) => {
                    const videoId = extractVideoId(song.url);
                    const thumbnailUrl = videoId ? getThumbnailUrl(videoId) : '';

                    return `
                        <div class="queue-item">
                            <span class="queue-item-number">${index + 1}</span>
                            ${thumbnailUrl ? `
                                <div class="queue-item-thumbnail">
                                    <img src="${escapeText(thumbnailUrl)}" alt="" draggable="false">
                                </div>
                            ` : ''}
                            <div class="queue-item-info">
                                <h4>${escapeText(song.songName)}</h4>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            // 更新排隊列表
            function updateQueue() {
                const queueList = AppState.domCache.get('queueList');
                const queueCount = AppState.domCache.get('queueCount');

                // 計算排隊中的歌曲數量（不包括當前播放的）
                const waitingQueue = AppState.queue.slice(AppState.currentSongIndex + 1);
                refreshQueuedSearchTags();
                queueCount.textContent = waitingQueue.length;

                if (waitingQueue.length === 0) {
                    queueList.innerHTML = '<div class="empty-queue">目前沒有排隊的歌曲</div>';
                    return;
                }

                queueList.innerHTML = waitingQueue.map((song, index) => {
                    const videoId = extractVideoId(song.url);
                    const thumbnailUrl = videoId ? getThumbnailUrl(videoId) : '';
                    const actualIndex = AppState.currentSongIndex + 1 + index;

                    return `
                        <div class="queue-item" data-index="${actualIndex}">
                            <span class="queue-item-drag-handle">☰</span>
                            <span class="queue-item-number">${index + 1}</span>
                            ${thumbnailUrl ? `
                                <div class="queue-item-thumbnail">
                                    <img src="${escapeText(thumbnailUrl)}" alt="" draggable="false">
                                </div>
                            ` : ''}
                            <div class="queue-item-info">
                                <h4>${escapeText(song.songName)}</h4>
                            </div>
                            <div class="queue-item-actions">
                                <button onclick="event.stopPropagation(); removeSong(${actualIndex})" aria-label="刪除"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>
                            </div>
                        </div>
                    `;
                }).join('');

                // 初始化 SortableJS
                setupSortable();
                
            }

            function setupSortable() {
                const queueList = AppState.domCache.get('queueList');

                // 銷毀舊的實例
                if (sortableInstance) {
                    sortableInstance.destroy();
                }

                // 創建新的 Sortable 實例
                sortableInstance = Sortable.create(queueList, {
                    draggable: '.queue-item',
                    filter: 'button, a, input, textarea, select, [role="button"]',
                    preventOnFilter: false,
                    animation: 200,
                    easing: "cubic-bezier(1, 0, 0, 1)",
                    ghostClass: 'sortable-ghost',
                    chosenClass: 'sortable-chosen',
                    dragClass: 'sortable-drag',
                    forceFallback: true,
                    fallbackTolerance: 3,
                    touchStartThreshold: 5,
                    delay: 250,
                    delayOnTouchOnly: true,
                    onEnd: async function(evt) {
                        const oldIndex = evt.oldIndex;
                        const newIndex = evt.newIndex;

                        if (oldIndex !== newIndex) {
                            // 計算實際在 queue 中的索引
                            const actualOldIndex = AppState.currentSongIndex + 1 + oldIndex;
                            const actualNewIndex = AppState.currentSongIndex + 1 + newIndex;

                            // 移動歌曲
                            const movedSong = AppState.queue.splice(actualOldIndex, 1)[0];
                            AppState.queue.splice(actualNewIndex, 0, movedSong);

                            // 保存到 Firebase
                            await saveToFirebase();

                            // 立即更新 UI
                            scheduleUIUpdate();
                        }
                    }
                });
            }

            // 更新所有歌曲列表
            function updateAllSongs() {
                const allSongsList = AppState.domCache.get('allSongsList');
                const allSongsCount = AppState.domCache.get('allSongsCount');

                allSongsCount.textContent = AppState.queue.length;

                if (AppState.queue.length === 0) {
                    allSongsList.innerHTML = '<div class="empty-queue">目前沒有歌曲</div>';
                    return;
                }

                allSongsList.innerHTML = AppState.queue.map((song, index) => {
                    const videoId = extractVideoId(song.url);
                    const thumbnailUrl = videoId ? getThumbnailUrl(videoId) : '';

                    // 判斷狀態
                    let statusClass = '';
                    let statusText = '';
                    if (index < AppState.currentSongIndex) {
                        statusClass = 'completed';
                        statusText = '✓ 已播放';
                    } else if (index === AppState.currentSongIndex) {
                        statusClass = 'playing';
                        statusText = '▶ 播放中';
                    } else {
                        statusText = '等待中';
                    }

                    return `
                        <div class="queue-item ${statusClass}">
                            <span class="queue-item-number">${index + 1}</span>
                            ${thumbnailUrl ? `
                                <div class="queue-item-thumbnail">
                                    <img src="${escapeText(thumbnailUrl)}" alt="" draggable="false">
                                </div>
                            ` : ''}
                            <div class="queue-item-info">
                                <h4>${escapeText(song.songName)}</h4>
                                <p style="font-size: 0.85em; color: var(--muted);">${statusText}</p>
                            </div>
                        </div>
                    `;
                }).join('');
                
            }

            // 更新歷史記錄
            function updateHistory() {
                const historyList = AppState.domCache.get('historyList');
                const historyCount = AppState.domCache.get('historyCount');

                historyCount.textContent = AppState.history.length;

                if (AppState.history.length === 0) {
                    historyList.innerHTML = '<div class="empty-queue">目前沒有歷史記錄</div>';
                    return;
                }

                // 加入時已把最新歌曲放在前面
                const recentSongs = AppState.history;

                historyList.innerHTML = recentSongs.map((song, index) => {
                    const videoId = extractVideoId(song.url);
                    const thumbnailUrl = videoId ? getThumbnailUrl(videoId) : '';

                    // 移除「已存在」檢查，允許同一首歌加入多次
                    const buttonHTML = `<button id="historyBtn-${index}" onclick="readdSong(AppState.history[${index}].url, AppState.history[${index}].songName, this.id)" aria-label="再點"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;

                    return `
                        <div class="queue-item">
                            ${thumbnailUrl ? `
                                <div class="queue-item-thumbnail">
                                    <img src="${escapeText(thumbnailUrl)}" alt="" draggable="false">
                                </div>
                            ` : ''}
                            <div class="queue-item-info">
                                <h4>${escapeText(song.songName)}</h4>
                            </div>
                            <div class="queue-item-actions">
                                ${buttonHTML}
                            </div>
                        </div>
                    `;
                }).join('');
                
            }

            // 添加歌曲
            async function addSong(songData, fromSearch = false, fromHistory = false) {
                const channel=channelCache.get(extractVideoId(songData.url));
                if(channel&&!songData.channelTitle)songData.channelTitle=channel;
                AppState.queue.push(songData);

                // 添加到歷史記錄
                addToHistory(songData);

                // 如果這是第一首歌，設置當前索引並自動播放
                const isFirstSong = AppState.queue.length === 1 && AppState.currentSongIndex === -1;
                if (isFirstSong) {
                    AppState.currentSongIndex = 0;
                }

                // 等待 Firebase 保存完成
                await saveToFirebase();

                // 如果是從歷史記錄加入，只更新數字，不重新渲染列表
                if (fromHistory) {
                    // 只更新排隊數字
                    const queueCount = AppState.domCache.get('queueCount');
                    if (queueCount) {
                        queueCount.textContent = Math.max(0, AppState.queue.length - AppState.currentSongIndex - 1);
                    }
                    const allSongsCount = AppState.domCache.get('allSongsCount');
                    if (allSongsCount) {
                        allSongsCount.textContent = AppState.queue.length;
                    }
                    // 更新排隊列表和當前播放
                    updateUIComponents('current', 'next', 'queue', 'all', 'control');
                } else {
                    // 其他情況正常更新整個 UI
                    scheduleUIUpdate();
                }

                // 如果是第一首歌，開始播放
                if (isFirstSong) {
                    // 延遲一下確保 UI 更新完成
                    setTimeout(() => {
                        playSong(0);
                    }, 500);
                }
            }

            // 從歷史記錄重新加入
            async function readdSong(url, songName, buttonId) {
                const button = document.getElementById(buttonId);

                // 移除重複檢查，允許同一首歌加入多次
                // 直接更新按鈕狀態顯示已加入動畫
                button.classList.add('added');
                button.innerHTML = '✓';

                button.disabled = true;

                // 然後才加入歌曲（不會重新渲染歷史記錄）
                await addSong({
                    songName: songName,
                    url: url,
                    addedAt: new Date().toISOString()
                }, false, true); // fromSearch = false, fromHistory = true

                // 短暫提示後允許再點
                setTimeout(() => {
                    button.classList.remove('added');
                        button.disabled = false;
                        button.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
                }, 2000);
            }

            async function removeSong(index) {
                const songName = AppState.queue[index]?.songName || '歌曲';
                AppState.queue.splice(index, 1);

                // 調整當前播放索引
                if (index < AppState.currentSongIndex) {
                    AppState.currentSongIndex--;
                } else if (index === AppState.currentSongIndex) {
                    // 如果刪除的是當前播放的歌，播放下一首
                    if (AppState.currentSongIndex >= AppState.queue.length) {
                        AppState.currentSongIndex = AppState.queue.length - 1;
                    }

                    // 清除當前歌詞
                    clearLyrics();

                    if (AppState.currentSongIndex >= 0) {
                        playSong(AppState.currentSongIndex);
                    } else {
                        if (AppState.player && AppState.player.stopVideo) {
                            AppState.player.stopVideo();
                        }
                    }
                }

                await saveToFirebase();

                // 立即更新 UI
                scheduleUIUpdate();
            }

            // 清空排隊列表
            async function clearQueue() {
                if ((await showKtvNotice({"heading":"清空排隊列表","title":"確定清空排隊列表？","body":"包括當前播放的歌曲。","accept":"確認清空","confirm":true}))) {
                    // 完全清空排隊列表
                    AppState.queue = [];
                    AppState.currentSongIndex = -1;

                    // 停止播放器
                    if (AppState.player && AppState.player.stopVideo) {
                        AppState.player.stopVideo();
                    }

                    // 停止歌詞同步並清除歌詞顯示
                    stopLyricsSync();
                    clearLyrics();
                    AppState.lyrics.current = [];

                    // 保存到 Firebase
                    await saveToFirebase();

                    // 立即更新 UI
                    scheduleUIUpdate();
                }
            }

            // 清除歷史記錄
            async function clearHistory() {
                if ((await showKtvNotice({"heading":"清除歷史記錄","title":"確定清除所有歷史記錄？","body":"此操作無法復原！","accept":"確認清除","confirm":true}))) {
                    AppState.history = [];
                    historyRef.set(null).then(() => {
                        // 立即更新 UI
                        scheduleUIUpdate();
                    });
                }
            }
