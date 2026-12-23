            function activeLyricsSession() {
                if (!lyricsConnected || pageSuspended || !validLyricsSession(latestLyricsSession, lyricsNow())) return null;
                return latestLyricsSession;
            }
            function ownsLyricsSession() {
                return sameLyricsSession(activeLyricsSession(), localLyricsSession, AppState.lyricsSync.deviceId);
            }
            function followerSession() {
                const data = activeLyricsSession();
                if (!data || ownsLyricsSession()) return null;
                // Do not pause our own player during a pending server check.
                return sameLyricsSession(data, verifyingSession, AppState.lyricsSync.deviceId) ? null : data;
            }
            function remoteOnly(){return !!followerSession()&&!AppState.settings.autoplayEnabled}
            function masterPlayback(){const p=AppState.player;return {playback_state:p?.getPlayerState?.()??-1,playback_duration:Number(p?.getDuration?.())||0,playback_video:p?.getVideoData?.()?.video_id||'',playback_repeat:b7.repeat,playback_pause:!!(b7.pauseRequested||b7.pauseConfirmed),playback_ack:remoteCommandSeen||''}}
            function visualPlayer(){const d=followerSession();return d?{getPlayerState:()=>d.playback_state??-1,getCurrentTime:()=>d.current_time,getDuration:()=>d.playback_duration,getVideoData:()=>({video_id:d.playback_video||''})}:AppState.player}
            function displayedPlaying(){return !!AppState.queue[AppState.currentSongIndex]&&visualPlayer()?.getPlayerState?.()===1}
            function reconcileRemoteMode(){const remote=remoteOnly();const p=AppState.player;byId('lyricsSection').classList.toggle('show',AppState.lyrics.overlay&&!remote);byId('player-container').classList.toggle('remote-only',remote);
                if(remote){const state=p?.getPlayerState?.();if(state===1||state===3)p.pauseVideo?.();if(!remoteModeWas){stopProgressUpdate();stopLyricsSync();}}
                if(remote!==remoteModeWas){remoteModeWas=remote;AppState.sync.hasSeenRemoteState=false;b7CancelPauseCheck();b7.pauseRequested=false;}
                updateMobilePlayPauseButton();
            }
            async function sendRemotePlayback(){const d=followerSession();if(!d||!remoteOnly())return;const session=d.session_id,id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();try{await lyricsSyncRef.transaction(current=>{if(!lyricsConnected||!remoteOnly()||!validLyricsSession(current,lyricsNow())||current.session_id!==session)return;const pending=current.playback_command;const active=pending&&pending.id!==current.playback_ack&&lyricsNow()-pending.created<8000;const playing=active?pending.play:current.playback_state===1;return {...current,playback_command:{id,play:!playing,created:lyricsNow(),session_id:session}}},undefined,false)}catch(e){console.warn('遙控播放失敗',e)}}
            function receiveRemotePlayback(data){const cmd=data?.playback_command;if(!ownsLyricsSession()||!cmd||cmd.session_id!==localLyricsSession||cmd.id===remoteCommandSeen||cmd.id===data.playback_ack||typeof cmd.play!=='boolean'||!Number.isFinite(cmd.created)||Math.abs(lyricsNow()-cmd.created)>8000||!AppState.player?.getPlayerState)return;remoteCommandSeen=cmd.id;if(cmd.play){b7.pauseRequested=false;AppState.player.playVideo()}else{b7.pauseRequested=true;AppState.player.pauseVideo()}}
            function validLyricsSession(data,now){
                return !!(data&&typeof data.session_id==='string'&&data.session_id&&data.master_device_id&&Number.isFinite(data.last_update)&&now-data.last_update<=10000&&data.last_update-now<=10000);
            }
            function sameLyricsSession(data,session,device){
                return !!(session&&data?.session_id===session&&data.master_device_id===device);
            }

            function saveMasterSession(session) {
                savedSession = session;
                try {
                    if (session) sessionStorage.setItem(masterKey, session);
                    else sessionStorage.removeItem(masterKey);
                } catch (_) { /* In-memory recovery still works on reconnect. */ }
            }
            function releaseTabLock() {
                unlockSession?.();
                unlockSession = null;
                lockedSession = null;
            }
            function forgetMasterSession() {
                saveMasterSession(null);
                releaseTabLock();
            }
            // Duplicating a tab can copy sessionStorage. Only the live holder of
            // the original ticket may renew it. Different tickets never block a switch.
            async function reserveTab(session) {
                if (lockedSession === session) return true;
                if (!navigator.locks) return true;
                return new Promise((resolve, reject) => {
                    navigator.locks.request('siamKtv.master.' + session, {ifAvailable:true}, lock => {
                        if (!lock || pageSuspended) { resolve(false); return; }
                        releaseTabLock();
                        lockedSession = session;
                        return new Promise(release => {
                            unlockSession = release;
                            resolve(true);
                        });
                    }).catch(reject);
                });
            }
            function matchesOwner(current, expected) {
                return (current?.session_id ?? null) === (expected?.session_id ?? null)
                    && (current?.master_device_id ?? null) === (expected?.master_device_id ?? null);
            }
            function recheckMasterSession() {
                connectionEpoch++;
                latestLyricsSession = null;
                nextRestoreAt = 0;
                applyLyricsOwnership();
                if (!lyricsConnected || pageSuspended) return;
                const epoch = connectionEpoch, revision = lyricsRevision;
                const read = lyricsSyncRef.get();
                read.then(snapshot => {
                    // A newer listener event (including a reset to null) takes precedence.
                    if (epoch === connectionEpoch && revision === lyricsRevision) handleLyricsSyncUpdate(snapshot.val());
                }).catch(error => console.warn('讀取主裝置失敗', error));
                restoreMasterSession(read);
            }
            async function restoreMasterSession(read) {
                if (!savedSession || !lyricsConnected || pageSuspended || ownsLyricsSession()
                    || lyricsActionBusy || verifyingSession || Date.now() < nextRestoreAt) return;
                const session = savedSession, device = AppState.lyricsSync.deviceId;
                const epoch = connectionEpoch;
                const currentAttempt = () => epoch === connectionEpoch && savedSession === session;
                verifyingSession = session;
                try {
                    const reserved = await reserveTab(session);
                    if (!currentAttempt()) {
                        if (lockedSession === session && savedSession !== session) releaseTabLock();
                        return;
                    }
                    if (!reserved) { forgetMasterSession(); return; }
                    const snapshot = await (read || lyricsSyncRef.get());
                    if (!currentAttempt()) return;
                    if (!sameLyricsSession(snapshot.val(), session, device)) {
                        forgetMasterSession();
                        return;
                    }
                    // On browsers without Web Locks, fence copied tickets with a
                    // fresh session ID in the same compare-and-set transaction.
                    const renewed = navigator.locks ? session : newSessionId();
                    const result = await lyricsSyncRef.transaction(current => {
                        if (!currentAttempt() || !sameLyricsSession(current, session, device)) return;
                        return {...current, session_id:renewed, last_update:firebase.database.ServerValue.TIMESTAMP};
                    }, undefined, false);
                    if (!currentAttempt()) return;
                    if (!result.committed || !sameLyricsSession(latestLyricsSession, renewed, device)) {
                        if (!sameLyricsSession(latestLyricsSession, session, device)) forgetMasterSession();
                        return;
                    }
                    saveMasterSession(renewed);
                    localLyricsSession = renewed;
                    remoteCommandSeen = remoteCommandSeen || result.snapshot.val().playback_ack || null;
                } catch (error) {
                    nextRestoreAt = Date.now() + 2000;
                    console.warn('恢復主裝置失敗', error);
                } finally {
                    verifyingSession = null;
                    applyLyricsOwnership();
                    if (ownsLyricsSession()) {
                        startMasterDeviceSync();
                        receiveRemotePlayback(latestLyricsSession);
                    }
                }
            }
            function stopMasterSession(){
                const sync=AppState.lyricsSync;
                localLyricsSession=null;
                sync.isMasterDevice=false;sync.syncEnabled=false;
                clearInterval(sync.syncInterval);sync.syncInterval=null;
            }
            function applyLyricsOwnership() {
                const sync = AppState.lyricsSync;
                const active = activeLyricsSession();
                const own = ownsLyricsSession();
                if (!own) stopMasterSession();
                if (!active || sync.masterDeviceId !== active.master_device_id) sync.lastSyncTime = 0;
                sync.hasMasterDevice = !!active;
                sync.masterDeviceId = active?.master_device_id ?? null;
                sync.isMasterDevice = sync.syncEnabled = own;
                updateMasterDeviceButton();
                reconcileRemoteMode();
                reconcileEntertainment();
                return !!active;
            }
            async function setAsMasterDevice() {
                if (lyricsActionBusy || verifyingSession || ownsLyricsSession() || pageSuspended) return;
                if (!lyricsConnected) return showKtvNotice({heading:'連線警告',title:'目前未連線',body:'請稍後再試。'});
                lyricsActionBusy = true;
                const epoch = connectionEpoch;
                const session = newSessionId();
                const changed = {heading:'同步設定',title:'同步設定已變更',body:'請重新設定。'};
                try {
                    const expected = (await lyricsSyncRef.get()).val();
                    if (epoch !== connectionEpoch) return showKtvNotice(changed);
                    // A paused or sleeping tab can still return. Confirm even when
                    // it shares this browser's device ID or its heartbeat expired.
                    if ((expected?.session_id || expected?.master_device_id) && !(await showKtvNotice({
                        heading:'主要裝置',title:'切換主要裝置？',body:'其他裝置將跟隨此裝置的歌詞進度。',
                        accept:'確認切換',confirm:true
                    }))) return;
                    if (epoch !== connectionEpoch || !(await reserveTab(session))) return showKtvNotice(changed);
                    const device = AppState.lyricsSync.deviceId;
                    remoteCommandSeen = null;
                    const payload = {
                        ...masterPlayback(), session_id:session, master_device_id:device,
                        current_time:AppState.player?.getCurrentTime?.() || 0,
                        current_index:AppState.lyrics.currentIndex,
                        song_id:AppState.queue[AppState.currentSongIndex]?.url || '',
                        last_update:firebase.database.ServerValue.TIMESTAMP
                    };
                    verifyingSession = session;
                    const result = await lyricsSyncRef.transaction(current => {
                        if (epoch === connectionEpoch && matchesOwner(current, expected)) return payload;
                    }, undefined, false);
                    if (!result.committed) return showKtvNotice(changed);
                    if (epoch !== connectionEpoch) {
                        // The write completed across a disconnect. Verify before enabling output.
                        saveMasterSession(session);
                        return showKtvNotice(changed);
                    }
                    if (!sameLyricsSession(latestLyricsSession, session, device)) return showKtvNotice(changed);
                    saveMasterSession(session);
                    localLyricsSession = session;
                    applyLyricsOwnership();
                    startMasterDeviceSync();
                    return showKtvNotice({heading:'設定完成',title:'已設為主要裝置',body:'其他裝置將同步此裝置的歌詞進度。',success:true});
                } catch (error) {
                    console.error(error);
                    return showKtvNotice({heading:'設定失敗',title:'暫時無法設定',body:'請稍後再試。'});
                } finally {
                    verifyingSession = null;
                    lyricsActionBusy = false;
                    if (lockedSession !== savedSession) releaseTabLock();
                    applyLyricsOwnership();
                }
            }
            async function unsetMasterDevice() {
                if (lyricsActionBusy || !ownsLyricsSession()) return;
                lyricsActionBusy = true;
                const session = localLyricsSession, device = AppState.lyricsSync.deviceId;
                forgetMasterSession();
                stopMasterSession();
                try {
                    const result = await lyricsSyncRef.transaction(current =>
                        sameLyricsSession(current, session, device) ? null : undefined, undefined, false);
                    if (!result.committed) return showKtvNotice({heading:'同步設定',title:'同步設定已變更'});
                    return showKtvNotice({heading:'設定完成',title:'已取消主要裝置',success:true});
                } catch (error) {
                    console.error(error);
                    return showKtvNotice({heading:'設定失敗',title:'取消主要裝置失敗'});
                } finally {
                    lyricsActionBusy = false;
                    applyLyricsOwnership();
                }
            }
            function startMasterDeviceSync(){
                const sync=AppState.lyricsSync;
                if(!sync.isMasterDevice||!localLyricsSession)return;
                clearInterval(sync.syncInterval);
                sync.syncInterval=setInterval(async()=>{
                    if(!ownsLyricsSession() || lyricsWriteBusy) return;
                    const session=localLyricsSession,device=sync.deviceId;
                    const song=AppState.queue[AppState.currentSongIndex];
                    const payload={...masterPlayback(),current_time:AppState.player?.getCurrentTime?.()||0,current_index:AppState.lyrics.currentIndex,song_id:song?.url||'',song_name:song?.songName||'',...labHeartbeat(),lab_packet:Lab.version?Lab.packet:null,lyrics_enabled:true,last_update:firebase.database.ServerValue.TIMESTAMP};
                    lyricsWriteBusy=true;
                    try{
                        const epoch = connectionEpoch;
                        const result = await lyricsSyncRef.transaction(current => {
                            if (epoch === connectionEpoch && ownsLyricsSession() && sameLyricsSession(current,session,device)) {
                                return {...current, ...payload};
                            }
                        }, undefined, false);
                        if (!result.committed && epoch === connectionEpoch && localLyricsSession === session) {
                            recheckMasterSession();
                        }
                    } catch (error) {
                        console.warn('同步歌詞進度失敗:',error);
                        if (localLyricsSession === session) recheckMasterSession();
                    }
                    finally{lyricsWriteBusy=false;}
                },500);
            }
            function handleLyricsSyncUpdate(data){
                if (!lyricsConnected || pageSuspended) return;
                if (localLyricsSession && !sameLyricsSession(data, localLyricsSession, AppState.lyricsSync.deviceId)) {
                    forgetMasterSession();
                }
                if (!matchesOwner(data, latestLyricsSession)) AppState.lyricsSync.lastSyncTime = 0;
                latestLyricsSession = data;
                restoreMasterSession();
                if (!applyLyricsOwnership()) return;
                if (ownsLyricsSession()) {
                    receiveRemotePlayback(data);
                    return;
                }
                if (!followerSession()) return;
                // 檢查是否為當前歌曲
                const currentSong = AppState.queue[AppState.currentSongIndex];
                if (!currentSong || currentSong.url !== data.song_id) {
                    return;
                }

                labReceive(data);
            }

            async function resetAllMasterDevices(){
                if (lyricsActionBusy) return;
                const expected = latestLyricsSession;
                if(!(await showKtvNotice({"heading":"重置同步設定","title":"確定重置同步設定？","body":"所有裝置將停止歌詞同步，並恢復為獨立模式。","note":"不會刪除歌單、歌曲或其他設定。","accept":"確認重置","confirm":true})))return;
                if(!lyricsConnected){await showKtvNotice({"heading":"連線警告","title":"目前未連線","body":"請稍後再試。"});return;}
                if (lyricsActionBusy || !matchesOwner(latestLyricsSession, expected)) {
                    return showKtvNotice({heading:'同步設定',title:'同步設定已變更',body:'請重新確認。'});
                }
                lyricsActionBusy=true;
                forgetMasterSession();
                stopMasterSession();
                try{
                    const result = await lyricsSyncRef.transaction(current =>
                        lyricsConnected && matchesOwner(current, expected) ? null : undefined, undefined, false);
                    if(!result.committed)throw new Error('reset aborted');
                    await showKtvNotice({"heading":"重置完成","title":"同步設定已重置","body":"已清除主裝置設定。","note":"如需再次同步，請手動設定主要裝置。","success":true});
                }catch(error){console.error(error);await showKtvNotice({"heading":"重置失敗","title":"暫時無法重置","body":"請檢查網絡連線後再試。","note":"尚未確認同步設定已清除。"});}
                finally { lyricsActionBusy=false; applyLyricsOwnership(); }
            }
