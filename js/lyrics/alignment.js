
            
// Shared by the lyric clock and the caption matcher. Keep the source text intact.
function vocalText(text){
 const s=String(text||'').normalize('NFKC').trim()
  .replace(/^(?:[♪♫♬\s]+|[\[【(](?:music|instrumental|前奏|音樂|音乐|伴奏|主歌|副歌|合唱|男|女|verse|chorus)\s*\d*[\]】)]\s*)+/i,'')
  .replace(/^(?:男|女|合|合唱|男聲|女聲|男声|女声|唱|主唱|歌唱|singer)\s*:\s*/i,'').trim();
 const check=s.replace(/^[\[【(]\s*/,'').replace(/\s*[\]】)]$/,'').trim();
 if(!/[\p{L}\p{N}]/u.test(check))return '';
 if(/^(?:作詞|作词|填詞|填词|作曲|編曲|编曲|演唱|歌手|詞|词|曲|詞曲|词曲|監製|监制|製作人|制作人|原唱|演唱者|歌名|歌詞|歌词|字幕|翻譯|翻译|對白|对白|獨白|独白|旁白|口白|念白|dialogue|spoken|narrator|LRC|lyrics?|music|arranged|written|produced|sung)(?:\s+by)?\s*:|^(?:作詞|作词|填詞|填词|作曲|編曲|编曲|監製|监制|旁白|對白|对白)\s+/i.test(check))return '';
 if(/^(?:intro|verse|chorus|pre-chorus|instrumental|music|applause|laughter|silence|前奏|間奏|间奏|音樂|音乐|純音樂|纯音乐|主歌|副歌|唱歌|伴奏|掌聲|掌声|笑聲|笑声|歡呼聲|欢呼声|旁白|對白|对白|無聲|无声)\s*\d*$/i.test(check))return '';
 return s
}
function vocalLine(text){return !!vocalText(text)}

