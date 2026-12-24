
            // Independent entertainment events; never write player_state or lyrics_sync.
            function setupKtvFx(){
              const $=id=>document.getElementById(id), panel=$('ktvFxPanel'), layer=$('ktvFxLayer'), volume=$('ktvFxVolume'), status=$('ktvFxStatus');
              const ref=database.ref('entertainment_events_v2'), offsetRef=database.ref('.info/serverTimeOffset');
              const client=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
              let offset=0,connected=false,readyAt=Infinity,ctx,gain,analyser,frame=0,vol=65,color='#ffc675',tab=0;
              const meterRef=database.ref('entertainment_meter_v2');
              let activeSession=null,wasOwner=false,lastMeterAt=0,lastMeter=-1,noticeBusy=false,volumeDragging=false;
              const voices=new Set(),seen=new Map(),colors=['#ffc675','#ffffff','#ef7777','#8cc7ef','#9bc77e','#d7a6ff'];
              const names=[['掌聲','歡呼','笑聲','冷場','失敗','鼓聲','叮叮','勝利'],["彩紙","愛心","飛吻","雞蛋","貓咪","掉咪","烏鴉","警察"]];
              const paths=["M4 13l4-4 4 4V4h3v8l3-3 3 3v5l-5 5H9z","M3 21l3-12 9 9zM12 3v4m8-3-4 4m2 4h4","M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8 14q4 5 8 0","M8 5l8 14M16 5 8 19M3 12h18","M5 5l14 14M19 5 5 19","M3 8q9-8 18 0v10q-9 8-18 0zM3 8q9 8 18 0","M5 17h14l-2-4V8a5 5 0 0 0-10 0v5zM10 21h4","M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"];
              const now=()=>Date.now()+offset;
              function say(s){status.hidden=false;status.textContent=s}
              function owner(){return connected && ownsLyricsSession()}
              function session(){return connected ? activeLyricsSession()?.session_id : null}
              function publishMeter(n,force=false){if(!owner())return;const t=now();if(!force&&(t-lastMeterAt<150||n===lastMeter&&t-lastMeterAt<1000))return;lastMeterAt=t;lastMeter=n;meterRef.set({session_id:localLyricsSession,device_id:AppState.lyricsSync.deviceId,level:n,volume:vol,created:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{});}
              function meter(n){$('ktvFxMeter').setAttribute('aria-valuenow',n);[...$('ktvFxMeter').children].forEach((e,i)=>e.classList.toggle('on',i<n))}
              function monitor(){if(!owner()){stop();return}const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);const rms=Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);const n=Math.max(0,Math.min(8,Math.ceil((20*Math.log10(Math.max(rms,.000001))+55)/6.875)));meter(n);publishMeter(n);if(voices.size)frame=requestAnimationFrame(monitor);else{frame=0;meter(0);publishMeter(0,true)}}
              function setVol(n){vol=Math.max(0,Math.min(100,Number(n)||0));volume.value=vol;volume.style.setProperty('--fx-fill',vol+'%');$('ktvFxValue').textContent=vol+'%';if(gain)gain.gain.value=vol/100*.4}
              function unlock(){if(!owner())return;try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();const comp=ctx.createDynamicsCompressor();analyser=ctx.createAnalyser();analyser.fftSize=512;gain.connect(comp);comp.connect(analyser);analyser.connect(ctx.destination);setVol(vol)}if(ctx.state!=='running')ctx.resume().catch(()=>{});}catch(e){say('此裝置未能啟用音效')}}
              // Original synthesized effects, no third-party recordings.
              function sound(i){if(!ctx||ctx.state!=='running'){say('請先點擊此裝置以啟用音效');return}const notes=[[160,200,170,210],[440,660,880],[330,440,330,440],[1800,2300,1800],[330,220,110],[130,90,150],[1047,1319],[523,659,784,1047]][i];notes.forEach((f,j)=>{if(voices.size>=48)return;const g=ctx.createGain(),t=ctx.currentTime+j*.12;let o;if(i===0){const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.18),ctx.sampleRate),a=b.getChannelData(0);for(let k=0;k<a.length;k++)a[k]=(Math.random()*2-1)*Math.exp(-k/a.length*6);o=ctx.createBufferSource();o.buffer=b}else{o=ctx.createOscillator();o.frequency.value=f;o.type=i===5?'triangle':'sine'}g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.35,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(gain);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+.27)});if(!frame)monitor()}
              function cap(){
                  while(layer.childElementCount>240)layer.querySelector('span').remove();
              }
              // Defer sprite allocation until the first visual event or the visual tab opens.
              let visuals;
              function getVisuals() {
                  return visuals ??= createKtvVisuals(layer, owner, stop);
              }
              function visual(index) {
                  getVisuals().play(index);
              }
              function chat(message,color,size) {
                  const item = document.createElement('span');
                  item.textContent = message;
                  Object.assign(item.style,{
                      left:'100%', top:(15+Math.random()*40)+'%', whiteSpace:'nowrap',
                      color, fontSize:size===undefined?'clamp(16px,4cqh,36px)':size+'px',
                      fontWeight:'900', animation:'ktvFxFly 5s linear both'
                  });
                  layer.append(item);
                  const layout = measureLettering(item);
                  if (layout) {
                      const art = roundLettering(layout,color,'#000',2.5,false,2);
                      if (art) {
                          item.style.color = 'transparent';
                          showLettering(item,art);
                      }
                  }
                  setTimeout(()=>{
                      clearLettering(item);
                      item.remove();
                  },5100);
                  cap();
              }
              function stop(){voices.forEach(o=>{try{o.stop()}catch(e){}});voices.clear();cancelAnimationFrame(frame);frame=0;meter(0);visuals?.clear();layer.replaceChildren()}
              function valid(e){return e&&(['sound','visual'].includes(e.type)&&Number.isInteger(e.index)&&e.index>=0&&e.index<8||e.type==='chat'&&typeof e.message==='string'&&e.message.trim().length>0&&e.message.length<=60&&typeof e.color==='string'&&/^#[0-9a-f]{6}$/i.test(e.color)&&(e.size===undefined||[20,32,44].includes(e.size))||e.type==='stop'||e.type==='volume'&&Number.isFinite(e.volume)&&e.volume>=0&&e.volume<=100)}
              function apply(e){if(!owner()||!valid(e)||e.session_id!==localLyricsSession)return;if(e.type==='sound')sound(e.index);else if(e.type==='visual')visual(e.index);else if(e.type==='chat')chat(e.message,e.color,e.size);else if(e.type==='volume'){setVol(e.volume);publishMeter(lastMeter<0?0:lastMeter,true)}else{stop();publishMeter(0,true)}}
              async function warn(){if(noticeBusy)return;noticeBusy=true;try{await showKtvNotice({heading:'娛樂同步',title:'未設定主要裝置',body:'請先連線並設定主要裝置，再使用娛樂功能。'});}finally{noticeBusy=false}}
              function emit(e,onSuccess){if(!valid(e))return false;const target=session();if(!target){warn();return false}const child=ref.push();child.set({...e,session_id:target,sender:client,created:firebase.database.ServerValue.TIMESTAMP}).then(()=>{setTimeout(()=>child.remove().catch(()=>{}),12000);if(onSuccess)onSuccess()}).catch(()=>say('娛樂指令傳送失敗'));return true}
              function reconcile(){const s=session(),own=owner();if(s!==activeSession||own!==wasOwner){stop();activeSession=s;wasOwner=own;lastMeter=-1;lastMeterAt=0;if(own)publishMeter(0,true)}}
              offsetRef.on('value',s=>{offset=Number(s.val())||0});
              database.ref('.info/connected').on('value',s=>{connected=s.val()===true;readyAt=connected?now():Infinity;reconcile()});
              reconcileEntertainment = reconcile;
              setInterval(()=>{reconcile();if(owner()&&!voices.size)publishMeter(0);else if(!owner()&&now()-lastMeterAt>2500)meter(0)},250);
              ref.limitToLast(100).on('child_added',s=>{const e=s.val(),t=now();reconcile();for(const [k,v] of seen)if(t-v>20000)seen.delete(k);if(!owner()||seen.has(s.key)||!valid(e)||e.session_id!==localLyricsSession||!Number.isFinite(e.created)||e.created<readyAt||t-e.created>8000||e.created>t+2000)return;seen.set(s.key,t);apply(e)},()=>say('娛樂同步未獲資料庫授權'));
              meterRef.on('value',s=>{const e=s.val(),t=now();if(owner())return;if(!session()||!e||e.session_id!==session()||e.device_id!==latestLyricsSession?.master_device_id||!Number.isFinite(e.created)||t-e.created>2500||e.created>t+2000||!Number.isInteger(e.level)||e.level<0||e.level>8){meter(0);return}lastMeterAt=t;meter(e.level);if(!volumeDragging&&Number.isFinite(e.volume)&&e.volume>=0&&e.volume<=100)setVol(e.volume)},()=>say('音效電平同步未獲授權'));
              const visualPadIcons = ["<path d=\"M3.5 28.5 9 11.5 20.5 23 3.5 28.5Z M6.2 20.2l5.7 5.7 M9 11.5c2.8-1.5 13.2 8.9 11.5 11.5 M15 9.5c-1-3.2 3.9-3.7 3-7.3 M22 16c2.3-3.8 5.9-.9 7-4.5 M10 6 8 3.5 M25 22l3 2\"/><path d=\"m25 2 1.4 3.4L30 7l-3.6 1.5L25 12l-1.5-3.5L20 7l3.5-1.6L25 2Z\" stroke-width=\"1.6\"/>","<path d=\"M16 28 4.9 17.1A7.4 7.4 0 0 1 15.4 6.7l.6.7.6-.7a7.4 7.4 0 0 1 10.5 10.4L16 28Z\"/>","<path d=\"M3 18c3-2 6-6 9-6 2 0 3 2 4 2s2-2 4-2c3 0 5 4 9 6-4 5-8 8-13 8S7 23 3 18Z M3 18c5 0 8 3 13 1 5 2 8-1 13-1\"/><path d=\"M23 7c-5-3 0-7 2.5-3C28-0.1 33 4 28 7l-2.5 2.5L23 7ZM8 8H3M10 4H7\"/>","<g transform=\"rotate(35 19 16)\"><path d=\"M19 3.5C14.2 3.5 10.7 12.1 10.7 18.6a8.3 8.3 0 0 0 16.6 0C27.3 12.1 23.8 3.5 19 3.5Z\"/></g><path d=\"M3 6h8M2 11h6M3 16h3\"/>","<path d=\"M5 13 4 3l9 6a14 14 0 0 1 6 0l9-6-1 10c3 4 2 9-2 12-5 4-13 4-18 0-4-3-5-8-2-12Z M10 15h.01M22 15h.01M14 19h4l-2 2-2-2ZM16 21v1c-1 2-3 2-4 1M16 22c1 2 3 2 4 1M2 18l6 1M2 23l6-1M30 18l-6 1M30 23l-6-1\"/>","<g transform=\"scale(1.333333)\" stroke-width=\"1.65\"><g transform=\"rotate(34 12 12)\"><rect x=\"8.5\" y=\"2\" width=\"7\" height=\"9\" rx=\"3.5\"/><path d=\"M10 11v8a2 2 0 0 0 4 0v-8M9 7h6\"/></g><path d=\"M3 8V3m-2 3 2 2 2-2M19 16v5m-2-2 2 2 2-2\"/></g>","<path d=\"M21 12C20 7 14 6 11 9C8 12 9 15 6 15C2 16 4 22 8 24C13 27 22 25 23 19V15M22 12C18 11 18 16 23 15L28 13.5L22 12Z\"/><circle cx=\"15.5\" cy=\"12.5\" r=\"1\" stroke=\"none\" fill=\"#171717\"/><path d=\"M5 3V7M9 2V6M13 2V4\"/>","<g transform=\"scale(1.333333)\" stroke-width=\"1.65\"><path d=\"M5 17h14v4H5zM7 17V10a5 5 0 0 1 10 0v7M12 8v5M12 15h.01 M12 1v2M3 5l2 2M21 5l-2 2M1 12h3M20 12h3\"/></g>"];
              function bindVisualPadPress(button) {
                  let timer, held = null;
                  const press = () => { clearTimeout(timer); button.classList.add('is-pressed'); };
                  const release = () => { held = null; clearTimeout(timer); timer = setTimeout(() => button.classList.remove('is-pressed'), 180); };
                  button.addEventListener('pointerdown', e => {
                      if (e.button !== 0 || held !== null) return;
                      held = e.pointerId; press();
                      try { button.setPointerCapture(e.pointerId); } catch (_) {}
                  });
                  button.addEventListener('pointerup', e => { if (held === e.pointerId) release(); });
                  button.addEventListener('pointercancel', e => { if (held === e.pointerId) release(); });
                  button.addEventListener('lostpointercapture', e => { if (held === e.pointerId) release(); });
                  button.addEventListener('blur', () => { if (held !== null) release(); });
                  button.addEventListener('click', () => { if (held === null) { press(); release(); } });
              }
              function render(n) {
                  tab = n;
                  panel.querySelectorAll('[data-fx-tab]').forEach(b => {
                      b.setAttribute('aria-selected', String(Number(b.dataset.fxTab) === n));
                  });
                  const pads = $('ktvFxPads');
                  pads.hidden = n === 2;
                  $('ktvFxChat').hidden = n !== 2;
                  pads.replaceChildren();
                  if (n === 2) return;
                  names[n].forEach((name, index) => {
                      const button = document.createElement('button');
                      button.type = 'button';
                      if (n === 1) {
                          button.classList.add('ktv-visual-pad');
                          button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + visualPadIcons[index] + '</svg>';
                          bindVisualPadPress(button);
                          // Normalize artwork bounds, not just the SVG viewport.
                          const svg = button.querySelector('svg');
                          const artwork = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                          while (svg.firstChild) artwork.append(svg.firstChild);
                          svg.append(artwork);
                          requestAnimationFrame(() => {
                              if (!svg.isConnected) return;
                              const b = artwork.getBBox();
                              const extent = Math.max(b.width, b.height);
                              if (!Number.isFinite(extent) || extent <= 0) return;
                              const scale = 26 / extent;
                              artwork.setAttribute('transform', 'translate(16 16) scale(' + scale + ') translate(' + (-b.x-b.width/2) + ' ' + (-b.y-b.height/2) + ')');
                          });
                      } else {
                          button.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + paths[index] + '"/></svg>';
                      }
                      button.append(name);
                      button.onclick = () => {
                          unlock();
                          emit({type: n === 0 ? 'sound' : 'visual', index});
                      };
                      pads.append(button);
                  });
              }
              panel.querySelectorAll('[data-fx-tab]').forEach(b=>b.onclick=()=>render(Number(b.dataset.fxTab)));
              const readPref=k=>{try{return localStorage.getItem(k)}catch(_){return null}},writePref=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
              const isHex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
              let custom=readPref('ktvFxCustomColor');if(!isHex(custom))custom='';
              let customSelected=!!custom&&readPref('ktvFxSelectedColor')==='custom';
              const storedColor=readPref('ktvFxSelectedColor');if(customSelected)color=custom;else if(colors.includes(storedColor))color=storedColor;
              let fontSize=Number(readPref('ktvFxFontSize'));if(![20,32,44].includes(fontSize))fontSize=32;
              const picker=$('ktvFxPicker'),field=$('ktvFxColorField'),hex=$('ktvFxHex'),hue=$('ktvFxHue');
              let ch=270,cs=.5,cv=.95,draft='#b38af2';
              function renderColors(){const box=$('ktvFxColors');box.replaceChildren();colors.forEach(c=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',c);b.setAttribute('aria-pressed',String(!customSelected&&c===color));b.onclick=()=>{color=c;customSelected=false;writePref('ktvFxSelectedColor',c);picker.hidden=true;renderColors()};box.append(b)});const b=document.createElement('button');b.type='button';b.id='ktvFxCustom';b.style.background=custom||'#fffbf1';b.setAttribute('aria-label','自訂顏色');b.setAttribute('aria-pressed',String(customSelected));if(!custom)b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';b.onclick=()=>{if(!picker.hidden){picker.hidden=true;return}fromHex(custom||'#b38af2');picker.hidden=false;renderPicker()};box.append(b)}
              function fromHex(x){const r=parseInt(x.slice(1,3),16)/255,g=parseInt(x.slice(3,5),16)/255,b=parseInt(x.slice(5,7),16)/255,m=Math.max(r,g,b),d=m-Math.min(r,g,b);cv=m;cs=m?d/m:0;ch=d?60*(m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4):0}
              function renderPicker(){const f=n=>{const k=(n+ch/60)%6;return Math.round(255*(cv-cv*cs*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};draft='#'+f(5)+f(3)+f(1);field.style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl('+ch+',100%,50%))';$('ktvFxColorCursor').style.left=cs*100+'%';$('ktvFxColorCursor').style.top=(1-cv)*100+'%';hue.value=ch;hex.value=draft.toUpperCase();$('ktvFxSwatch').style.background=draft;$('ktvFxColorApply').disabled=false}
              function pick(e){const r=field.getBoundingClientRect();cs=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));cv=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));renderPicker()}
              field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);pick(e)};field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))pick(e)};hue.oninput=()=>{ch=Number(hue.value);renderPicker()};hex.oninput=()=>{if(isHex(hex.value)){fromHex(hex.value);renderPicker()}else $('ktvFxColorApply').disabled=true};
              $('ktvFxColorReset').onclick=()=>{custom='';if(customSelected)color='#ffc675';customSelected=false;try{localStorage.removeItem('ktvFxCustomColor')}catch(_){}writePref('ktvFxSelectedColor',color);picker.hidden=true;renderColors()};$('ktvFxColorClose').onclick=()=>{picker.hidden=true};$('ktvFxColorApply').onclick=()=>{if(!isHex(hex.value))return;custom=draft;color=custom;customSelected=true;writePref('ktvFxCustomColor',custom);writePref('ktvFxSelectedColor','custom');picker.hidden=true;renderColors()};
              function renderSizes(){$('ktvFxSizes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.size)===fontSize)))}
              $('ktvFxSizes').querySelectorAll('button').forEach(b=>b.onclick=()=>{fontSize=Number(b.dataset.size);writePref('ktvFxFontSize',fontSize);renderSizes()});renderColors();renderSizes();
              const msg=$('ktvFxMessage');msg.oninput=()=>$('ktvFxCount').textContent=msg.value.length+'/60';
              const lastButton=$('ktvFxLast');let lastManual=(readPref('ktvFxLastManual')||'').slice(0,60),manualSeq=0,savedSeq=0;
              function renderLast(){lastButton.textContent=lastManual||'尚未傳送';lastButton.title=lastManual;lastButton.disabled=!lastManual}renderLast();
              function send(s,clear){s=s.trim().slice(0,60);if(!s)return;const seq=clear?++manualSeq:0;if(!emit({type:'chat',message:s,color,size:fontSize},clear?()=>{if(seq>savedSeq){savedSeq=seq;lastManual=s;writePref('ktvFxLastManual',s);renderLast()}}:null))return;if(clear){msg.value='';msg.oninput()}}
              $('ktvFxSend').onclick=()=>send(msg.value,true);msg.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send(msg.value,true)};$('ktvFxPresets').querySelectorAll('button:not(#ktvFxLast)').forEach(b=>b.onclick=()=>send(b.textContent,false));lastButton.onclick=()=>send(lastManual,false);
              volume.oninput=()=>{volumeDragging=true;setVol(volume.value)};volume.onchange=()=>{volumeDragging=false;emit({type:'volume',volume:vol})};volume.addEventListener('blur',()=>{volumeDragging=false});$('ktvFxStop').onclick=()=>emit({type:'stop'});
              document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
              const main=$('mobileVolumeControl');new MutationObserver(()=>{panel.hidden=main.style.display==='none'}).observe(main,{attributes:true,attributeFilter:['style']});panel.hidden=main.style.display==='none';
              render(0);setVol(65);
            }
