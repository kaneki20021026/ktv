            function b7NeedleReset(){
                clearTimeout(b7.needleTimer);b7.needleTimer=0;
                const n=byId('b7Needle');n.classList.add('instant');n.classList.remove('show','contact');void n.getBoundingClientRect();n.classList.remove('instant');
            }
            function b7NeedleDelay(ms,fn){
                clearTimeout(b7.needleTimer);
                b7.needleTimer=setTimeout(()=>{b7.needleTimer=0;fn()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms);
            }
            function b7Draw(p){
                b7.p=Math.max(0,Math.min(1,p));
                const t=b7.p*b7.p*(3-2*b7.p), mix=(a,b,v)=>a+(b-a)*Math.max(0,Math.min(1,v));
                const x=t<.48?mix(0,67,(t-.12)/.36):t<.62?67:mix(67,0,(t-.62)/.38);
                const scale=t<.48?mix(.94,.98,t/.48):t<.62?.98:mix(.98,1.06,(t-.62)/.38);
                const f=Math.max(0,Math.min(1,(t-.39)/.38));
                const record=byId('record'),preview=byId('songPreview');
                if(matchMedia('(min-width:769px)').matches){
                    record.style.transform='translateX('+(55*t)+'%) scale('+(0.94+0.06*t)+')';
                    record.style.opacity=Math.min(1,t/.12);
                    preview.style.transform='none';preview.style.opacity='1';
                    record.closest('.deck').style.setProperty('--record-reserve',(60.5*t)+'px');
                    return;
                }
                record.style.transform='translateX('+(55*t)+'%) scale('+(0.94+0.06*t)+')';
                record.style.opacity=Math.min(1,t/.12);
                preview.style.transform='none';preview.style.opacity='1';
                const deck=record.closest('.deck');
                const target=b7.phase==='opening'?0.5:b7.phase==='closing'||b7.phase==='closed'?0:0.5;
                deck.style.setProperty('--mobile-title-target',String(target));
                deck.style.setProperty('--mobile-title-offset',String(0.5*t-target));
            }

            function b7ResetAngle(){
                const img=byId('recordCover');
                byId('record').classList.remove('playing-record');
                img.style.animation='none';void img.offsetWidth;img.style.animation='';
            }
            function b7Ready(){
                try{return !!b7.wanted && visualPlayer()?.getPlayerState?.()===YT.PlayerState.PLAYING &&
                    visualPlayer()?.getVideoData?.()?.video_id===b7.wanted;}catch(e){return false}
            }

            function b7CropThumbnail(url){
                if(b7CropCache.has(url))return b7CropCache.get(url);
                const task=new Promise(resolve=>{
                    const img=new Image();
                    let settled=false;
                    const finish=value=>{if(settled)return;settled=true;clearTimeout(timeout);resolve(value)};
                    const timeout=setTimeout(()=>finish(url),5000);
                    img.crossOrigin='anonymous';
                    img.onerror=()=>finish(url);
                    img.onload=()=>{
                        if(settled)return;
                        try{
                            const w=img.naturalWidth,h=img.naturalHeight;
                            if(w<32||h<32)return finish(url);
                            const canvas=document.createElement('canvas');
                            canvas.width=w;canvas.height=h;
                            const ctx=canvas.getContext('2d',{willReadFrequently:true});
                            ctx.drawImage(img,0,0);
                            const data=ctx.getImageData(0,0,w,h).data;
                            const dark=(x,y)=>{const i=(y*w+x)*4;return data[i+3]>240 && Math.max(data[i],data[i+1],data[i+2])<=22};
                            const row=y=>{let n=0;for(let x=0;x<w;x++)if(dark(x,y))n++;return n/w>=.98};
                            const col=x=>{let n=0;for(let y=0;y<h;y++)if(dark(x,y))n++;return n/h>=.98};
                            const scan=(length,test,reverse)=>{let n=0;while(n<Math.floor(length*.24)&&test(reverse?length-1-n:n))n++;return n>=2?n:0};
                            let top=scan(h,row,false),bottom=scan(h,row,true),left=scan(w,col,false),right=scan(w,col,true);
                            // Require paired, approximately symmetric bars to avoid cropping dark scenes.
                            if(!top||!bottom||Math.abs(top-bottom)>Math.max(3,.35*Math.max(top,bottom)))top=bottom=0;
                            if(!left||!right||Math.abs(left-right)>Math.max(3,.35*Math.max(left,right)))left=right=0;
                            if(!(top||bottom||left||right))return finish(url);
                            const cw=w-left-right,ch=h-top-bottom;
                            const out=document.createElement('canvas');out.width=cw;out.height=ch;
                            out.getContext('2d').drawImage(img,left,top,cw,ch,0,0,cw,ch);
                            finish(out.toDataURL('image/jpeg',.94));
                        }catch(e){finish(url)}
                    };
                    img.src=url;
                });
                b7CropCache.set(url,task);
                if(b7CropCache.size>64)b7CropCache.delete(b7CropCache.keys().next().value);
                return task;
            }
            function b7Artwork(){
                b7.shown=b7.wanted;
                const id=b7.shown, record=byId('record'),cover=byId('recordCover'),preview=byId('songPreview');
                byId('b7Art').hidden=!id;record.hidden=!id;
                if(id){
                    const url=getThumbnailUrl(id);
                    cover.onerror=()=>{if(b7.shown===id){if(cover.src!==url){cover.src=url;preview.src=url}else{record.hidden=true;byId('b7Art').hidden=true}}};
                    cover.src=url;preview.src=url;
                    b7CropThumbnail(url).then(src=>{
                        if(b7.shown!==id||b7.wanted!==id||src===url)return;
                        cover.src=src;preview.src=src;
                    });
                }
                else{cover.removeAttribute('src');preview.removeAttribute('src')}
                b7Draw(0);b7ResetAngle();
            }
            function b7Move(open,afterNeedle=false){
                cancelAnimationFrame(b7.frame);
                const needle=byId('b7Needle');
                clearTimeout(b7.needleTimer);b7.needleTimer=0;
                if(open)b7NeedleReset();
                else if(!afterNeedle&&needle.classList.contains('show')){
                    b7.phase='needle-out';needle.classList.remove('contact');
                    b7NeedleDelay(550,()=>{b7NeedleReset();b7Move(false,true)});return;
                }else b7NeedleReset();
                if(open){b7Draw(0);b7ResetAngle()}else byId('record').classList.remove('playing-record');
                b7.phase=open?'opening':'closing';
                const from=b7.p,to=open?1:0,start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1500*Math.abs(to-from);
                function tick(now){
                    const t=duration?Math.min(1,(now-start)/duration):1;
                    b7Draw(from+(to-from)*t);
                    if(t<1){b7.frame=requestAnimationFrame(tick);return}
                    b7.frame=0;b7.phase=open?'spinning':'closed';
                    if(open){
                        b7.phase='needle-in';needle.classList.add('show');
                        b7NeedleDelay(100,()=>{needle.classList.add('contact');b7NeedleDelay(550,()=>{b7.phase='spinning';byId('record').classList.add('playing-record');b7Sync()})});
                    }else{b7ResetAngle();if(b7.shown!==b7.wanted)b7Artwork()}
                    b7Sync();
                }
                b7.frame=requestAnimationFrame(tick);
            }

            function b7ShowIdle(){
                const record=byId('record'),deck=record.closest('.deck');
                if(deck.classList.contains('b7-idle'))return;
                cancelAnimationFrame(b7.frame);b7.frame=0;
                clearTimeout(b7.waitTimer);b7.waitTimer=0;
                b7NeedleReset();b7ResetAngle();
                b7.wanted=b7.shown=null;b7.phase='closed';b7.ending=false;b7.delay=false;b7.readySince=null;b7.pauseRequested=false;b7CancelPauseCheck();
                deck.classList.add('b7-idle');
                byId('b7Art').hidden=false;record.hidden=false;
                byId('recordCover').onerror=null;
                byId('recordCover').src=b7IdleVinyl;byId('songPreview').src=b7IdleSleeve;
                b7.phase='idle';b7Draw(1);
                record.classList.add('playing-record');
                byId('b7Needle').classList.add('show','contact');
            }
            function b7CancelPauseCheck(){
                clearTimeout(b7.pauseTimer);b7.pauseTimer=0;b7.pauseConfirmed=false;
            }
            function b7SchedulePauseCheck(){
                if(b7.pauseTimer||b7.pauseConfirmed||b7.pauseRequested||!b7.wanted)return;
                const video=b7.wanted;
                b7.pauseTimer=setTimeout(()=>{
                    b7.pauseTimer=0;
                    const player=AppState.player;
                    if(b7.wanted!==video||player?.getVideoData?.()?.video_id!==video||
                        player?.getPlayerState?.()!==YT.PlayerState.PAUSED)return;
                    b7.pauseConfirmed=true;b7Sync();
                },500);
            }
            // A seek may report PAUSED or BUFFERING even when the user did not pause.
            function b7ShouldRetract(state,position,duration,sameVideo,pauseRequested,repeat,states){
                if(!sameVideo)return false;
                if(state===states.PAUSED && pauseRequested)return true;
                if(!Number.isFinite(position)||position<0)return false;
                return position<1 || (repeat!==2 && Number.isFinite(duration) && duration>0 && duration-position<=2);
            }
            function b7Sync(){
                const song=AppState.queue[AppState.currentSongIndex];
                const wanted=song?extractVideoId(song.url):null;
                if(!song){if(initialQueueReady&&initialIndexReady)b7ShowIdle();return}
                const deck=byId('record').closest('.deck');
                if(deck.classList.contains('b7-idle')){
                    deck.classList.remove('b7-idle');
                    b7.phase='closed';b7NeedleReset();b7ResetAngle();
                    b7Draw(0);
                    if(!wanted)b7Artwork();
                }
                if(wanted!==b7.wanted){
                    b7.delay=!!wanted && !!b7.wanted;
                    b7.wanted=wanted;
                    b7.ending=false;b7.pauseRequested=false;b7CancelPauseCheck();
                    cancelAnimationFrame(b7.frame);b7.frame=0;b7.phase='closed';
                    b7NeedleReset();b7Artwork();
                    // Update the visible sleeve and title immediately, independently of the old disc.
                    byId('currentSong').textContent=song?.songName || '等待點歌';
                    updateCurrentChannel(song);
                    const preview=byId('songPreview');
                    if(wanted){
                        byId('b7Art').hidden=false;
                        preview.style.opacity='1';
                        preview.style.transform='none';
                    }else preview.removeAttribute('src');
                    b7.readySince=null;
                    clearTimeout(b7.waitTimer);b7.waitTimer=0;
                }
                const ready=b7Ready();
                if(!ready){
                    b7.readySince=null;
                    clearTimeout(b7.waitTimer);b7.waitTimer=0;
                }else if(b7.delay && b7.readySince===null){
                    b7.readySince=performance.now();
                }
                if(ready){
                    const player=visualPlayer();
                    const duration=Number(player.getDuration?.()), position=Number(player.getCurrentTime?.());
                    const nearEnd=(followerSession()?.playback_repeat??b7.repeat)!==2 && duration>0 && position>=0 && duration-position<=2;
                    if(nearEnd){
                        b7.ending=true;
                        clearTimeout(b7.waitTimer);b7.waitTimer=0;
                        if(b7.phase==='opening'||b7.phase==='spinning'||b7.phase==='needle-in')b7Move(false);
                        return;
                    }
                    b7.ending=false;
                }
                if(b7.ending || b7.phase==='closing'||b7.phase==='needle-out')return;
                if(b7.shown!==b7.wanted){
                    if(b7.phase!=='closed'){b7Move(false);return}
                    b7Artwork();
                }
                if(ready&&b7.phase==='closed'){
                    const remaining=b7.delay?100-(performance.now()-b7.readySince):0;
                    if(remaining>0){
                        if(!b7.waitTimer)b7.waitTimer=setTimeout(()=>{b7.waitTimer=0;b7Sync()},Math.ceil(remaining));
                        return;
                    }
                    b7.delay=false;b7.readySince=null;
                    clearTimeout(b7.waitTimer);b7.waitTimer=0;
                    b7Move(true);
                }else if(!ready&&(b7.phase==='opening'||b7.phase==='spinning'||b7.phase==='needle-in')){
                    const player=visualPlayer();
                    const follower = followerSession();
                    if(player?.getPlayerState && typeof YT!=='undefined' && b7ShouldRetract(
                        player.getPlayerState(),Number(player.getCurrentTime?.()),Number(player.getDuration?.()),
                        player.getVideoData?.()?.video_id===b7.wanted,
                        follower ? !!follower.playback_pause : b7.pauseRequested || b7.pauseConfirmed,
                        follower?.playback_repeat ?? b7.repeat, YT.PlayerState
                    ))b7Move(false);
                }
            }