function mvProfile(id,duration){
 const a=mvProfiles[id];
 return a&&(!duration||Math.abs(duration-a.duration)<1.5)?a:null
}
// A single position in the source sheet. Never move or regenerate lyric cues.
function isVocalRow(line){
 if(line.isCountdown||!vocalLine(line.text))return false;
 const clean=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const label=clean(line.text);
 for(const artist of Lab.source?.artists||[]){
  for(const title of Lab.source?.titles||[]){
   const a=clean(artist),t=clean(title);
   if(a&&t&&(a+t===label||t+a===label))return false
  }
 }
 return true
}
function vocalStart(sheet){
 const row=sheet?.lines?.find(isVocalRow);
 if(!row)return null;
 const body=vocalText(row.text);
 const first=Math.max(0,row.text.indexOf(body))+body.search(/[\p{L}\p{N}]/u);
 const part=row.parts?.find(p=>p.a<=first&&p.b>first&&Number.isFinite(p.t));
 return {row,time:part?.t??row.time,word:!!part}
}
function onsetTime(t){
 const ms=Math.round(t*1000);
 return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
function onsetInput(s){
 const v=s.trim().replace(/：/g,':').replace(',','.');
 return /^(?:\d{1,3}:[0-5]\d|\d{1,5})(?:\.\d{1,3})?$/.test(v)?labStamp(v):NaN
}
function onsetShift(first,target){
 return (Math.round(target*1000)-Math.round(first.time*1000))/1000
}
function vocalTarget(){return Lab.onset?Lab.onset.time+Lab.shift:0}
function mvSuggestions(items,q,title,id){
 const reliable=items.filter(x=>x.exact);
 const profile=mvProfile(id,q.duration);
 const reviewed=reliable.filter(x=>x.type==='lrc'&&profile?.ids.includes(x.id)).sort((a,b)=>profile.ids.indexOf(a.id)-profile.ids.indexOf(b.id));
 const close=reliable.filter(x=>x.delta==null||x.delta<=5);
 const mv=/(?:music\s*video|\bofficial\s+video\b|\bmv\b|官方影片|官方音樂錄影帶)/i.test(title)&&!q.variants.some(v=>!['粵語','國語'].includes(v));
 const longer=mv?reliable.filter(x=>x.synced&&x.duration&&q.duration>x.duration&&x.delta<=Math.min(75,x.duration*.32)):[];
 const oneEdition=longer.length&&Math.max(...longer.map(r=>r.duration))-Math.min(...longer.map(r=>r.duration))<=4;
 const eligible=[...new Set([...reviewed,...close,...(oneEdition?longer:[])])];
 const priority=eligible.filter(x=>x.type==='ttml'||x.words);
 return [...new Set([...priority,...eligible])]
}
function ccReset(){
 clearTimeout(Lab.trackTimer);Lab.ccEpoch=(Lab.ccEpoch||0)+1;
 Lab.ccTrack='';Lab.ccNote='';Lab.ccAuto=false;Lab.ccTrackId='';Lab.displayIndex=null;
}

function readAlignment(){
 Lab.timingMode='subtitle';
 try{if(localStorage.getItem(alignmentKey(Lab.id))==='standard')Lab.timingMode='standard'}catch{}
 paintAlignment()
}
function paintAlignment(){
 const slave=!!followerSession(),mode=slave?Lab.remote?.lab_alignment:Lab.timingMode;
 for(const [name,on] of [['Timed',mode!=='standard'],['Standard',mode==='standard']]){
  const button=L(name);
  button.setAttribute('aria-pressed',String(on));
  button.setAttribute('aria-disabled',String(!Lab.id||slave));
 }
}

function timingSheet(base,indices,rawTimes){
 const advance=t=>Math.max(0,Math.round(t*1000)-subtitleLeadMs)/1000;
 const times=rawTimes.map(t=>t&&({start:advance(t.start),end:t.end==null?null:advance(t.end)}));
 const lines=base.lines.slice();
 for(let k=0;k<indices.length;k++){
  const t=times[k];if(!t)continue;
  const i=indices[k],r=base.lines[i],first=vocalStart({lines:[r]}).time;
  const next=times[k+1]?.start??base.lines[indices[k+1]]?.time??Infinity;
  const delta=t.start-first;
  const end=Math.min(next,t.end??(r.end?r.end+delta:next));
  const row={...r,time:t.start,end:Number.isFinite(end)&&end>t.start?end:null};
  if(r.parts?.length){
   const length=r.parts.at(-1).e-first;
   const scale=length>0&&row.end&&(t.end||length>row.end-t.start)?(row.end-t.start)/length:1;
   const move=v=>t.start+(v-first)*scale;
   row.parts=r.parts.map(p=>({...p,t:move(p.t),e:move(p.e)}))
  }
  lines[i]=row
 }
 if(lines.some((r,i)=>i&&r.time<lines[i-1].time))return base;
 return {...base,lines}
}
function installClock(sheet,remoteRev=""){
 if(Lab.sheet===sheet)return;
 const ly=AppState.lyrics;
 const countdown=ly.current[0]?.isCountdown;
 Lab.sheet=sheet;Lab.onset=vocalStart(sheet);
 ly.current=sheet.lines.slice();
 if(countdown)ly.current.unshift({time:ly.current[0].time-3,text:'●●●',isCountdown:true});
 Lab.displayIndex=null;
 updateLyricsHighlight();startLyricsSync();
 if(remoteRev)Lab.version=remoteRev;else publishTiming()
}
function hasNativeWords(sheet){
 return /^逐[字詞]時間/.test(sheet.kind)&&sheet.lines.some(row=>
  isVocalRow(row)&&row.parts?.some(p=>p.t>row.parts[0].t))
}
async function applyAlignment(){
 if(followerSession()||!Lab.sheet||!Lab.timingBase)return;
 const base=Lab.timingBase,id=Lab.id,epoch=++Lab.ccEpoch;
 Lab.ab=null;Lab.ccAuto=false;Lab.ccNote='';
 installClock(base);paintLyricMethod();
 if(Lab.timingMode==='standard'||Lab.source?.type==='supadata'||!base.lines.length)return;
 if(hasNativeWords(base)){
  Lab.ccNote='採用原始字詞時間，未使用 Supadata。';paintLyricMethod();
  return
 }
 const indices=[],rows=[];
 base.lines.forEach((row,i)=>{
  if(isVocalRow(row)){
   indices.push(i);rows.push({time:vocalStart({lines:[row]}).time,text:row.text})
  }
 });
 if(!rows.length)return;
 const cached=timingCache.get(base);
 let result=cached;
 if(!result){
  Lab.ccNote='正在核對 Supadata 字幕，暫用原歌詞時間。';paintLyricMethod();
  try{
   result=await labPost('align',{id,rows,perLine:true,duration:labDuration()||Lab.duration||0});
   if(result.ok||result.total)timingCache.set(base,result)
  }catch{result={ok:false,reason:'字幕暫時不可用'}}
 }
 if(Lab.ccEpoch!==epoch||Lab.id!==id||Lab.timingBase!==base||followerSession()||Lab.timingMode==='standard')return;
 const aligned=result.ok&&result.times?.length===rows.length?timingSheet(base,indices,result.times):base;
 Lab.ccAuto=aligned!==base;
 Lab.ccNote=Lab.ccAuto?'已對齊 '+result.used+'／'+rows.length+' 句，提前 0.3 秒，保留原歌詞。':
  (result.count?'Supadata 文字配對 '+result.count+'／'+rows.length+' 句':result.total?'已找到 Supadata 字幕，未能配對 0／'+rows.length+' 句':result.reason==='no_captions'?'Supadata 找不到字幕':'Supadata 暫時無法讀取')+'，沿用原歌詞時間。';
 installClock(aligned);paintLyricMethod();
}
function bindAlignment(){
 for(const [name,mode] of [['Timed','subtitle'],['Standard','standard']]){
  L(name).onclick=()=>{
   if(!Lab.id||followerSession()||Lab.timingMode===mode)return;
   Lab.timingMode=mode;
   try{localStorage.setItem(alignmentKey(Lab.id),mode)}catch{L('SDState').textContent='此瀏覽器無法保存設定，今次仍然有效。'}
   paintAlignment();applyAlignment()
  }
 }
}
