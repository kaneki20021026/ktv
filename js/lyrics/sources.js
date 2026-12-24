function labPost(path,o){
 if(!lyricsWorker){
  lyricsWorker=new Worker('./lyrics/worker.js?v=lyricsCF2');
  lyricsWorker.onmessage=({data:{seq,result,error}})=>{
   const job=lyricsRequests.get(seq);if(!job)return;
   lyricsRequests.delete(seq);clearTimeout(job.timer);
   if(error)job.reject(Error(error));else job.resolve(result)
  };
  lyricsWorker.onerror=()=>{
   for(const j of lyricsRequests.values()){clearTimeout(j.timer);j.reject(Error('歌詞服務未能啟動'))}
   lyricsRequests.clear();lyricsWorker.terminate();lyricsWorker=null
  }
 }
 const seq=++lyricsSequence;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{lyricsRequests.delete(seq);reject(Error('歌詞讀取逾時'))},35000);
  lyricsRequests.set(seq,{resolve,reject,timer});lyricsWorker.postMessage({seq,path,o})
 })
}
function publishTiming(){
 Lab.version=newSessionId();
 Lab.packet=JSON.stringify({sheet:Lab.sheet,source:Lab.source})
}
function updateFullLyricHighlight(index){
 for(const line of byId('fullLyricsContainer').querySelectorAll('.full-lyric-line')){
  const i=Number(line.dataset.index),state=i===index?'current':i<index?'past':'future';
  if(line.classList.contains(state))continue;
  line.classList.remove('current','past','future');line.classList.add(state);
  if(state==='current'||line.hasAttribute('data-nearby')||!lyricLayers)paintFullRow(line);
  else releaseFullRow(line);
  if(i===index&&AppState.lyrics.autoScroll)setTimeout(()=>{if(line.isConnected&&line.classList.contains('current'))followLine(line)},50)
 }
}

