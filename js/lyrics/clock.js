function labLocalTime(){
 const p=AppState.player,now=performance.now();
 if(!p?.getCurrentTime)return 0;
 const seconds=Number(p.getCurrentTime())||0,rate=Number(p.getPlaybackRate?.())||1;
 if(p.getPlayerState?.()!==1){Lab.clock=null;return seconds}
 if(!Lab.clock||Lab.clock.t!==seconds||Lab.clock.rate!==rate)Lab.clock={t:seconds,now,rate};
 return seconds+Math.min(.24,(now-Lab.clock.now)/1000)*rate
}
function labMediaTime(){
 const r=Lab.remote;
 if(r&&followerSession()&&r.song_id===AppState.lyrics.songUrl){
 const delta=Math.max(0,(lyricsNow()-(r.lab_at||r.last_update))/1000);
 return (r.lab_preview??r.current_time)+((r.lab_preview!=null?r.lab_free:r.playback_state===1)?Math.min(1.3,delta)*(r.lab_rate||1):0)
 }
 return labLocalTime()
}
function labGeometry(layer,text){
 const node=layer.firstChild;if(!node||node.nodeType!==3||!layer.getClientRects().length)return null;
 const box=layer.getBoundingClientRect();if(!box.width)return null;
 const range=new Range(),points=[];
 const indexes=globalThis.Intl?.Segmenter?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(x=>[x.index,x.segment.length]):Array.from(text).map((ch,i,a)=>[a.slice(0,i).join('').length,ch.length]);
 for(const [i,size] of indexes){
 if(i+size>node.length)break;
 range.setStart(node,i);range.setEnd(node,i+size);const r=range.getBoundingClientRect();
 if(!r.height)continue;
 points.push({a:i,b:i+size,x:r.left-box.left,right:r.right-box.left,top:r.top-box.top,bottom:r.bottom-box.top})
 }
 if(!points.length)return null;
 const geo={points,w:box.width,h:box.height};Lab.geom.set(layer,geo);return geo
}
function labPaint(i,t){
 const row=AppState.lyrics.current[i];if(!row||row.isCountdown){shadeCaption(i,t);return}
 const layer=byId('lyricsContainer').querySelector('.lyrics-line[data-index="'+i+'"] .caption-sung');
 if(!layer||!AppState.lyrics.overlay||remoteOnly())return;
 const onset=row===Lab.onset?.row?Lab.onset.time:row.parts?.[0]?.t??row.time;
 if(t<onset){
  const blank='inset(0 100% 0 0)';
  if(layer._cut!==blank){layer.style.transition='none';layer.style.clipPath=blank;layer._cut=blank}
  return
 }
 const visibleText=row.displayText??row.text;
 const geo=Lab.geom.get(layer)||labGeometry(layer,visibleText);if(!geo)return;
 const {points,w,h}=geo;const next=AppState.lyrics.current[i+1]?.time;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const start=row===Lab.onset?.row?Lab.onset.time:row.time;
 let a=0,b=visibleText.length,f=clamp((t-start)/Math.max(.05,Math.min(8,(next??start+4)-start)));
 if(!Lab.linear){
 if(row.parts?.length){
 const parts=row.parts;let j=0;
 while(j+1<parts.length&&t>=parts[j+1].t)j++;
 const p=parts[j];a=p.displayA??p.a;b=p.displayB??p.b;f=clamp((t-p.t)/Math.max(.001,p.e-p.t));
 if(j===parts.length-1&&f>=1)b=visibleText.length;
 }else if(row.end)f=clamp((t-row.time)/Math.max(.05,row.end-row.time));
 }
 let left=points.findIndex(p=>p.b>a);if(left<0)left=0;
 let right=left;while(right+1<points.length&&points[right+1].a<b)right++;
 const pos=f*(right-left+1),k=left+Math.min(right-left,Math.floor(pos)),pt=points[k];
 const edge=matchMedia('(max-width:768px)').matches?3:4;
 const top=k===0||pt.top<pt.bottom-pt.top? -edge:pt.top;
 let x=pt.x+(pt.right-pt.x)*(f===1?1:pos%1);
 if((row===Lab.onset?.row&&t<=start)||(!f&&left===0))x=-edge;
 if(f===1&&right===points.length-1)x=w+edge;
 const y=Math.min(h+edge,pt.bottom+edge),X=w+edge,L=-edge;
 const cut='polygon('+L+'px '+L+'px,'+X+'px '+L+'px,'+X+'px '+top+'px,'+x.toFixed(2)+'px '+top+'px,'+x.toFixed(2)+'px '+y+'px,'+L+'px '+y+'px)';
 if(layer.style.transition!=='none')layer.style.transition='none';
 if(layer._cut!==cut){layer.style.clipPath=cut;layer._cut=cut}
}
function updateLyricsHighlight(){
 const lines=AppState.lyrics.current;
 const t=labMediaTime();Lab.time=t;
 if(!Number.isFinite(t))return;
 if(!lines.length)return;
 // One shared timeline for captions, full lyrics, timed fragments and the comparison view.
 const now=t-Lab.shift;
 let lo=0,hi=lines.length;
 while(lo<hi){let mid=(lo+hi)>>1;if(lines[mid].time<=now)lo=mid+1;else hi=mid}
 // A preview may advance the caption, never the singing clock or full lyrics.
 let active=lo-1;
 if(lines[active]===Lab.onset?.row&&Lab.onset&&now<Lab.onset.time)active--;
 else if(Lab.onset&&lines[active+1]===Lab.onset.row&&now>=Lab.onset.time)active++;
 const curr=lines[active],next=lines[active+1];
 const start=next===Lab.onset?.row&&next?Lab.onset.time:next?.time;
 const free=!curr||(!curr.isCountdown&&(next===Lab.onset?.row||(curr.end&&curr.end<=now)));
 const display=next&&!next.isCountdown&&free&&now>=start-.5?active+1:active;
 if(display!==Lab.displayIndex||display>=0&&!byId('lyricsContainer').querySelector('.active[data-index="'+display+'"]')){
  Lab.displayIndex=display;
  if(display>=0&&!lines[display].isCountdown)byId('lyricsContainer').querySelectorAll('.caption-dot').forEach(d=>d.dataset.done='1');
  updateCaptionHighlight(display,true)
 }
 if(active!==AppState.lyrics.currentIndex){
  AppState.lyrics.currentIndex=active;updateFullLyricHighlight(active)
 }
 if(curr?.isCountdown&&next)labPaint(active+1,now);
 labPaint(display,now)
}

