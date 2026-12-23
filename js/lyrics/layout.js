            function followLine(line) {
                if (!AppState.lyrics.autoScroll || !line?.isConnected || !line.classList.contains('current')) return;
                const panel = byId('fullLyricsContainer');
                panel.scrollTo({top: line.offsetTop - (panel.clientHeight-line.offsetHeight)/2, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
            }

            // Parenthetical phrases are atomic when they fit a complete line.
            function fullLyricParenText(text) {
                return text.replace(/[ \t]*([（(])[ \t]*/g,'$1').replace(/[ \t]*([）)])/g,'$1');
            }
            function fullLyricParenSpacing(text) {
                return Array.from(text).reduce((sum,ch,i,chars)=>sum+(/[（(]/.test(ch)?2+(i>0?3:0):/[）)]/.test(ch)?2:0),0);
            }
            function paintFullLyricText(node,text) {
                let buffer='';
                const flush=()=>{if(buffer){node.append(document.createTextNode(buffer));buffer='';}};
                Array.from(text).forEach((ch,i)=>{
                    if(!/[（）()]/.test(ch)){buffer+=ch;return;}
                    flush();
                    const mark=document.createElement('span');
                    mark.textContent=ch;
                    if(/[（(]/.test(ch)){mark.style.paddingRight='2px';if(i>0)mark.style.paddingLeft='3px';}
                    else mark.style.paddingLeft='2px';
                    node.append(mark);
                });
                flush();
            }
            // Measure at the maximum active size, keeping wrapping stable as highlighting moves.
            function layoutFullLyric(text, width, measure) {
                const floor = n => Math.floor(n * 10) / 10;
                const base = floor(Math.max(18, Math.min(40, width * .075)) * .9 * fullLyricScale);
                const tokens = t => t.match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*|\s+|[，。！？、；：,.!?;:]+|[^\s]/gu) || [t];
                const punctStart = /^[，。！？、；：,.!?;:]/;
                const punctEnd = /[，。！？、；：,.!?;:]$/;
                const active = 1.1;
                if (/[（(][^（）()]*[）)]/.test(text)) {
                    text=fullLyricParenText(text);
                    const m=t=>measure(t,base*active)+fullLyricParenSpacing(t);
                    const groups=text.match(/\([^()（）]*\)|（[^()（）]*）|[^()（）]+|[()（）]/gu)||[text];
                    const units=groups.flatMap(g=>/^(?:\([^()]*\)|（[^（）]*）)$/.test(g)&&m(g)<=width?[g]:tokens(g));
                    const parts=[];let line='';
                    for(const unit of units){
                        if(m((line+unit).trim())<=width){line+=unit;continue;}
                        if(line.trim())parts.push(line.trim());
                        line='';
                        if(m(unit.trim())<=width){line=unit.trimStart();continue;}
                        for(const ch of Array.from(unit)){
                            if(line&&m(line+ch)>width){parts.push(line.trim());line='';}
                            line+=ch;
                        }
                    }
                    if(line.trim())parts.push(line.trim());
                    return {size:base,parts:parts.length?parts:[text]};
                }
                const natural = measure(text, base * active);
                if (natural <= width) return {size:base, parts:[text]};
                if (natural <= width * 1.12) return {size:floor(base * width / natural), parts:[text]};
                const min = Math.min(base, 16.5 * fullLyricScale);
                const units = tokens(text);
                let best = null;
                for (let i = 1; i < units.length; i++) {
                    const left = units.slice(0,i).join('').trim();
                    const right = units.slice(i).join('').trim();
                    if (!left || !right || punctStart.test(right)) continue;
                    const lw = measure(left,base*active), rw = measure(right,base*active);
                    const max = Math.max(lw,rw);
                    const size = Math.min(base,floor(base*width/max));
                    if (size < min) continue;
                    const score = size/base + Math.min(lw,rw)/max*.19 + (punctEnd.test(left) ? .035 : 0);
                    if (!best || score > best.score) best = {size,parts:[left,right],score};
                }
                if (best) return best;
                const size = floor(Math.max(min,base*.75));
                const m = t => measure(t,size*active);
                let remaining = units.slice(), parts = [];
                while (remaining.length) {
                    const whole = remaining.join('').trim();
                    if (!whole) break;
                    if (m(whole) <= width) { parts.push(whole); break; }
                    let fit = 0;
                    for (let i=1;i<=remaining.length;i++) {
                        if (m(remaining.slice(0,i).join('').trim()) <= width) fit=i;
                        else break;
                    }
                    if (!fit) {
                        const first=remaining.shift(), chars=Array.from(first);
                        let j=1;
                        while(j<chars.length && m(chars.slice(0,j+1).join(''))<=width) j++;
                        parts.push(chars.slice(0,j).join(''));
                        if(j<chars.length) remaining.unshift(chars.slice(j).join(''));
                        continue;
                    }
                    const target=m(whole)/Math.ceil(m(whole)/width);
                    let chosen=fit, score=Infinity;
                    for(let i=1;i<=fit;i++){
                        const left=remaining.slice(0,i).join('').trim(),right=remaining.slice(i).join('').trim();
                        if(!left||!right||punctStart.test(right)) continue;
                        const value=Math.abs(m(left)-target)-(punctEnd.test(left)?width*.17:0);
                        if(value<score){score=value;chosen=i}
                    }
                    parts.push(remaining.slice(0,chosen).join('').trim());
                    remaining=remaining.slice(chosen);
                }
                return {size,parts:parts.length?parts:[text]};
            }

            function watchLyricRows() {
                if (!lyricLayers) return;
                lyricLayers.disconnect();
                for (const row of fullLyricPanel.querySelectorAll('.full-lyric-line')) {
                    if (lyricLayerMode.matches) lyricLayers.observe(row);
                    else row.removeAttribute('data-nearby');
                }
            }

            function setFullLyricSize(value, persist = true) {
                const number = Number(value);
                const percent = Number.isFinite(number) && number >= 70 && number <= 150 ? Math.round(number / 5) * 5 : lyricDefaults.fullSize;
                fullLyricScale = percent / 100;
                byId('fullLyricSize').value = String(percent);
                byId('fullLyricSizeValue').textContent = percent + '%';
                syncSettingRanges();
                fullLyricPanel.style.setProperty('--full-plain-scale', String(fullLyricScale));
                if (persist) { try { localStorage.setItem(fullLyricSizeKey, String(percent)); } catch (_) {} }
                scheduleFullLyricFit();
            }

            function fitFullLyrics() {
                if (!fullLyricPanel.clientWidth || !fullLyricMeasure) return;
                const lines = fullLyricPanel.querySelectorAll('.full-lyric-line[data-lyric]');
                if (!lines.length) return;
                const width = Math.max(40,fullLyricPanel.clientWidth-7);
                const family = getComputedStyle(lines[0]).fontFamily;
                const measure = (text,size) => {
                    fullLyricMeasure.font = '700 '+size+'px '+family;
                    return fullLyricMeasure.measureText(text).width;
                };
                for (const line of lines) {
                    const fit = layoutFullLyric(line.dataset.lyric,width,measure);
                    line.style.setProperty('--full-base',fit.size+'px');
                    const fragment = document.createDocumentFragment();
                    for (const text of fit.parts) {
                        const segment = document.createElement('div');
                        segment.className = 'full-lyric-segment';
                        const outline = document.createElement('span');
                        outline.className = 'full-lyric-outline';
                        outline.setAttribute('aria-hidden','true');
                        if (/[（(][^（）()]*[）)]/.test(line.dataset.lyric)) paintFullLyricText(outline,text); else outline.textContent=text;
                        const fill = document.createElement('span');
                        fill.className = 'full-lyric-fill';
                        if (/[（(][^（）()]*[）)]/.test(line.dataset.lyric)) paintFullLyricText(fill,text); else fill.textContent=text;
                        segment.append(outline,fill);
                        fragment.append(segment);
                    }
                    line.replaceChildren(fragment);
                }
            }
            function scheduleFullLyricFit() {
                cancelAnimationFrame(fullLyricFrame);
                fullLyricFrame=requestAnimationFrame(()=>{
                    fitFullLyrics();
                    followLine(fullLyricPanel.querySelector('.current'));
                });
            }

            function resetLyricSettings(){
                if(AppState.settings.autoplayEnabled)toggleAutoplay();
                setLyricsOverlay(lyricDefaults.overlay, false);
                byId('showNext').checked = lyricDefaults.preview;
                byId('lyricSize').value = lyricDefaults.size;
                byId('lyricGap').value = lyricDefaults.gap;
                selectCaptionMode(lyricDefaults.band);
                setFullLyricSize(lyricDefaults.fullSize);
            }

            // ========================================
            // 歌詞功能
            // ========================================

            function displayLyrics() {
                byId('lyricsSection').classList.toggle('show', AppState.lyrics.overlay&&!remoteOnly());
                byId('fullLyricsContainer').classList.remove('plain');
                const lyricsContainer = AppState.domCache.get('lyricsContainer');

                if (AppState.lyrics.current.length === 0) {
                    lyricsContainer.innerHTML = '';
                    return;
                }

                // 顯示歌詞 - 倒數點和第一句歌詞分開但視覺上組合
                let html = '';
                let hasCountdown = false;
                let countdownIndex = -1;
                let firstLyricIndex = -1;

                // 找到倒數和第一句歌詞的索引
                AppState.lyrics.current.forEach((line, index) => {
                    if (line.isCountdown) {
                        hasCountdown = true;
                        countdownIndex = index;
                    } else if (firstLyricIndex === -1) {
                        firstLyricIndex = index;
                    }
                });

                // Separate base and sung layers so fill and outline advance together.
                AppState.lyrics.current.forEach((line, index) => {
                    if (line.isCountdown) {
                        html += `<div class="lyrics-line lyrics-countdown" data-index="${index}" data-time="${line.time}" aria-hidden="true"></div>`;
                        return;
                    }
                    const first = hasCountdown && index === firstLyricIndex;
                    const raw = String(line.displayText??line.text);
                    const chars = Array.from(raw);
                    const base = first ? chars.map((ch, n) => n < 3 ? `<span class="caption-char">${escapeText(ch)}<span class="caption-dot" data-dot="${n}" data-done="0" aria-hidden="true"></span></span>` : escapeText(ch)).join('') : escapeText(raw);
                    html += `<div class="lyrics-line${first ? ' first-lyric-with-countdown' : ''}" data-index="${index}" data-time="${line.time}"><span class="caption-base">${base}</span><span class="caption-sung" aria-hidden="true">${escapeText(raw)}</span></div>`;
                });

                lyricsContainer.innerHTML = html;
                // Restore visibility even when a rebuild occurs at the same playback index.
                const current = AppState.lyrics.currentIndex;
                lyricsContainer.querySelectorAll('.lyrics-line').forEach((line, index) => {
                    line.classList.add(index === current ? 'active' : index < current ? 'past' : 'future');
                });
                captionPaintLayer = null;
                scheduleCaptionFit();
            }

            // 更新完整歌詞顯示
            // 智能處理歌詞換行（手機版優化）
            function updateFullLyricsDisplay() {
                const fullLyricsContainer = byId('fullLyricsContainer');
                if (AppState.lyrics.current.length) {
                    // 生成完整歌詞 HTML（排除倒數點）
                    let html = '';
                    AppState.lyrics.current.forEach((line, index) => {
                        if (!line.isCountdown) {
                            const classList = [];

                            // 根據當前播放位置設置樣式
                            if (AppState.lyrics.currentIndex >= 0) {
                                // 如果正在播放，高亮當前行
                                if (index === AppState.lyrics.currentIndex) {
                                    classList.push('current');
                                } else if (index < AppState.lyrics.currentIndex) {
                                    classList.push('past');
                                } else {
                                    classList.push('future');
                                }
                            } else {
                                // 如果沒有播放，所有歌詞都顯示為 future（未來）樣式
                                classList.push('future');
                            }

                            // 使用智能換行處理歌詞
                            const formattedText = escapeText(line.displayText??line.text);
                            html += `<div class="full-lyric-line ${classList.join(' ')}" data-index="${index}" data-lyric="${formattedText}">${formattedText}</div>`;
                        }
                    });

                    fullLyricsContainer.innerHTML = html || '<div class="no-lyrics">目前沒有歌詞</div>';
                    fitFullLyrics();
                    watchLyricRows();
                    console.log('✅ Full lyrics displayed, HTML length:', html.length);
                }
            }

            function clearLyrics() {
                labClear();
                lyricLayers?.disconnect();
                byId('fullLyricsContainer').classList.remove('plain');
                AppState.lyrics.requestId++;
                stopLyricsSync();
                AppState.lyrics.current = [];
                AppState.lyrics.currentIndex = -1;
                const lyricsContainer = AppState.domCache.get('lyricsContainer');
                if (lyricsContainer) {
                    lyricsContainer.innerHTML = '';
                }

                AppState.lyrics.songUrl = '';
                const panel = byId('fullLyricsContainer');
                panel.scrollTop = 0;
                panel.innerHTML = '<div class="full-lyrics-not-found">點歌後會在這裡顯示歌詞</div>';
            }