function paintLyricMethod(){
 const remote=followerSession()?Lab.remote:null;
 const sheet=Lab.sheet,source=Lab.source;
 let title='等待點歌',note='';
 if(!remote&&Lab.sdBusy)title='正在讀取 Supadata 字幕…';
 else if(sheet&&source){
  const direct=source.type==='supadata';
  const name=direct?'Supadata 字幕':source.type==='ttml'?'AMLL':source.type==='lrc'?'LRCLIB':'原歌詞';
  const standard=(remote?remote.lab_alignment:Lab.timingMode)==='standard';
  const timed=remote?remote.lab_auto:Lab.ccAuto;
  title='目前使用 '+name+' · '+(direct?sheet.kind:standard?'預設對稱':timed?'Supadata 時間戳':sheet.kind);
  note=direct?'直接使用 Supadata 字幕文字。':standard?sheet.kind+'，未使用 Supadata。':
   (remote?remote.lab_note:Lab.ccNote)||'未使用 Supadata。'
 }else if(Lab.id||remote)title=remote?'等待主設備同步歌詞…':Lab.lyricError||'正在搜尋歌詞…';
 for(const [id,value] of [['MethodName',title],['MethodNote',note]]){
  const el=L(id);if(el.textContent!==value)el.textContent=value
 }
}
function labFlags(){paintAlignment();sdFlags();paintLyricMethod()}
function labClear(){
 Lab.lyricError='';
 Lab.timingBase=null;Lab.timingMode="subtitle";sdClear();
 Lab.onset=null;Lab.error=false;Lab.free=false;Lab.edited=false;Lab.time=0;Lab.id='';Lab.items=[];Lab.sheet=Lab.meta=Lab.source=Lab.remote=Lab.clock=Lab.preview=null;
 ccReset();Lab.version=Lab.loading='';Lab.shift=0;Lab.linear=Lab.pin=false;Lab.search++;Lab.selection++;
 labFlags()
}
async function traditionalSheet(sheet){
 const texts=sheet.lines.length?sheet.lines.map(row=>row.text):sheet.plain.split('\n');
 try{
  const converted=await labPost('traditional',{texts});
  if(!sheet.lines.length)sheet.plain=converted.join('\n');
  sheet.lines.forEach((row,i)=>{
   const text=converted[i];
   if(text===row.text)return;
   row.displayText=text;
   if(!row.parts?.length||row.text.length===text.length)return;
   // Character variants may use different UTF-16 widths.
   const offsets=[0];
   for(const ch of text)offsets.push(offsets.at(-1)+ch.length);
   const original=Array.from(row.text);
   const map=new Map([[0,0]]);let pos=0;
   original.forEach((ch,k)=>{
    pos+=ch.length;
    map.set(pos,offsets[Math.round((k+1)*(offsets.length-1)/original.length)])
   });
   for(const part of row.parts){part.displayA=map.get(part.a);part.displayB=map.get(part.b)}
  })
 }catch{/* Original lyrics remain available if conversion fails. */}
 return sheet
}
function labApply(sheet,source,version='',original=null){
 Lab.ccEpoch++;Lab.ccAuto=false;Lab.ccNote='';Lab.displayIndex=null;if(!version)Lab.shift=original?.shift??0;
 if(!version&&source.type!=='supadata'&&Lab.sdStatus?.startsWith('找不到原有歌詞'))Lab.sdStatus='';
 Lab.timingBase=sheet;Lab.source=source;Lab.sheet=sheet;Lab.onset=vocalStart(sheet);Lab.version=version;Lab.geom=new WeakMap();
 if(version||!Lab.error||!sheet.lines.length){Lab.free=false;Lab.preview=null}
 const ly=AppState.lyrics;ly.current=sheet.lines.slice();ly.currentIndex=-1;
 if(ly.current[0]?.time>10){
 const end=Lab.onset?.row===ly.current[0]?Math.min(Lab.onset.time,ly.current[0].time):ly.current[0].time;
 ly.current.unshift({time:end-3,text:'●●●',isCountdown:true})
 }
 lyricLayers?.disconnect();
 const panel=byId('fullLyricsContainer');panel.scrollTop=0;panel.textContent='';displayLyrics();
 if(ly.current.length)updateFullLyricsDisplay();
 else{panel.classList.add('plain');panel.textContent=sheet.plain}
 labFlags();updateLyricsHighlight();startLyricsSync();
 if(!version){
 publishTiming();applyAlignment()
 }
}
async function labChoose(row,manual=false){
 if(followerSession()||Lab.sdChoice==='on')return false;
 const n=++Lab.selection;if(manual)Lab.pin=true;
 try{
 const data=await labPost('detail',{type:row.type,id:row.id});if(n!==Lab.selection||followerSession())return false;
 const sheet=await traditionalSheet(labDecode(data));
 if(n!==Lab.selection||followerSession())return false;
 if(!manual&&Lab.meta.duration&&sheet.lines.at(-1)?.time>Lab.meta.duration+3)throw Error('時間軸超出影片長度，請核對版本');
 if(!manual&&Lab.meta.duration&&row.type==='ttml'&&Lab.meta.duration-(sheet.lines.at(-1)?.end||sheet.lines.at(-1)?.time)>Math.max(48,.23*Lab.meta.duration))throw Error('尾段與影片長度差距過大');
 if(!manual&&row.type==='ttml'&&!sheet.words)throw Error('時間檔沒有逐字資料');
 const source={...row,syncNote:manual?'已手動選版':''};
 labApply(sheet,source);
 return true
 }catch{return false}
}
function labDropSheet(){
 Lab.ccEpoch++;Lab.ccNote='';Lab.ccAuto=false;Lab.shift=0;Lab.timingBase=null;Lab.selection++;Lab.version='';Lab.sheet=Lab.source=Lab.preview=Lab.onset=null;labFlags();Lab.free=false;
 AppState.lyrics.current=[];AppState.lyrics.currentIndex=-1;lyricLayers?.disconnect();displayLyrics();
}
function labError(text){
 if(!Lab.sheet){
 Lab.lyricError=text;paintLyricMethod();
 byId('fullLyricsContainer').textContent=text
 }
}
async function labSearch(edited=false){
 const song=labSong();if(!song||!Lab.id)return labError('請先加入一首歌。');
 if(followerSession()||Lab.sdChoice==='on')return;
 Lab.lyricError='';paintLyricMethod();
 const id=Lab.id,n=++Lab.search;Lab.selection++;Lab.pin=false;
 function noOriginal(reason){
  if(id!==Lab.id||n!==Lab.search||Lab.pin||followerSession()||Lab.sdChoice==='on')return;
  if(!Lab.sheet){
   Lab.sdStatus='找不到原有歌詞，可手動開啟 Supadata 字幕。';
   sdFlags()
  }
  return labError(reason)
 }
 const options={title:Lab.title||song.songName,channel:song.channelTitle||channelCache.get(id)||'',duration:Lab.duration||0};
 if(Lab.sheet&&(edited||Lab.edited||Lab.source?.type==='file'||Lab.source?.duration&&options.duration&&Math.abs(Lab.source.duration-options.duration)>5||options.duration&&Lab.sheet.lines.at(-1)?.time>options.duration+3))labDropSheet();
 Lab.edited=edited;Lab.opts=options;
 if(/^YouTube 影片 \(/.test(options.title)&&!edited)return noOriginal('未取得影片標題。');
 try{
 const {q,items,failed}=await labPost('match',options);
 if(n!==Lab.search||id!==Lab.id||Lab.pin)return;
 Lab.meta={...q,failed};
 if(!items.length)return noOriginal(failed?'來源暫時未能連線，可稍後再試。':'沒有可靠配對。');
 const exact=mvSuggestions(items,q,options.title,id);
 if(!mvProfile(id,q.duration)&&!q.duration&&!Lab.error&&exact.length>1&&Math.max(...exact.map(x=>x.duration||0))-Math.min(...exact.map(x=>x.duration||Infinity))>6)return labError('有不同長度的錄音，等待影片時長。');
 const candidates=[...new Set(exact)];
 if(!candidates.length&&Lab.sheet)labDropSheet();
 if(!candidates.length)return noOriginal('有 '+items.length+' 個候選，未能確認歌手及版本。');
 for(const c of candidates.slice(0,3)){
 if(n!==Lab.search||Lab.pin)return;
 if(await labChoose(c))return;
 }
 if(n===Lab.search&&!Lab.pin){if(Lab.sheet)labDropSheet();return noOriginal('未能自動套用時間檔。')}
 }catch(e){if(n===Lab.search)return noOriginal('搜尋失敗，請稍後再試。')}
}
function prepareLyrics(song){
 if(AppState.lyrics.songUrl===song.url)return;
 clearLyrics();AppState.lyrics.songUrl=song.url;Lab.id=extractVideoId(song.url);Lab.title=song.songName;
 Lab.duration=labDuration();byId('fullLyricsContainer').textContent='正在搜尋歌詞…';
 sdStartSong()
}
function labDuration(){
 const p=AppState.player;if(!Lab.id||p?.getVideoData?.()?.video_id!==Lab.id)return 0;
 return Number(p.getDuration?.())||0
}
function labCheckDuration(){
 const dur=labDuration();if(!Lab.id||Lab.pin||followerSession())return;
 const meta=AppState.player?.getVideoData?.();
 if(meta?.video_id===Lab.id&&meta.title&&/^YouTube 影片 \(/.test(Lab.title)&&!Lab.edited){Lab.title=meta.title;Lab.duration=dur;labSearch();return}
 if(dur&&Math.abs(dur-Lab.duration)>.75&&AppState.player?.getVideoData?.()?.isLive!==true){
 Lab.duration=dur;
 labSearch(Lab.edited)
 }
}
