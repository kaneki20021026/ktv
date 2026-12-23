            function dvdIdleTick(t) {
                dvdIdle.frame=0;
                const screen=byId('welcome'),logo=byId('dvdIdleLogo');
                if(screen.hidden)return;
                const dt=dvdIdle.last===null?0:Math.min(t-dvdIdle.last,40)/1000;
                dvdIdle.last=t;
                const rect=logo.getBoundingClientRect(), vb=logo.viewBox.baseVal;
                const bounds=logo.getBBox();
                const sx=rect.width/vb.width, sy=rect.height/vb.height;
                const left=-(bounds.x-vb.x)*sx, top=-(bounds.y-vb.y)*sy;
                const w=Math.max(left,screen.clientWidth-(bounds.x+bounds.width-vb.x)*sx);
                const h=Math.max(top,screen.clientHeight-(bounds.y+bounds.height-vb.y)*sy);
                if(w>left&&h>top&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
                    const speed=screen.clientWidth*.14;
                    dvdIdle.x+=dvdIdle.dx*speed*dt;dvdIdle.y+=dvdIdle.dy*speed*.82*dt;
                    let hit=false;
                    if(dvdIdle.x>=w){dvdIdle.x=w;dvdIdle.dx=-1;hit=true}else if(dvdIdle.x<=left){dvdIdle.x=left;dvdIdle.dx=1;hit=true}
                    if(dvdIdle.y>=h){dvdIdle.y=h;dvdIdle.dy=-1;hit=true}else if(dvdIdle.y<=top){dvdIdle.y=top;dvdIdle.dy=1;hit=true}
                    if(hit)dvdIdle.color=(dvdIdle.color+1)%dvdIdleColors.length;
                }
                dvdIdle.x=Math.max(left,Math.min(w,dvdIdle.x));dvdIdle.y=Math.max(top,Math.min(h,dvdIdle.y));
                logo.style.transform='translate('+dvdIdle.x+'px,'+dvdIdle.y+'px)';
                logo.style.color=dvdIdleColors[dvdIdle.color];
                dvdIdle.frame=requestAnimationFrame(dvdIdleTick);
            }
            function refreshWelcomeVisibility() {
                const welcome=byId("welcome");
                welcome.hidden = !initialQueueReady || !initialIndexReady || Boolean(AppState.queue[AppState.currentSongIndex]);
                if(welcome.hidden){
                    cancelAnimationFrame(dvdIdle.frame);dvdIdle.frame=0;dvdIdle.last=null;
                }else if(!dvdIdle.frame){
                    dvdIdle.last=null;dvdIdle.frame=requestAnimationFrame(dvdIdleTick);
                }
            }

            function wakeScreen() {
                stage.classList.remove('idle');
                clearTimeout(idleTimer);
                if (stage.classList.contains('fake-fullscreen')) {
                    idleTimer = setTimeout(() => stage.classList.add('idle'), 3000);
                }
            }

            // Fullscreen the wrapper, keeping the lyrics alongside the YouTube iframe.
            async function toggleFakeFullscreen() {
                byId('controlModal').close();
                const entering = stage.classList.toggle('fake-fullscreen');
                wakeScreen();
                if (entering) {
                    try { await stage.requestFullscreen(); }
                    catch { /* The fixed layout also works on browsers without element fullscreen. */ }
                } else if (document.fullscreenElement === stage) {
                    await document.exitFullscreen();
                }
            }
