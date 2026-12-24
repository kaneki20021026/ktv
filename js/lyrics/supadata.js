function sdRead(id){
 try{return localStorage.getItem(sdPrefKey(id))==='on'?'on':'off'}catch{return 'off'}
}
function sdSet(value){
 Lab.sdChoice=value;
 try{localStorage.setItem(sdPrefKey(Lab.id),value);Lab.sdVolatile=false}
 catch{Lab.sdVolatile=true}
}
function sdFlags(){
 const slave=!!followerSession(),button=L('UseSD'),status=L('SDState');
 const enabled=slave?!!Lab.remote?.lab_sd:Lab.sdChoice==='on';
 button.checked=enabled;button.disabled=slave||!Lab.id;
 const label=slave?'跟隨主設備，請在主設備切換。':
  (Lab.sdStatus||'')+(Lab.sdVolatile?' 設定僅本次有效。':'');
 if(status.textContent!==label)status.textContent=label
}
function sdClear(){
 Lab.sdChoice='off';Lab.sdOriginal=null;Lab.sdStatus='';Lab.sdVolatile=false;Lab.sdBusy=false
}
function sdRememberOriginal(){
 if(!Lab.sheet||Lab.source?.type==='supadata')return;
 const {sheet,source,shift,ccNote,ccAuto,ab,pin}=Lab;
 Lab.sdOriginal={sheet:Lab.timingBase||sheet,source,shift,pin}
}
async function sdReference(id,song,duration){
 let sheet=Lab.sdOriginal?.sheet;
 if(!sheet){
  try{
   const {items,q}=await labPost('match',{...song,duration});
   if(id!==Lab.id||Lab.sdChoice!=='on')return [];
   const selected=mvSuggestions(items,q,song.title,id).find(r=>r.synced||r.words||r.type==='ttml');
   if(!selected)return [];
   sheet=labDecode(await labPost('detail',{type:selected.type,id:selected.id}))
  }catch{return []}
 }
 return sheet.lines.filter(isVocalRow).map(line=>({time:vocalStart({lines:[line]}).time,text:line.text,end:line.end}))
}
async function sdEnable(replay=false){
 const id=Lab.id,song=labSong();
 if(!id||!song||followerSession())return;
 const job=++Lab.search;
 Lab.selection++;Lab.ccEpoch++;Lab.pin=true;Lab.sdBusy=true;
 const valid=()=>id===Lab.id&&job===Lab.search&&!followerSession()&&Lab.sdChoice==='on';
 Lab.sdStatus='正在讀取這首歌的字幕…';labFlags();
 try{
  const info={title:Lab.title||song.songName,channel:song.channelTitle||''};
  const duration=labDuration()||Lab.duration||0;
  const reference=await Promise.race([sdReference(id,info,duration),new Promise(resolve=>setTimeout(()=>resolve([]),4500))]);
  if(!valid())return;
  const data=await labPost('subtitleLyrics',{id,persist:true,duration,song:info,reference});
  if(!valid())return;
  if(!data.ok||(!data.lines?.length&&!data.plain))throw Error(data.reason||'沒有可用字幕');
  const sheet=await traditionalSheet(labNormalize(data.lines,data.plain||''));
  if(!valid())return;
  if(sheet.lines.length)sheet.kind=data.textAligned?'字幕文字對齊':'字幕逐句';
  const status=data.storage||(data.problem||'雲端儲存失敗')+'，目前使用本機字幕。下次播放會重試。';
  Lab.sdStatus=[status,data.timing].filter(Boolean).join(' · ');Lab.sdBusy=false;
  const source={type:'supadata',preferred:true,id,titles:[data.title||song.songName],artists:[data.artist||''],lang:data.lang||'字幕',syncNote:Lab.sdStatus+(sheet.lines.length?' · 句內變色為估算':'')};
  labApply(sheet,source);
 }catch(e){
  if(!valid())return;
  Lab.sdBusy=false;const reason=/^(Supadata 找不到字幕|沒有可用字幕|no_captions)$/.test(e.message)?'找不到 Supadata':e.message.slice(0,65);
  Lab.sdStatus='未能使用字幕，'+reason+'。';
  if(!replay)sdSet('off');else Lab.sdStatus+='下次播放會再試。';
  sdRestore(true)
 }
}
function sdRestore(failed=false){
 const original=Lab.sdOriginal;
 Lab.sdOriginal=null;Lab.sdBusy=false;Lab.search++;Lab.selection++;Lab.ccEpoch++;
 if(failed){
  // A transient error should not erase a previously saved preference.
  Lab.sdChoice='off';
 }else{
  sdSet('off');Lab.sdStatus='已恢復原有歌詞。已儲存的字幕會保留。'
 }
 if(original){
  Lab.pin=original.pin;
  labApply(original.sheet,original.source,'',original);
  sdFlags()
 }else{
  if(Lab.sheet)labDropSheet();
  Lab.pin=false;Lab.shift=0;labFlags();labSearch()
 }
}
function sdStartSong(){
 readAlignment();Lab.sdChoice=sdRead(Lab.id);sdFlags();
 if(Lab.sdChoice==='on'&&!followerSession())return sdEnable(true);
 return labSearch()
}
function sdBind(){
 L('UseSD').onchange=e=>{
  if(!Lab.id||followerSession()){sdFlags();return}
  if(e.target.checked){
   sdRememberOriginal();sdSet('on');sdEnable()
  }else sdRestore()
 }
}
