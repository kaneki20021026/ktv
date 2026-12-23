            function applyCaptionSettings() {
                syncSettingRanges();
                const band = byId('bandMode').getAttribute('aria-pressed') === 'true';
                const preview = byId('showNext').checked;
                viewport.classList.toggle('band', band);
                viewport.classList.toggle('preview', preview);
                viewport.style.setProperty('--size', byId('lyricSize').value + 'cqh');
                viewport.style.setProperty('--gap', byId('lyricGap').value + 'cqh');
                scheduleCaptionFit();
                try { localStorage.setItem('siam.captions', JSON.stringify({
                    band, preview, size: byId('lyricSize').value, gap: byId('lyricGap').value, overlay: AppState.lyrics.overlay
                })); } catch (_) {}
            }
            function selectCaptionMode(band) {
                byId('bandMode').setAttribute('aria-pressed', String(band));
                byId('overlayMode').setAttribute('aria-pressed', String(!band));
                applyCaptionSettings();
            }
            function initCaptions() {
                let prefs;
                try { prefs = JSON.parse(localStorage.getItem('siam.captions')); } catch {}
                setLyricsOverlay(prefs?.overlay ?? lyricDefaults.overlay, false);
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
