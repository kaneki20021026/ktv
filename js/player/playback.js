
            // 播放指定歌曲
            async function playSong(index) {
                if (index < 0 || index >= AppState.queue.length) {
                    console.log('❌ Invalid song index:', index);
                    return;
                }

                console.log('🎵 playSong called with index:', index);
                AppState.currentSongIndex = index;
                updateControlPanel();
                b7Sync();
                const song = AppState.queue[index];
                const videoId = extractVideoId(song.url);

                console.log('🎵 Playing song:', song.songName, 'videoId:', videoId, 'index:', index);

                if (!videoId) {
                    console.error('Invalid video ID');
                    return;
                }

                if (!AppState.player) {
                    console.error('Player not ready');
                    return;
                }

                // 載入影片
                try {
                    // 根據自動播放設定使用不同的方法
                    if (AppState.settings.autoplayEnabled) {
                        console.log('🎬 自動播放已開啟，使用 loadVideoById');
                        AppState.player.loadVideoById(videoId); // 載入並自動播放
                    } else {
                        console.log('⏸️ 自動播放已關閉，使用 cueVideoById');
                        AppState.player.cueVideoById(videoId); // 載入但不自動播放
                    }

                    // 強制關閉字幕
                    setTimeout(() => {
                        try {
                            if (AppState.player.unloadModule) {
                                AppState.player.unloadModule('captions');
                                AppState.player.unloadModule('cc');
                            }
                        } catch (error) {
                            console.log('Could not unload captions on play:', error);
                        }
                    }, 500);

                    console.log('Video loaded');
                } catch (error) {
                    console.error('Error playing video:', error);
                }
                prepareLyrics(song);

                await saveToFirebase();

                // 更新 UI 顯示當前播放歌曲
                updateUIComponents('current', 'next');
            }

            function setLyricsOverlay(enabled, persist = true) {
                AppState.lyrics.overlay = !!enabled;
                byId('toggleLyricsBtn').classList.toggle('active', AppState.lyrics.overlay);
                byId('lyricsSection').classList.toggle('show', AppState.lyrics.overlay&&!remoteOnly());
                if(persist) applyCaptionSettings();
            }
            function toggleLyrics() {
                setLyricsOverlay(!AppState.lyrics.overlay);
            }

            function toggleAutoplay() {
                AppState.settings.autoplayEnabled = !AppState.settings.autoplayEnabled;
                localStorage.setItem('autoplayEnabled', AppState.settings.autoplayEnabled.toString());

                const toggleBtn = AppState.domCache.get('toggleAutoplayBtn');
                if (AppState.settings.autoplayEnabled) {
                    toggleBtn.classList.add('active');
                } else {
                    toggleBtn.classList.remove('active');
                }

                reconcileRemoteMode();
                console.log('🎬 自動播放設定:', AppState.settings.autoplayEnabled ? '開啟' : '關閉');
            }

            // 切換自動跟隨滾動
            function toggleAutoScroll() {
                AppState.lyrics.autoScroll = !AppState.lyrics.autoScroll;
                const follow = AppState.lyrics.autoScroll;
                byId('toggleAutoScrollBtn').classList.toggle('active', follow);
                const panel = byId('fullLyricsContainer');
                if (follow) followLine(panel.querySelector('.current'));
                else panel.scrollTo({top:panel.scrollTop, behavior:'instant'});
            }

            // 播放下一首
            async function playNext() {
                console.log('🎵 playNext called, current index:', AppState.currentSongIndex, 'queue length:', AppState.queue.length);
                if (AppState.currentSongIndex < AppState.queue.length - 1) {
                    console.log('🎵 Playing next song at index:', AppState.currentSongIndex + 1);
                    await playSong(AppState.currentSongIndex + 1);
                    updateUIComponents('current', 'next');
                } else {
                    // 已經是最後一首，停止播放
                    console.log('⏹️ Already at last song');
                    AppState.currentSongIndex = AppState.queue.length - 1;
                    if (AppState.player && AppState.player.stopVideo) {
                        AppState.player.stopVideo();
                        stopProgressUpdate();
                        updateMobilePlayPauseButton();
                    }
                    // Keep the final song readable until a new song is selected.
                    stopLyricsSync();
                    await saveToFirebase();
                }
            }

            // 播放上一首
            async function playPrevious() {
                console.log('🎵 playPrevious called, current index:', AppState.currentSongIndex);
                if (AppState.currentSongIndex > 0) {
                    console.log('🎵 Playing previous song at index:', AppState.currentSongIndex - 1);
                    await playSong(AppState.currentSongIndex - 1);
                    updateUIComponents('current', 'next');
                } else {
                    console.log('⏹️ Already at first song');
                }
            }

            // 隨機排序 - 只打亂排隊中的歌曲
            async function playRandom() {
                console.log('playRandom called, queue length:', AppState.queue.length);
                if (AppState.queue.length === 0) {
                    return;
                }

                // 計算排隊中的歌曲數量（不包括當前和已播放的）
                const waitingQueueLength = AppState.queue.length - AppState.currentSongIndex - 1;

                if (waitingQueueLength <= 1) {
                    console.log('排隊中的歌曲少於 2 首，無需打亂');
                    return;
                }

                // 保留當前播放的歌曲和已播放的歌曲
                const playedSongs = AppState.queue.slice(0, AppState.currentSongIndex + 1);
                const waitingSongs = AppState.queue.slice(AppState.currentSongIndex + 1);

                // 只打亂排隊中的歌曲
                const shuffledWaiting = shuffleArray(waitingSongs);

                // 重建列表：已播放的歌曲 + 當前歌曲 + 打亂後的排隊歌曲
                AppState.queue = [...playedSongs, ...shuffledWaiting];

                await saveToFirebase();
                scheduleUIUpdate();
                console.log('排隊中的歌曲已隨機排序，當前索引:', AppState.currentSongIndex);
            }

            // Fisher-Yates 洗牌演算法
            function shuffleArray(array) {
                const newArray = [...array];
                for (let i = newArray.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
                }
                return newArray;
            }

            function toggleMobilePlayPause() {
                if(remoteOnly()){sendRemotePlayback();return;}
                if (!AppState.player || !AppState.player.getPlayerState) {
                    console.log('播放器尚未準備好');
                    return;
                }

                const state = AppState.player.getPlayerState();
                console.log('Mobile play/pause - Current player state:', state);

                if (state === YT.PlayerState.PLAYING) {
                    b7.pauseRequested=true;
                    AppState.player.pauseVideo();
                    AppState.isPlaying = false;
                    // 同步到 Firebase：暫停
                    playerStateRef.update({
                        is_playing: false,
                        controller_device_id: playerControllerId,
                        last_update: Date.now()
                    }).catch(err => console.error('❌ 同步播放狀態失敗:', err));

                } else if (state === YT.PlayerState.PAUSED || state === YT.PlayerState.CUED) {
                    AppState.player.playVideo();
                    AppState.isPlaying = true;
                    // 同步到 Firebase：播放
                    playerStateRef.update({
                        is_playing: true,
                        controller_device_id: playerControllerId,
                        last_update: Date.now()
                    }).catch(err => console.error('❌ 同步播放狀態失敗:', err));

                } else {
                    // 如果沒有影片或其他狀態，嘗試播放當前歌曲
                    if (AppState.currentSongIndex >= 0 && AppState.currentSongIndex < AppState.queue.length) {
                        playSong(AppState.currentSongIndex);

                    } else {
                        console.log('沒有可播放的歌曲');
                    }
                }

                updateMobilePlayPauseButton();
            }

            function updateMobilePlayPauseButton() {
                const isPlaying = remoteOnly()?displayedPlaying():Boolean(AppState.queue[AppState.currentSongIndex] && AppState.player?.getPlayerState && AppState.player.getPlayerState() === YT.PlayerState.PLAYING);
                b7Sync();
                byId('mobilePlayIconSvg').style.display = isPlaying ? 'none' : 'block';
                byId('mobilePauseIconSvg').style.display = isPlaying ? 'block' : 'none';
                syncSettingPlayback(isPlaying);
            }