function labFrame(){
 labRAF=0;
 if(document.hidden)return;
 updateLyricsHighlight();
 const r=Lab.remote;
 const moving=r&&followerSession()?(r.lab_preview!=null?r.lab_free:r.playback_state===1)&&lyricsNow()-r.last_update<1700:AppState.player?.getPlayerState?.()===1;
 if(Lab.free||(moving&&Lab.preview==null))labRAF=requestAnimationFrame(labFrame);
}
function startLyricsSync(){if(!labRAF)labRAF=requestAnimationFrame(labFrame)}
function stopLyricsSync(){cancelAnimationFrame(labRAF);labRAF=0;Lab.clock=null}

function labHeartbeat(){
 const preview=Lab.error&&Lab.preview!=null;
 return {lab_alignment:Lab.timingMode||'subtitle',lab_sd:!!Lab.source?.preferred,lab_track:Lab.ccTrack||'',lab_note:Lab.ccNote||'',lab_auto:!!Lab.ccAuto,lab_rev:Lab.version||'',lab_at:lyricsNow(),lab_rate:preview?1:AppState.player?.getPlaybackRate?.()||1,lab_shift:Lab.shift,lab_linear:Lab.linear,lab_preview:preview?Lab.preview:null,lab_free:!!Lab.free}
}
async function labReceive(data){
 if(Lab.remote?.session_id===data.session_id&&data.lab_at&&Lab.remote?.lab_at>data.lab_at)return;
 if(data.lab_rev===''&&Lab.remote?.lab_rev&&Lab.sheet){labDropSheet();byId('fullLyricsContainer').textContent='等待主設備選擇歌詞版本'}
 Lab.ccEpoch++;Lab.free=false;Lab.preview=null;Lab.remote=data;Lab.shift=Number(data.lab_shift)||0;Lab.linear=!!data.lab_linear;
 if(data.lab_rev&&data.lab_rev!==Lab.version&&Lab.loading!==data.lab_rev){
 const rev=Lab.loading=data.lab_rev;const epoch=++Lab.selection;
 try{
 const item=JSON.parse(data.lab_packet);
 if(Array.isArray(item.sheet?.lines)&&item.sheet.lines.every(l=>Number.isFinite(l?.time)&&typeof l.text==='string')&&Lab.remote?.lab_rev===rev&&followerSession()&&epoch===Lab.selection&&data.song_id===AppState.queue[AppState.currentSongIndex]?.url){
 const sameText=Lab.id===extractVideoId(data.song_id)&&Lab.source?.type===item.source?.type&&Lab.source?.id===item.source?.id&&
  Lab.sheet?.lines.length>0&&Lab.sheet.lines.length===item.sheet.lines.length&&Lab.sheet.lines.every((row,i)=>row.text===item.sheet.lines[i].text&&row.displayText===item.sheet.lines[i].displayText);
 Lab.id=extractVideoId(data.song_id);AppState.lyrics.songUrl=data.song_id;Lab.search++;
 if(sameText){Lab.source=item.source;Lab.timingBase=item.sheet;installClock(item.sheet,rev)}
 else labApply(item.sheet,item.source,rev);
 }
 }catch{}finally{if(Lab.loading===rev)Lab.loading=''}
 }
 labFlags();startLyricsSync()
}
function updateCaptionHighlight(currentIndex, showFirstDuringCountdown) {
                const lines = byId('lyricsContainer').querySelectorAll('.lyrics-line');
                lines.forEach((line, index) => {
                    const first = showFirstDuringCountdown && index === currentIndex + 1 &&
                        line.classList.contains('first-lyric-with-countdown');
                    let state = index < currentIndex ? 'past' : 'future';
                    if (index === currentIndex || first) state = 'active';
                    if (line.classList.contains(state)) return;
                    line.classList.remove('active', 'past', 'future');
                    line.classList.add(state);
                });
            }
