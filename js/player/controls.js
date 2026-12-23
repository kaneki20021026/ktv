            function rememberChannel(id,name){
                if(id&&typeof name==='string'&&name.trim()){
                    channelCache.set(id,name.trim());
                    if(channelCache.size>256)channelCache.delete(channelCache.keys().next().value);
                }
            }
            function updateCurrentChannel(song){
                const el=byId('currentChannel'),id=song&&extractVideoId(song.url);
                el.dataset.video=id||'';
                const known=song?.channelTitle||channelCache.get(id)||'';
                el.textContent=known;el.hidden=!known;
                if(!id||known)return;
                if(!channelPending.has(id)){
                    const task=(async()=>{
                        try{
                            if(YOUTUBE_API_KEY&&YOUTUBE_API_KEY!=="YOUR-API-KEY"){
                                const res=await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet&id='+encodeURIComponent(id)+'&key='+encodeURIComponent(YOUTUBE_API_KEY));
                                if(res.ok){const data=await res.json();const name=data.items?.[0]?.snippet?.channelTitle;if(name)return name}
                            }
                        }catch(e){}
                        for(const base of ['https://www.youtube.com/oembed?format=json&url=','https://noembed.com/embed?url=']){
                            try{const res=await fetch(base+encodeURIComponent('https://www.youtube.com/watch?v='+id));if(res.ok){const data=await res.json();if(data.author_name)return data.author_name}}catch(e){}
                        }
                        return '';
                    })().then(name=>{rememberChannel(id,name);return name});
                    channelPending.set(id,task);
                    task.then(name=>{if(name)channelPending.delete(id);else setTimeout(()=>channelPending.delete(id),60000)});
                }
                channelPending.get(id).then(name=>{if(el.dataset.video===id&&name){el.textContent=name;el.hidden=false}});
            }
            function updateCurrentSong() {
                const song = AppState.queue[AppState.currentSongIndex];
                updateControlPanel();
                refreshWelcomeVisibility();
                byId('currentSong').textContent = song?.songName || '等待點歌';
                updateCurrentChannel(song);
                byId('mobilePrevBtn').disabled = AppState.currentSongIndex <= 0;
                byId('mobileNextBtn').disabled = !song || AppState.currentSongIndex >= AppState.queue.length-1;
                byId('mobilePlayPauseBtn').disabled = !song;
                byId('mobileVolumeBtn').disabled = !song;

                if (!song || byId('currentSong').dataset.url !== (song?.url || '')) {
                    b7Sync();
                    byId('currentSong').dataset.url = song?.url || '';
                    updateProgressBar(0,0,0);
                }
                if (song) prepareLyrics(song);
                if (!song) {
                    byId('mobileVolumeControl').style.display = 'none';
                    if (AppState.player?.getPlayerState && AppState.player.getPlayerState() === YT.PlayerState.PLAYING) {
                        AppState.player?.stopVideo?.();
                    }
                    stopProgressUpdate();
                    clearLyrics();
                }
                updateMobilePlayPauseButton();
                if(initialQueueReady && initialIndexReady){
                    const deck=byId('record').closest('.deck');
                    if(deck.classList.contains('b7-loading')){
                        b7Sync();
                        deck.classList.remove('b7-loading');
                    }
                }
            }
            function syncSettingRanges(){for(const id of ['lyricSize','lyricGap','fullLyricSize']){const el=byId(id);if(!el)continue;el.style.setProperty('--setting-fill',((Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))*100)+'%');if(id!=='fullLyricSize')byId(id+'Value').textContent=el.value;}}
            function syncSettingPlayback(isPlaying){const btn=byId('settingPlayPause');if(!btn)return;const song=AppState.queue[AppState.currentSongIndex];btn.disabled=!song||!AppState.player?.getPlayerState;btn.setAttribute('aria-pressed',String(!!song&&!isPlaying));btn.setAttribute('aria-label',isPlaying?'暫停':'播放');btn.querySelector('path').setAttribute('d',isPlaying?'M7 5h3v14H7zM14 5h3v14h-3z':'M7 4l14 8-14 8z');}
            function updateControlPanel() {
                const song = AppState.queue[AppState.currentSongIndex];
                const video = song && extractVideoId(song.url);
                byId('controlCurrentSong').textContent = song?.songName || '等待點歌';
                const holder = byId('controlThumbnail');
                holder.hidden = !video;
                if (!video) { holder.replaceChildren(); delete holder.dataset.video; }
                if (video && holder.dataset.video !== video) {
                    const img = new Image();
                    img.alt = '';
                    img.src = getThumbnailUrl(video);
                    holder.className = 'control-panel-thumbnail';
                    holder.replaceChildren(img);
                    holder.dataset.video = video;
                }
                syncSettingPlayback(displayedPlaying());
                syncSettingRanges();
                byId('prevBtn').disabled = !song || AppState.currentSongIndex <= 0;
                byId('nextBtn').disabled = !song || AppState.currentSongIndex >= AppState.queue.length - 1;
                byId('randomBtn').disabled = !song || AppState.queue.length - AppState.currentSongIndex <= 2;
                byId('clearQueueBtn').disabled = !AppState.queue.length;
            }
            function updateMasterDeviceButton() {
                const btn = byId('masterDeviceBtn');
                const main = AppState.lyricsSync.isMasterDevice;
                btn.textContent = main ? '取消主要裝置' : '設為主要裝置';
                btn.onclick = main ? unsetMasterDevice : setAsMasterDevice;
                updateMasterDeviceStatusDisplay();
            }
            function updateMasterDeviceStatusDisplay() {
                const sync = AppState.lyricsSync;
                byId('masterDeviceStatusText').textContent = !sync.hasMasterDevice ? '目前沒有主裝置' :
                    sync.isMasterDevice ? '此裝置為主裝置' : '跟隨主裝置 · ' + sync.masterDeviceId?.slice(-6);
            }
            function updatePlayPauseButton() {
                updateMobilePlayPauseButton();
            }
            function updateMobileControlButtonsState() {
                updateMobilePlayPauseButton();
            }

            function setVolume(value) {
                if (!AppState.player || !AppState.player.setVolume) {
                    console.log('播放器尚未初始化');
                    return;
                }

                const volume = Math.max(0, Math.min(100, parseInt(value)));
                AppState.player.setVolume(volume);
                updateMobileVolumeDisplay(volume);

                // 同步到 Firebase
                const state = AppState.player.getPlayerState ? AppState.player.getPlayerState() : null;
                const isPlayingNow = state === YT.PlayerState.PLAYING;
                AppState.sync.lastLocalPlayerStateWriteAt = Date.now();
                playerStateRef.update({
                    volume: volume,
                    
                    controller_device_id: playerControllerId,
                    last_update: Date.now()
                }).catch(err => console.error('❌ 同步音量失敗:', err));

                console.log('🔊 音量設定為:', volume);
            }

            function startProgressUpdate() {
                if (progressUpdateInterval) {
                    clearInterval(progressUpdateInterval);
                }

                progressUpdateInterval = setInterval(() => {
                    if (!AppState.player) return;

                    try {
                        const currentTime = AppState.player.getCurrentTime();
                        const duration = AppState.player.getDuration();

                        if (duration > 0) {
                            const percentage = (currentTime / duration) * 100;
                            updateProgressBar(percentage, currentTime, duration);
                            b7Sync();
                        }
                    } catch (error) {
                        console.error('更新進度條錯誤:', error);
                    }
                }, 500);
            }

            function stopProgressUpdate() {
                if (progressUpdateInterval) {
                    clearInterval(progressUpdateInterval);
                    progressUpdateInterval = null;
                }
            }

            function updateProgressBar(percentage, currentTime, duration) {

                // Playback timing remains available for synchronization; no visible timeline.
            }
            function formatTime(seconds) {
                if (isNaN(seconds) || seconds < 0) return '0:00';

                const mins = Math.floor(seconds / 60);
                const secs = Math.floor(seconds % 60);
                return mins + ':' + (secs < 10 ? '0' : '') + secs;
            }
            function toggleMobileVolume() {
                const container = document.getElementById('mobileVolumeControl');
                if (!container) return;

                if (container.style.display === 'none') {
                    container.style.display = 'flex';
                    // 更新當前音量顯示
                    if (AppState.player && AppState.player.getVolume) {
                        const currentVolume = AppState.player.getVolume();
                        updateMobileVolumeDisplay(currentVolume);
                    }
                } else {
                    container.style.display = 'none';
                }
            }

            // 手機版：更新音量顯示
            function updateMobileVolumeDisplay(volume) {
                const volumeValue = document.getElementById('mobileVolumeValue');
                const volumeSlider = document.getElementById('mobileVolumeSlider');
                const volumeNumber = document.getElementById('mobileVolumeNumber');

                if (volumeValue) volumeValue.textContent = volume;
                if (volumeSlider) { volumeSlider.value = volume; volumeSlider.style.setProperty('--volume-fill', Math.max(0, Math.min(100, Number(volume))) + '%'); }
                if (volumeNumber) volumeNumber.textContent = volume;
            }
