            // Use the browser's line breaks and punctuation spacing for both paint layers.
            const mobileLettering = matchMedia('(max-width:768px)');
            function measureLettering(element) {
                const bounds = element.getBoundingClientRect();
                if (!bounds.width || !bounds.height) return null;
                const css = getComputedStyle(element);
                const font = css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
                const size = parseFloat(css.fontSize);
                const runs = [];
                const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
                const range = document.createRange();
                function addRun(value, rect) {
                    if (!rect.width || !value.trim()) return;
                    const x = rect.left - bounds.left;
                    const y = rect.top - bounds.top + rect.height/2 + size*.35;
                    runs.push({value, x, y});
                }
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    range.selectNodeContents(node);
                    const rects = range.getClientRects();
                    if (!rects.length) continue;
                    if (rects.length === 1) {
                        addRun(node.data, rects[0]);
                        continue;
                    }
                    // Only a wrapped caption needs to locate individual line boundaries.
                    let start = 0, top = rects[0].top;
                    for (let i = 0; i < node.length; i++) {
                        range.setStart(node, i);
                        range.setEnd(node, i+1);
                        const rect = range.getBoundingClientRect();
                        if (!rect.width || Math.abs(rect.top-top) < size*.6) continue;
                        range.setStart(node, start);
                        range.setEnd(node, i);
                        addRun(node.data.slice(start,i).trim(), range.getBoundingClientRect());
                        start = i;
                        top = rect.top;
                    }
                    range.setStart(node, start);
                    range.setEnd(node, node.length);
                    addRun(node.data.slice(start).trim(), range.getBoundingClientRect());
                }
                return {runs, font, width:bounds.width, height:bounds.height};
            }

            // Draw the outside edge first. Filling last preserves the original glyph weight.
            function roundLettering(layout, color, edge, thickness, fullLyric = false, halo = 0) {
                const {runs,font,width,height} = layout;
                const pad = Math.ceil(thickness+halo)+3;
                const w = Math.ceil(width+2*pad), h = Math.ceil(height+2*pad);
                const layers = [];
                if (halo) layers.push({stroke:'#fff',radius:thickness+halo});
                layers.push({stroke:edge, radius:thickness}, {fill:color});
                let art;
                if (mobileLettering.matches &&
                    (!halo || byId('ktvFxLayer').querySelectorAll('canvas.round-art').length < 16)) {
                    art = document.createElement('canvas');
                    // Bound large bitmaps and release off-screen lyric canvases promptly.
                    const density = Math.min(3.5, 4096/w, 4096/h, Math.sqrt(1000000/(w*h)));
                    art.width = Math.ceil(w*density);
                    art.height = Math.ceil(h*density);
                    const ctx = art.getContext('2d');
                    if (!ctx) return null;
                    ctx.scale(art.width/w, art.height/h);
                    ctx.font = font;
                    ctx.lineJoin = ctx.lineCap = 'round';
                    if (fullLyric) {
                        // A glyph contour can have an open join in strokeText. Back the
                        // stroke with the filled silhouette at the same radius before
                        // painting the normal outline and foreground on this canvas.
                        ctx.fillStyle = edge;
                        const steps = 16;
                        for (let i = 0; i < steps; i++) {
                            const angle = (i + 0.5) * 2 * Math.PI / steps;
                            const dx = thickness * Math.cos(angle);
                            const dy = thickness * Math.sin(angle);
                            for (const {value,x,y} of runs) {
                                ctx.fillText(value, x+pad+dx, y+pad+dy);
                            }
                        }
                    }
                    for (const {stroke,radius,fill} of layers) {
                        if (stroke) {
                            ctx.strokeStyle = stroke;
                            ctx.lineWidth = 2*radius;
                        } else ctx.fillStyle = fill;
                        for (const {value,x,y} of runs) {
                            if (stroke) ctx.strokeText(value, x+pad, y+pad);
                            else ctx.fillText(value, x+pad, y+pad);
                        }
                    }
                } else {
                    const ns = 'http://www.w3.org/2000/svg';
                    art = document.createElementNS(ns,'svg');
                    art.setAttribute('viewBox', '0 0 '+w+' '+h);
                    art.setAttribute('stroke-linejoin','round');
                    art.setAttribute('stroke-linecap','round');
                    art.style.textRendering = 'geometricPrecision';
                    for (const {stroke,radius,fill} of layers) {
                        const group = document.createElementNS(ns,'g');
                        group.setAttribute('fill',fill || 'none');
                        if (stroke) {
                            group.setAttribute('stroke',stroke);
                            group.setAttribute('stroke-width',2*radius);
                        }
                        for (const {value,x,y} of runs) {
                            const text = document.createElementNS(ns,'text');
                            text.style.font = font;
                            text.style.whiteSpace = 'pre';
                            text.setAttribute('x',x+pad);
                            text.setAttribute('y',y+pad);
                            text.textContent = value;
                            group.append(text);
                        }
                        art.append(group);
                    }
                }
                art.classList.add('round-art');
                art.setAttribute('aria-hidden','true');
                art.style.width = w+'px';
                art.style.height = h+'px';
                art.style.left = art.style.top = -pad+'px';
                return art;
            }

            function clearLettering(host) {
                const art = host.querySelector(':scope > .round-art');
                if (!art) return;
                if (art.tagName === 'CANVAS') art.width = 0;
                art.remove();
                host.removeAttribute('data-painted');
            }
            function showLettering(host, art) {
                if (!art) return;
                host.append(art);
                host.setAttribute('data-painted','');
            }
            function paintFullRow(row) {
                for (const segment of row.querySelectorAll('.full-lyric-segment')) {
                    const ink = segment.firstElementChild;
                    clearLettering(ink);
                    const layout = measureLettering(segment.lastElementChild);
                    if (!layout) continue;
                    const highlight = row.classList.contains('current');
                    showLettering(ink,roundLettering(layout,highlight?'#ffc675':'#fff','#000',2,true));
                }
            }
            function releaseFullRow(row) {
                for (const segment of row.querySelectorAll('.full-lyric-segment')) clearLettering(segment.firstElementChild);
            }

            const paintedCaptions = new Set();
            function resetCaptionArt() {
                for (const layer of paintedCaptions) clearLettering(layer);
                paintedCaptions.clear();
            }
            function paintCaption(line) {
                const base = line.querySelector('.caption-base');
                const sung = line.querySelector('.caption-sung');
                if (!base || !sung) return;
                const layout = measureLettering(base);
                if (!layout) return;
                showLettering(base,roundLettering(layout,'#fff','#000',2));
                showLettering(sung,roundLettering(layout,'#ffc675','#fff',2));
                paintedCaptions.add(base);
                paintedCaptions.add(sung);
            }

            function applyCaptionSettings() {
                syncSettingRanges();
                const band = byId('bandMode').getAttribute('aria-pressed') === 'true';
                const preview = byId('showNext').checked;
                viewport.classList.toggle('band', band);
                viewport.classList.toggle('preview', preview);
                viewport.style.setProperty('--size', byId('lyricSize').value + 'cqh');
                viewport.style.setProperty('--gap', byId('lyricGap').value + 'cqh');
                scheduleCaptionFit();
                try {
                    let prefs;
                    try { prefs = JSON.parse(localStorage.getItem('siam.captions')); } catch (_) {}
                    localStorage.setItem('siam.captions', JSON.stringify({
                        ...prefs, band, preview, size: byId('lyricSize').value, gap: byId('lyricGap').value,
                        [mobileLyricsDevice ? 'mobileOverlay' : 'overlay']: AppState.lyrics.overlay
                    }));
                } catch (_) {}
            }
            function selectCaptionMode(band) {
                byId('bandMode').setAttribute('aria-pressed', String(band));
                byId('overlayMode').setAttribute('aria-pressed', String(!band));
                applyCaptionSettings();
            }
            function initCaptions() {
                let prefs;
                try { prefs = JSON.parse(localStorage.getItem('siam.captions')); } catch {}
                setLyricsOverlay((mobileLyricsDevice ? prefs?.mobileOverlay : prefs?.overlay) ?? lyricDefaults.overlay, false);
                byId('showNext').checked = prefs?.preview ?? lyricDefaults.preview;
                byId('lyricSize').value = prefs?.size ?? lyricDefaults.size;
                byId('lyricGap').value = prefs?.gap ?? lyricDefaults.gap;
                selectCaptionMode(prefs?.band ?? lyricDefaults.band);
                byId('bandMode').onclick = () => selectCaptionMode(true);
                byId('overlayMode').onclick = () => selectCaptionMode(false);
                for (const id of ['showNext','lyricSize','lyricGap']) byId(id).oninput = applyCaptionSettings;
                document.querySelectorAll('.switch').forEach(button => {
                    const sync = () => button.setAttribute('aria-pressed', String(button.classList.contains('active')));
                    new MutationObserver(sync).observe(button, {attributes:true, attributeFilter:['class']});
                    sync();
                });
            }

            function scheduleCaptionFit() {
                if (fitFrame) return;
                fitFrame = requestAnimationFrame(() => {
                    fitFrame = 0;
                    Lab.geom=new WeakMap();
                    resetCaptionArt();
                    const box = byId('lyricsContainer');
                    if (!box.offsetWidth) return;
                    const maxWidth = box.clientWidth;
                    const visible = box.querySelectorAll('.active, .active + .future, .lyrics-countdown.active + .lyrics-line, .future:first-child');
                    for (const line of visible) {
                        if (!line.offsetWidth || line.classList.contains('lyrics-countdown')) continue;
                        line.style.removeProperty('--fit');
                        line.style.whiteSpace = 'nowrap';
                        const scale = Math.min(1, maxWidth / Math.max(1, line.scrollWidth));
                        const font = parseFloat(getComputedStyle(line).fontSize);
                        line.style.whiteSpace = '';
                        if (scale < 1) {
                            line.style.setProperty('--fit', Math.max(font * .72, font * scale * .98) + 'px');
                        }
                    }
                    for (const line of visible) {
                        if (line.offsetWidth) paintCaption(line);
                    }
                });
            }

            function shadeCaption(index, time) {
                const lines = AppState.lyrics.current;
                const container = byId('lyricsContainer');
                const countdown = lines[index]?.isCountdown;
                const remaining = countdown ? Math.max(0, (lines[index+1]?.time ?? time) - time) : 0;
                container.querySelectorAll('.caption-dot').forEach(dot => {
                    const done = !countdown || remaining <= Number(dot.dataset.dot);
                    const value = done ? '1' : '0';
                    if (dot.dataset.done !== value) dot.dataset.done = value;
                });
                if (!lines[index] || countdown) { captionPaintLayer = null; container.style.setProperty('--sung','0%'); return; }
                const start = lines[index].time;
                const length = Math.min(8, (lines[index+1]?.time ?? start+4) - start);
                const ratio = Math.max(0, Math.min(1, (time - start) / Math.max(.1,length)));
                const layer = container.querySelector('.lyrics-line[data-index="' + index + '"] .caption-sung');
                if (!layer) return;
                const elapsed = performance.now() - captionPaintTime;
                const smooth = layer === captionPaintLayer && ratio >= captionPaintRatio &&
                    ratio - captionPaintRatio < .30 && elapsed < 900;
                layer.style.transition = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'clip-path ' + Math.min(500, Math.max(80, elapsed)) + 'ms linear' : 'none';
                layer.style.setProperty('--sung', (ratio*100) + '%');
                captionPaintLayer = layer;
                captionPaintRatio = ratio;
                captionPaintTime = performance.now();
            }
