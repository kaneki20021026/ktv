// G2-RB. Read the existing alignment note on both the master and followers.
// Applied timings report "used"; a rejected alignment reports text matches only.
function lyricMethodState(){
 const remote=followerSession()?Lab.remote:null;
 const {sheet,source}=Lab;
 const failure=!remote&&Lab.sdStatus?.startsWith('未能使用字幕')?
  (Lab.sdStatus.includes('找不到 Supadata')?'找不到 Supadata':'字幕讀取失敗'):'';
 if(!remote&&Lab.sdBusy)return {name:'正在讀取 Supadata 字幕…',tone:'busy'};
 if(!sheet||!source){
  const name=remote?'等待主設備同步歌詞…':!Lab.id?'等待點歌':Lab.lyricError||'正在搜尋歌詞…';
  return {name,result:failure,tone:failure?'warn':remote||Lab.id&&!Lab.lyricError?'busy':'idle'}
 }
 const direct=source.type==='supadata';
 const name=direct?'Supadata':source.type==='ttml'?'AMLL':source.type==='lrc'?'LRCLIB':'原歌詞';
 const standard=!direct&&(remote?remote.lab_alignment:Lab.timingMode)==='standard';
 const timed=!direct&&!standard&&(remote?remote.lab_auto:Lab.ccAuto);
 const sync=standard?'預設對稱':timed?'Supadata 時間戳':sheet.kind;
 const note=String(direct?source.syncNote||'直接使用影片字幕':standard?sheet.kind:
  (remote?remote.lab_note:Lab.ccNote)||'');
 const state={name,sync,note:direct?'直接使用 Supadata 字幕文字。'+(remote&&source.syncNote?' '+source.syncNote:''):note.replace('Supadata 找不到字幕','找不到 Supadata')};
 if(failure&&!timed)return {...state,result:failure,tone:'warn'};
 const match=note.match(/(?:已對齊|Supadata 文字配對|未能配對|字幕文字對齊)\s*(\d+)\s*[／/]\s*(\d+)\s*句/);
 if(match){
  const used=Number(match[1]),total=Number(match[2]);
  if(Number.isSafeInteger(total)&&total>0&&used<=total){
   const applied=direct||timed;
   const label=applied?'已配對':used?'文字配對':'未能配對';
   return {...state,result:label+' '+used+' / '+total+' 句',percent:100*used/total,
    tone:!applied?'warn':used/total<.85?'partial':'ok'}
  }
 }
 if(direct)return {...state,result:'使用影片字幕'};
 if(standard)return {...state,result:'沿用原歌詞時間'};
 if(note.includes('正在核對'))return {...state,result:'正在配對字幕…',tone:'busy'};
 if(/Supadata 找不到字幕|找不到 Supadata/.test(note))return {...state,result:'找不到 Supadata',tone:'warn'};
 if(note.includes('無法讀取'))return {...state,result:'字幕讀取失敗',tone:'warn'};
 // Older masters may report a failed match without a denominator.
 if(note.includes('未能配對'))return {...state,result:'未能配對',percent:0,tone:'warn'};
 if(!sheet.lines.length)return {...state,result:'無時間軸'};
 if(note.includes('原始字詞時間'))return {...state,result:'原生時間軸'};
 return {...state,result:timed?'已對齊':note||'未使用 Supadata。'}
}

function createLyricMeter(){
 const meter=L('Meter'),needle=L('MeterNeedle'),arc=L('MeterArc');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 for(let i=0;i<=20;i++){
  const tick=document.createElementNS(meter.namespaceURI,'path');
  tick.setAttribute('d',i%5?'M55 12V6':'M55 16V6');
  tick.setAttribute('transform','rotate('+(-65+i*6.5)+' 55 52)');
  tick.setAttribute('stroke-width',i%5?'1.1':'1.9');
  if(i>=17)tick.setAttribute('stroke','#b8503b');
  L('MeterTicks').appendChild(tick)
 }
 let frame=0,position=0,target=null,busy=false,visible=false;
 function draw(value){
  position=Math.max(-2,Math.min(102,value));
  needle.setAttribute('transform','rotate('+(-65+position*1.3)+' 55 52)');
  arc.setAttribute('stroke-dashoffset',Math.max(0,Math.min(100,100-position)))
 }
 function animate(sweep=false){
  cancelAnimationFrame(frame);
  if(!visible||document.hidden||motion.matches||(!busy&&target==null)){
   draw(target??0);return
  }
  const start=performance.now(),from=sweep?100:position;
  function step(now){
   const ms=now-start;
   if(busy)draw(50+42*Math.sin(ms*.0036-1.4)+2*Math.sin(ms*.008));
   else if(sweep&&ms<520)draw(50*(1-Math.cos(Math.PI*ms/520)));
   else{
    const t=(ms-(sweep?520:0))/1000;
    if(t>=1.55){draw(target);return}
    draw(target+(from-target)*Math.exp(-5.4*t)*(Math.cos(10.2*t)+.53*Math.sin(10.2*t)))
   }
   frame=requestAnimationFrame(step)
  }
  frame=requestAnimationFrame(step)
 }
 // Do not animate a closed dialog, a scrolled-out meter or a background tab.
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;animate(visible)
 }).observe(meter);
 document.addEventListener('visibilitychange',()=>animate());
 motion.addEventListener('change',()=>animate());
 return (percent,loading)=>{
  if(target===percent&&busy===loading)return;
  target=percent;busy=loading;
  needle.setAttribute('visibility',busy||target!=null?'visible':'hidden');
  arc.setAttribute('visibility',target!=null?'visible':'hidden');
  animate()
 }
}

let updateLyricMeter;
function paintLyricMethod(){
 const {name,sync='',result='',percent=null,note='',tone='ok'}=lyricMethodState();
 const root=L('Method');
 const text=(key,value)=>{
  const el=L('Method'+key);
  if(el.textContent!==value)el.textContent=value;
  return el
 };
 text('Name',name);
 text('Sync',sync).parentElement.hidden=!sync;
 text('Result',result).parentElement.hidden=!result;
 text('Percent',percent==null?'':Math.round(percent)+'%').hidden=percent==null;
 text('Note',note||[name,sync,result].filter(Boolean).join(' · '));
 if(root.dataset.tone!==tone){
  root.dataset.tone=tone;
  L('MethodMark').setAttribute('d',tone==='warn'?'M12 7v6m0 3h.01':
   tone==='busy'?'M12 7v5l3 2':'m7 12 3 3 7-7')
 }
 if(!updateLyricMeter)updateLyricMeter=createLyricMeter();
 updateLyricMeter(percent,tone==='busy')
}
