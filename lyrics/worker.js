// Supadata API Key for local testing. Keep the public copy empty.
const SUPADATA_API_KEY = '';

// Lyrics search, transcript matching and parsing run outside the player thread.
importScripts('./yaml.js','./opencc.js');
let index=[];
const indexReady=fetch('./amll.json',{signal:AbortSignal.timeout(8500)}).then(r=>r.json()).then(rows=>{index=rows}).catch(()=>{});
const modules={};
function require(name){return modules[name]}
modules['./source.cjs']=(()=>{const module={};
const YAML=self.jsyaml,{Converter}=self.OpenCC;
const simp=Converter({from:'tw',to:'cn'}),trad=Converter({from:'cn',to:'tw'});

const api='https://lrclib.net/api/';
const cache=new Map();
let retry=0,last=0;
function remote(url,type='json',ttl=900000) {
 const hit=cache.get(url);if(hit?.exp>Date.now())return hit.p;
 const lr=url.startsWith(api);
 if(lr && retry>Date.now())return Promise.reject(Error('歌詞服務限流，請稍後再試'));
 let delay=0;
 if(lr){last=Math.max(Date.now(),last+750);delay=last-Date.now()}
 const p=new Promise(resolve=>setTimeout(resolve,delay)).then(async()=>{
 const res=await fetch(url,{signal:AbortSignal.timeout(10500)});
 if(res.status===429)retry=Date.now()+30000;
 if(!res.ok)throw Error('歌詞來源暫時無法讀取');
 return type==='text'?res.text():res.json()
 });
 cache.set(url,{p,exp:Date.now()+ttl});if(cache.size>190)cache.delete(cache.keys().next().value);
 p.catch(()=>cache.delete(url));return p;
}
const norm=s=>simp(String(s||'').normalize('NFKC').toLowerCase()).replace(/[^\p{L}\p{N}]/gu,'');
const groups=[
 ['周杰倫','Jay Chou','周杰伦'],['陳奕迅','Eason Chan','陈奕迅'],['G.E.M.','鄧紫棋','邓紫棋','G.E.M.鄧紫棋'],['林俊傑','JJ Lin','林俊杰'],['MC 張天賦','張天賦','MC Cheung Tinfu','MC Cheung'],['張敬軒','Hins Cheung','张敬轩'],['五月天','Mayday'],['田馥甄','Hebe Tien','Hebe'],['張學友','Jacky Cheung'],['林家謙','Terence Lam'],['容祖兒','Joey Yung'],['鄧麗君','Teresa Teng'],['孫燕姿','Stefanie Sun'],['王菲','Faye Wong'],['陳慧琳','Kelly Chen'],['林俊杰','JJ Lin'],['薛之謙','Joker Xue'],['謝安琪','Kay Tse'],['劉德華','Andy Lau'],['李榮浩','Ronghao Li'],['周興哲','Eric Chou'],['林憶蓮','Sandy Lam'],['蔡依林','Jolin Tsai'],['王力宏','Leehom Wang'],['林宥嘉','Yoga Lin'],['陳柏宇','Jason Chan'],['張韶涵','Angela Chang'],['盧廣仲','Crowd Lu'],['陳蕾','Panther Chan'],['劉若英','Rene Liu'],['李克勤','Hacken Lee']
];
const groupMap=new Map();for(const g of groups)for(const a of g)groupMap.set(norm(a),g);
function artistGroup(a){
 let k=norm(a),g=groupMap.get(k);
 if(!g)g=groups.find(x=>x.some(y=>norm(y).length>=2&&k.startsWith(norm(y))&&x.some(z=>norm(z)===k.slice(norm(y).length))));
 return [...new Set([a,...(g||[]),simp(a),trad(a)])].filter(Boolean)
}
const vRe=[['現場',/\blive\b|演唱會|演唱会|演唱會版|現場|现场|音樂會|巡迴|巡演|concert/i],['翻唱',/\bcover(?:ed)?\b|翻唱|原唱\s*[:：]/i],['混音',/\b(?:remix|dj|rework|mashup)\b|混音|串燒|串烧/i],['不插電',/acoustic|unplugged|不插電/i],['變速',/sped\s*up|slowed|nightcore|倍速|加速版|慢速版/i],['伴奏',/instrumental|伴奏|純音樂|纯音乐|無人聲|无人声|karaoke|\bktv\b/i],['國語',/國語|国语|普通話|普通话|mandarin/i],['粵語',/粵語|粤语|cantonese/i],['重製',/remaster|重製|重制|重生版|重錄|重录/i]];
function versions(s){return vRe.filter(x=>x[1].test(s)).map(x=>x[0])}
const isJunk=/\b(official|music video|lyrics?|visualizer|audio|hd|4k|mv|m\/v|video|full ver|ver\.?|live|remix|cover|karaoke|theme song)\b|官方|高音質|字幕|歌詞|歌词|現場|现场|高清|主題曲|主题曲|原唱|原曲|歌手/i;
function clean(t){
 return t.normalize('NFKC').replace(/[\(【\[「]([^\)】\]」]*)[\)】\]」]/g,(s,x)=>isJunk.test(x)||versions(x).length?'':s)
 .replace(/\s*(?:[|｜／]|(?:\s+[-–—]\s+)?(?:official\s+(?:music\s+)?(?:video|mv|audio)|lyrics?\s+video|official\s+lyrics|music video|官方(?:版|完整|高清|MV)|歌[詞词]版|高清版|動態歌詞|动态歌词)).*$/i,'').replace(/^[\s《【「『]+|[》】」』\s\-–—:]+$/g,'').trim()
}
function parse(o){
 const raw=String(o.title||'').normalize('NFKC').slice(0,230),ch=(o.channel||'').replace(/\s*(-\s*Topic|VEVO|official(?:\s*(?:channel|music))?|官方頻道|官方频道|官方專屬頻道)$/i,'').trim();
 let input=raw.replace(/^[【\[]([^\]】]*)[】\]]\s*/,(s,x)=>isJunk.test(x)?'':s);
 const tag=input.match(/[《「『【]([^》」』】]+)[》」』】]/),cover=input.match(/(?:cover(?:ed)?\s+by|翻唱[:：]?)\s*([^|,\[\]【】()]+)/i);
 let artist='',title=input;
 if(tag&&!isJunk.test(tag[1])){artist=clean(input.slice(0,tag.index));title=tag[1]}
 else{
 const sides=input.split(/\s+[-–—|]\s+|[-–—](?=[\u3400-\u9fff])|[：:]\s+/).filter(y=>y.trim()&&!/^(official|lyrics?\s*video|music video|MV\b)/i.test(y.trim()));
 if(sides.length>=2){[artist,title]=sides;if(ch&&artistGroup(ch).some(v=>norm(v)===norm(clean(title))))[artist,title]=[title,artist]}
 }
 if(!artist&&/^.{2,32}_.{1,60}$/.test(title))[artist,title]=title.split('_');
 if(!artist){
   const before=clean(title).replace(/\s*(?:無損音樂|无损音乐|歌詞LYRICS|歌词LYRICS|《歌詞》|《歌词》).*$/i,'').trim();
   for(const alias of groups.flat().sort((a,b)=>b.length-a.length)){
    const low=before.toLowerCase(),key=alias.toLowerCase();
    if(low.startsWith(key+' ')){artist=alias;title=before.slice(key.length).trim();break}
    if(low.endsWith(' '+key)){artist=alias;title=before.slice(0,-key.length).trim();break}
   }
 }
 const right=clean(title);
 if(artist&&artistGroup(right).some(v=>groupMap.has(norm(v)))&&!groupMap.has(norm(artist)))[artist,title]=[right,artist];
 if(!artist&&ch){if(norm(title).startsWith(norm(ch))&&title.toLowerCase().startsWith(ch.toLowerCase()))title=title.slice(ch.length);if(/topic|vevo|official|官方/i.test(o.channel||'')||groupMap.has(norm(ch)))artist=ch}
 artist=clean(cover?.[1]||artist||'');title=clean(title);
 title=title.replace(/^([\p{Script=Han}]{2,})\s*\([a-z][a-z ]+\)$/iu,'$1');
 const bilingual=title.match(/^([\p{Script=Han}]{2,})\s+[a-z][a-z\s'’]+$/iu);
 if(bilingual)title=bilingual[1];
 if(o.artist!=null)artist=o.artist.trim();if(o.track!=null)title=o.track.trim();
 return {title:title.slice(0,125),artist:artist.slice(0,85),channel:ch,variants:versions(raw),duration:Number(o.duration)||0}
}
function score(row,q){
 const sameTitle=row.titles.some(t=>norm(t)===norm(q.title)),similar=row.titles.some(t=>norm(clean(t))===norm(q.title));
 const artists=artistGroup(q.artist).map(norm),actual=row.artists.flatMap(x=>[x,...x.split(/\s*(?:,|\/|&|、| feat\.? | ft\.? )\s*/i)]).map(norm);
 const sameArtist=artists.some(a=>actual.includes(a)),channel=!!q.channel&&actual.includes(norm(q.channel));
 const hints=versions(row.titles.join(' ')+' '+row.album);
 const risk=q.variants.some(t=>!['國語','粵語'].includes(t)&&!hints.includes(t))||hints.some(t=>!['國語','粵語'].includes(t)&&!q.variants.includes(t))||q.variants.includes('國語')&&hints.includes('粵語')||q.variants.includes('粵語')&&hints.includes('國語');
 const delta=q.duration&&row.duration?Math.abs(q.duration-row.duration):null;
 const exact=sameTitle&&sameArtist&&!risk&&!row.instrumental;
 const grade=(sameTitle?44:similar?24:0)+(sameArtist?38:channel?14:0)+(delta==null?0:delta<=2?15:delta<=5?6:delta>15?-27:-10)+(risk?-38:0)+(row.instrumental?-55:0)+(row.type==='ttml'?6:row.words?3:row.synced?1:0);
 return {...row,score:grade,sameArtist,exact,risk,delta,why:[sameTitle?'同名':similar?'近似歌名':'歌名待核',sameArtist?'歌手相符':channel?'頻道相符':'歌手待核',risk?'版本待核':'',delta==null?'':('相差 '+delta.toFixed(1)+' 秒')].filter(Boolean).join(' · ')}
}
function variants(q){
 const pairs=[],seen=new Set();function add(a,t){const k=a+'|'+t;if(!t||seen.has(k))return;seen.add(k);pairs.push([a,t])}
 let a=q.artist,t=q.title;
 const aka=artistGroup(a);
 if(aka.length>2&&!groupMap.has(norm(a))&&aka.some(x=>groupMap.has(norm(x))))a=aka.find(x=>groupMap.has(norm(x)))||a;
 add(a,t);add(simp(a),simp(t));add(trad(a),trad(t));
 for(const alias of artistGroup(a))if(/[a-z]/i.test(alias)!==/[a-z]/i.test(a)){add(alias,t);break}
 if(a)add('',t);return pairs.slice(0,5)
}
function ttml(q){
 const k=norm(q.title);let rows=[];
 for(let i=index.length-1;i>=0;i--){
 const [titles,artists,albums,id,by]=index[i];if(!titles.some(x=>norm(x)===k||norm(clean(x))===k))continue;
 rows.push({type:'ttml',id,titles,artists,album:albums[0]||'',by,words:true,synced:true});
 }
 return rows.slice(0,15)
}
async function lookup(a,t){
 let u='?track_name='+encodeURIComponent(t)+(a?'&artist_name='+encodeURIComponent(a):'');
 let data;
 try{data=await remote(api+'v2/search'+u);if(!Array.isArray(data))throw Error()}catch(e){if(retry>Date.now())throw e;data=await remote(api+'search'+u)}
 return data.filter(d=>Number.isSafeInteger(d.id)&&!d.instrumental&&(d.hasWordSync||d.hasSyncedLyrics||d.hasPlainLyrics||d.syncedLyrics||d.plainLyrics)).map(d=>({type:'lrc',id:String(d.id),titles:[d.trackName||''],artists:[d.artistName||''],album:d.albumName||'',duration:d.duration,words:!!d.hasWordSync,synced:!!(d.hasSyncedLyrics||d.syncedLyrics)}))
}
async function search(o){
 const q=parse(o);if(!norm(q.title))throw Error('請輸入完整歌名');
 let rows=ttml(q),failed=0;const todo=variants(q);
 // Preserve bilingual titles during lookup. Only admit the alternate if both album and performer agree.
 const alias=String(o.title||'').match(/([\u3400-\u9fff]{2,})\s+([A-Za-z][a-zA-Z'’ ]+?)\s*(?:\(|（|【|$)/);
 if(alias&&norm(alias[1])===norm(q.title)&&!o.track&&q.artist){
 const artist=artistGroup(q.artist).find(a=>/^[a-z .]+$/i.test(a));
 if(artist)todo.push([artist,alias[2].trim()]);
 }
 const result=await Promise.allSettled(todo.map(([a,t])=>lookup(a,t)));
 for(const v of result)if(v.status==='fulfilled')rows.push(...v.value);else failed++;
 if(alias&&norm(alias[1])===norm(q.title)){
 for(const row of rows){
 if(norm(row.album)===norm(q.title)&&norm(row.titles[0])===norm(alias[2])&&score(row,q).sameArtist)row.titles=[q.title,...row.titles];
 }}
 const unique=new Map(rows.map(r=>[r.type+r.id,r]));
 const items=[...unique.values()].map(r=>score(r,q)).filter(r=>r.titles.some(x=>norm(x)===norm(q.title)||norm(clean(x))===norm(q.title))||r.score>30).sort((x,y)=>y.score-x.score);
 return {q,items:items.slice(0,55),failed,queries:todo.length}
}
async function detail(type,id){
 if(type==='ttml'){
 if(!index.some(row=>row[3]===id))throw Error('未知 TTML');
 return {xml:await remote('https://raw.githubusercontent.com/amll-dev/amll-ttml-db/refs/heads/main/raw-lyrics/'+id,'text')};
 }
 if(type!=='lrc'||!/^[0-9]{1,11}$/.test(id))throw Error('未知記錄');
 const d=await remote(api+'get/'+id);
 let parsed=null;
 if(d.lyricsfile&&d.lyricsfile.length<700000){
 try{parsed=YAML.load(d.lyricsfile,{schema:YAML.JSON_SCHEMA})}catch{}
 }
 const lines=Array.isArray(parsed?.lines)?parsed.lines.slice(0,1500).map(l=>({text:String(l?.text||''),start:l?.start_ms,end:l?.end_ms,words:Array.isArray(l?.words)?l.words.slice(0,600).map(w=>({text:String(w?.text||''),start:w?.start_ms,end:w?.end_ms})):[]})):[];
 return {lines,synced:d.syncedLyrics||'',plain:d.plainLyrics||''}
}
module.exports={remote,search,detail,parse,score,variants,simp};

return module.exports})();
modules['./vocal.cjs']=(()=>{const module={};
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
if(typeof module!=='undefined')module.exports={vocalText,vocalLine};

return module.exports})();
modules['./matcher.cjs']=(()=>{const module={};
const {simp}=require('./source.cjs'),{vocalText}=require('./vocal.cjs');
const aliases={'唔':'不','冇':'没有','佢':'他','她':'他','哋':'们','嘅':'的','喺':'在','咗':'了','搵':'找','嚟':'来','啲':'些','俾':'给','畀':'给','係':'是','睇':'看','谂':'想','仲':'还','乜':'什','嘢':'东西','咁':'这么','妳':'你','嗰':'那','呢度':'这里','点解':'为什么','边个':'谁','乜嘢':'什么','而家':'现在','知唔知':'知不知道'};
const dialect=new RegExp(Object.keys(aliases).sort((a,b)=>b.length-a.length).join('|'),'gu');
function norm(text){
 return simp(vocalText(text.replace(/\[(?:音樂|音乐|music|掌聲|掌声)\]/gi,'')).replace(/係/g,'是').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')).replace(dialect,m=>aliases[m])
}
function similarity(a,b){
 if(a===b)return 1;
 const n=a.length,m=b.length;
 if(Math.min(n,m)<4||Math.abs(n-m)>.34*Math.max(n,m)||Math.max(n,m)>120)return 0;
 const d=Array.from({length:m+1},(_,i)=>i);
 for(let i=1;i<=n;i++){
  let old=d[0];d[0]=i;
  for(let j=1;j<=m;j++){
   const next=d[j];d[j]=Math.min(next+1,d[j-1]+1,old+(a[i-1]===b[j-1]?0:1));old=next
  }
 }
 return 1-d[m]/Math.max(n,m)
}
function seconds(v){
 const a=v.replace(',','.').split(':').map(Number);
 return a.slice(1).every(x=>x<60)?a.reduce((n,x)=>n*60+x,0):NaN
}
function parse(raw){
 const input=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 let format=/^WEBVTT/i.test(input)?'VTT':'時間文字',pending=null;
 const cues=[],offset=Number(input.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000;
 function add(stamp,text,delta=0){
  text=text.replace(/<\/?(?:c|v|i|b|u|ruby|rt|font)(?:[ .][^>]*)?>/gi,'').replace(/&(?:nbsp|amp|gt|lt);/g,' ').trim();
  const mark=text.match(/^[♪♫\s]*<((?:\d{1,3}:)?\d{1,3}:\d{2}(?:[.,]\d{1,3})?)>/);
  const time=seconds(mark?.[1]||stamp)-delta;
  if(!(time>=0&&time<=86400))return;
  const line=norm(text.replace(/<[^>]{1,100}>/g,'').slice(0,300));
  if(line)cues.push({time,line,word:!!mark})
 }
 const lines=input.split('\n').map(s=>s.trim().slice(0,1500));
 const timing=/^((?:\d{1,3}:)?\d{1,3}:\d\d(?:[.,]\d{1,3})?)\s*(-->|,(?=\d+:))\s*((?:\d{1,3}:)?\d{1,3}:\d\d(?:[.,]\d{1,3})?)/;
 for(let i=0;i<lines.length&&cues.length<700;i++){
  const s=lines[i];if(!s)continue;
  const range=s.match(timing);
  if(range){
   if(format!=='VTT')format=range[2]===','?'SBV':range[1].includes(',')?'SRT':'VTT';
   let body='';
   while(lines[i+1]&&!timing.test(lines[i+1])&&!(/^\d+$/.test(lines[i+1])&&timing.test(lines[i+2])))body+=lines[++i].slice(0,600);
   if(seconds(range[3])>seconds(range[1]))add(range[1],body.slice(0,1500));
   pending=null;continue
  }
  const m=s.match(/^\[?((?:\d{1,3}:)?\d{1,3}:\d\d(?:[.,]\d{1,3})?)(?:\]\s*|\s+|$)(.*)$/);
  if(m){
   if(s.startsWith('[')&&m[1].match(/[.,]/))format='LRC';
   if(m[2]){add(m[1],m[2],offset);pending=null}else pending=m[1]
  }else if(pending){add(pending,s,offset);pending=null}
 }
 return {format,cues:cues.sort((a,b)=>a.time-b.time)}
}
function assess(raw,rows,kind='local',duration=0,meta={}){
 const {format,cues:all}=parse(raw);
 const result={ok:false,format,kind,level:'低',precision:'未確定'};
 const fail=reason=>({...result,reason});
 if(!all.length)return fail('找不到帶時間的字幕');
 const ref=rows.slice(0,5).map(r=>({time:r.time,line:norm(String(r.text).slice(0,200))}));
 if(!ref.length||ref.some(r=>!Number.isFinite(r.time)||!r.line))return fail('未能辨識起唱句');
 const first=ref[0],asr=kind==='asr',hits=[];
 // Do not join title cards to the beginning of a lyric. A title that is
 // itself the first sung line needs independent supporting lines.
 const labels=xs=>Array.isArray(xs)?xs.slice(0,10).map(x=>norm(String(x).slice(0,150))).filter(Boolean):[];
 const titles=labels(meta?.titles),artists=labels(meta?.artists);
 const headers=new Set([...titles,...artists]);
 for(const t of titles)for(const a of artists){headers.add(t+a);headers.add(a+t)}
 const cues=all.filter(c=>!headers.has(c.line)||ref.some(r=>r.line===c.line));
 const possibleTitle=headers.has(first.line);
 // A cue can contain two lyric lines, or a lyric can span up to three cues.
 function candidates(i,j){
  const options=[];let joined='';
  for(let k=i;k<cues.length&&k<i+3;k++){
   if(k>i&&cues[k].time-cues[k-1].time>4)break;
   joined+=cues[k].line;
   if(!j&&joined[0]!==first.line[0])break;
   for(let count=1;count<=2&&j+count<=ref.length;count++){
    if(count===2&&!joined.startsWith(ref[j].line))continue;
    const score=similarity(ref.slice(j,j+count).map(r=>r.line).join(''),joined);
    if(score>=.72)options.push({i:k+1,j:j+count,score})
   }
  }
  return options.sort((a,b)=>b.score-a.score)[0]
 }
 for(let i=0;i<cues.length&&cues[i].time<=first.time+50;i++){
  if(headers.has(cues[i].line)&&cues[i].line!==first.line)continue;
  const match=candidates(i,0);if(!match)continue;
  const shift=cues[i].time-first.time;
  const support=[],seen=new Set([first.line]);
  let cursor=match.i,conflict=false;
  for(let j=match.j;j<ref.length;){
   const expected=ref[j].time+shift;
   let best;
   for(let k=cursor;k<cues.length&&cues[k].time<=expected+4&&k<cursor+12;k++){
    const option=candidates(k,j);if(!option)continue;
    const error=Math.abs(cues[k].time-expected);
    if(!best||option.score-error*.1>best.score-best.error*.1)best={...option,error}
   }
   if(!best){j++;continue}
   if(!seen.has(ref[j].line)){
    if(best.error<=(asr?.45:.7))support.push(best);
    else if(best.score>=.9)conflict=true;
    seen.add(ref[j].line)
   }
   j=best.j;cursor=best.i
  }
  hits.push({i,shift,support,conflict,score:match.score})
 }
 // A unique partial ASR prefix is for audition only. Never use a title,
 // an ambiguous prefix, or a failed full match as a fallback anchor.
 if(!hits.length){
  const partial=cues.filter(c=>!headers.has(c.line)&&c.line.length>=3&&first.line.startsWith(c.line)&&Math.abs(c.time-first.time)<10);
  if(!possibleTitle&&asr&&partial.length===1){
   result.audition=partial[0].time;
   result.match='首句開頭 '+partial[0].line.length+' 字相符'
  }
  return fail('字幕與起唱句不符')
 }
 const supported=hits.filter(h=>!h.conflict&&Math.abs(h.shift)<=30&&h.support.length>0);
 supported.sort((a,b)=>b.support.length-a.support.length||b.score-a.score);
 const hit=supported[0]||hits[0],cue=cues[hit.i];
 if(supported.some(h=>h!==hit&&Math.abs(h.shift-hit.shift)>.25&&
    (h.support.length===hit.support.length||h.support.length>=2)))return fail('有多個可能的起唱位置');
 if(possibleTitle&&hit.support.length<2)return fail('首句與歌名或歌手相同，缺乏後文佐證');
 result.match='文字對齊 '+cue.time.toFixed(3)+' 秒，'+hit.support.length+' 句佐證';
 const ms=cues.slice(hit.i,hit.i+12).map(c=>Math.round(c.time*1000));
 const step=[1000,500,100,10,1].find(x=>ms.every(n=>n%x===0));
 result.precision=(cue.word?'首字標記':'字幕起點')+' · '+(step===1000?'整秒':step+' ms 刻度');
 result.support=hit.support.length;result.score=Math.round(hit.score*100);
 if(step>=500||ms.filter(n=>n%1000!==0).length<2)return fail('時間戳太粗略');
 if(first.line.length<3||hit.score<(asr?.9:.82))return fail('首句太短或文字不夠吻合');
 if(Math.abs(hit.shift)>30||duration&&cue.time>=duration)return fail('起唱時間超出可信範圍');
 if(hit.conflict)return fail('後續時間與首句偏移不一致');
 const need=asr||first.line.length<5||Math.abs(hit.shift)>10||hit.score<.95?2:1;
 if(hit.support.length<need||asr&&hit.support.some(s=>s.score<.85))return fail('缺乏足夠後續歌詞佐證');
 // All later rows are checks only. Only this timestamp determines the offset.
 return {...result,ok:true,level:'高',time:Math.round(cue.time*1000)/1000,reason:'首句吻合'}
}
module.exports={assess,parse,norm,similarity};

return module.exports})();
modules['./text-alignment.cjs']=(()=>{const module={};
// Match ordered words without using the subtitle clock. Timings are attached only after traceback.
const {norm,similarity}=require('./matcher.cjs');
const {vocalText}=require('./vocal.cjs');
function textCues(data){
 return data.content.slice(0,1200).flatMap(c=>{
  if(typeof c?.text!=='string')return [];
  const text=vocalText(c.text.slice(0,1200).replace(/<[^>]*>|\[(?:音樂|音乐|music|掌聲|掌声|applause)\]/gi,'').replace(/\s+/g,' '));
  const key=norm(text);
  return key?[{text,key,offset:c.offset,duration:c.duration}]:[]
 })
}
function matchText(data,rows){
 const cues=textCues(data);
 const ref=rows.slice(0,400).filter(r=>typeof r?.text==='string'&&Number.isFinite(r.time)&&r.time>=0&&r.time<86400)
  .map(r=>({...r,key:norm(r.text.slice(0,500))})).filter(r=>r.key);
 const n=ref.length,m=cues.length;
 if(!n||!m||m>500||n>300||n!==rows.length)return null;
 const stride=m+1,score=new Float64Array((n+1)*stride),moves=new Uint8Array(score.length);
 // The cost of comparing long unrelated lines is bounded by a shared-bigram check.
 function quality(a,b){
  if(a===b)return 1;
  if(a.length<5||b.length<5||Math.min(a.length,b.length)<.8*Math.max(a.length,b.length))return 0;
  if(!b.includes(a.slice(0,2))&&!b.includes(a.slice(-2))&&!b.includes(a.slice(2,4)))return 0;
  const v=similarity(a,b);return v>=.8?v:0
 }
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--){
  const p=i*stride+j;
  let best=score[p+stride],move=1;
  if(score[p+1]>best){best=score[p+1];move=2}
  function tryMatch(x,y,a,b){
   const q=quality(a,b);
   if(!q||x>1&&q<1)return;
   const value=score[p+x*stride+y]+Math.min(70,a.length)*q+.2-.4*(x+y-2);
   if(value>=best){best=value;move=x*4+y}
  }
  const a=ref[i].key,b=cues[j].key;
  tryMatch(1,1,a,b);
  if(j+1<m)tryMatch(1,2,a,b+cues[j+1].key);
  if(j+2<m)tryMatch(1,3,a,b+cues[j+1].key+cues[j+2].key);
  if(i+1<n)tryMatch(2,1,a+ref[i+1].key,b);
  if(i+2<n)tryMatch(3,1,a+ref[i+1].key+ref[i+2].key,b);
  score[p]=best;moves[p]=move
 }
 const links=[];
 for(let i=0,j=0;i<n&&j<m;){
  const move=moves[i*stride+j];
  if(move===1){i++;continue}
  if(move===2){j++;continue}
  const x=move>>2,y=move%4;
  links.push({i,j,x,y});i+=x;j+=y
 }
 const spans=[],replacements=new Map(),distinct=new Set(),anchors=[];
 for(const {i,j,x,y} of links){
  const selected=cues.slice(j,j+y);
  let text=selected.map(c=>c.text).join(' ');
  const chunks=[];
  // Split a merged caption only at a verified text boundary, including dialect expansions.
  for(let k=0;k<x-1;k++){
   let end=0;
   for(const ch of text){
    end+=ch.length;
    if(norm(text.slice(0,end))===ref[i+k].key)break
   }
   if(end>=text.length)break;
   chunks.push(text.slice(0,end).trim());text=text.slice(end).trim()
  }
  if(chunks.length!==x-1||!text)continue;
  chunks.push(text);spans.push({i,j,x,y});
  for(let k=0;k<x;k++){
   replacements.set(i+k,chunks[k]);distinct.add(ref[i+k].key)
  }
  if(x===1&&y===1&&ref[i].key.length>=4&&ref[i].key===cues[j].key&&Number.isFinite(cues[j].offset)){
   anchors.push({key:ref[i].key,ms:Math.round(cues[j].offset),delta:Math.round(cues[j].offset-ref[i].time*1000)})
  }
 }
 if(distinct.size<Math.min(n,2)||replacements.size<Math.ceil(.5*n))return null;
 const lines=ref.map((r,i)=>({text:replacements.get(i)||r.text,time:r.time,
  end:Number.isFinite(r.end)&&r.end>r.time?r.end:null,parts:[]}));
 return {lines,spans,count:replacements.size,total:n,anchors}
}
function commonOffset(match){
 // When the first timestamp is missing, only a clear consensus of independent
 // text matches can establish a single video-wide displacement.
 const points=match.anchors;
 if(points.length<4)return null;
 const sorted=points.map(c=>c.delta).sort((a,b)=>a-b);
 const mid=Math.floor(sorted.length/2);
 const delta=Math.round((sorted[mid]+sorted[sorted.length-1-mid])/2);
 const stable=points.filter(c=>Math.abs(c.delta-delta)<=250);
 if(Math.abs(delta)>30000||Math.abs(delta)<150||stable.length<points.length*.8||
   new Set(stable.map(c=>c.key)).size<4||stable.filter(c=>c.ms%500).length<3)return null;
 return delta
}

// Expose only time coordinates. Neither spelling nor punctuation is returned.
function lineTimeline(data,rows,duration){
 const match=matchText(data,rows);
 const fallback={ok:false,count:match?.count||0,total:rows.length,reason:match?'字幕時間不穩定':'字幕與歌詞未能逐句配對'};
 if(!match)return fallback;
 const cues=textCues(data);
 const mapped=match.spans;
 const starts=mapped.map(s=>cues[s.j].offset);
 if(starts.length<2||starts.some((t,i)=>!Number.isFinite(t)||t<0||t>=(duration||86400)*1000||(i&&t<=starts[i-1]))||
    starts.filter(t=>t%500!==0).length<2)return fallback;
 const diffs=mapped.map(({i,j})=>cues[j].offset/1000-rows[i].time).sort((a,b)=>a-b);
 const center=diffs[Math.floor(diffs.length/2)];
 if(Math.abs(center)>30||diffs.filter(d=>Math.abs(d-center)<=1.5).length<diffs.length*.8)return fallback;
 const times=rows.map(()=>null);
 for(const {i,j,x,y} of mapped){
  const cue=cues[j],last=cues[j+y-1];
  const start=cue.offset/1000;
  if(Math.abs(start-rows[i].time-center)>1.5)continue;
  const end=(last.offset+last.duration)/1000;
  // A merged cue has no separate start for its remaining lines.
  times[i]={start,end:x===1&&Number.isFinite(end)&&end>start&&end-start<30?end:null}
 }
 const effective=i=>times[i]?.start??rows[i].time;
 if(times.some((t,i)=>i&&effective(i)<=effective(i-1)))return fallback;
 const used=times.filter(Boolean).length;
 return used>=2?{ok:true,times,count:match.count,total:rows.length,used}:fallback
}

module.exports={lineTimeline,matchText,textCues,commonOffset};

return module.exports})();
modules['./subtitle-store.cjs']=(()=>{const module={};
// Complete transcripts are stored separately from trusted single-offset records.
const base='https://ktv-queue-system-default-rtdb.asia-southeast1.firebasedatabase.app/supadata_subtitles_v1/';
function pack(data){
 const cues=JSON.stringify(data.content.map(c=>[c.offset,c.duration??0,c.text]));
 const lang=data.lang||'und';
 const record={v:1,lang,cues};
 unpack(record);
 return record
}
function unpack(record){
 if(record?.v!==1||typeof record.lang!=='string'||!/^[a-zA-Z0-9_-]{1,24}$/.test(record.lang)||
  typeof record.cues!=='string'||record.cues.length>600000)throw Error('invalid');
 const rows=JSON.parse(record.cues);
 if(!Array.isArray(rows)||!rows.length||rows.length>5000)throw Error('invalid');
 const content=rows.map(row=>{
  if(!Array.isArray(row)||row.length!==3)throw Error('invalid');
  const [offset,duration,text]=row;
  if((offset!==null&&(!Number.isFinite(offset)||offset<0||offset>=86400000))||!Number.isFinite(duration)||duration<0||duration>86400000||
    typeof text!=='string'||text.length>10000)throw Error('invalid');
  return {offset,duration,text}
 });
 return {lang:record.lang,content}
}
function create(env,request=fetch){
 const enabled=env.KTV_SUBTITLE_FIREBASE==='1';
 const memory=new Map(),reading=new Map(),writing=new Map();
 async function call(id,record){
  if(!/^[\w-]{11}$/.test(id))throw Error('invalid');
  const response=await request(base+id+'.json'+(record?'?print=silent':''),{
   method:record?'PUT':'GET',redirect:'error',signal:AbortSignal.timeout(6000),
   headers:record?{'Content-Type':'application/json','if-match':'null_etag'}:{},
   body:record?JSON.stringify(record):undefined
  });
  if(!response.ok)throw Error(String(response.status));
  if(record)return;
  const value=await response.json();
  return value===null?null:unpack(value)
 }
 function single(map,id,fn){
  if(!map.has(id))map.set(id,fn().finally(()=>map.delete(id)));
  return map.get(id)
 }
 function remember(id,data){
  memory.set(id,data);
  if(memory.size>60)memory.delete(memory.keys().next().value);
  return data
 }
 function read(id){
  if(!enabled)return null;
  if(memory.has(id))return memory.get(id);
  return single(reading,id,async()=>{
   const data=await call(id);
   return data?remember(id,data):null
  })
 }
 function save(id,data){
  if(!enabled)throw Error('disabled');
  if(memory.has(id))return memory.get(id);
  return single(writing,id,async()=>{
   try{
    await call(id,pack(data));return remember(id,data)
   }catch(e){
    if(e.message==='412'){
     const existing=await read(id);
     if(existing)return existing
    }
    throw e
   }
  })
 }
 return {read,save}
}
function message(e){
 return ({'401':'Firebase 未授權','403':'Firebase 未授權',invalid:'字幕資料格式不符',disabled:'Firebase 儲存已關閉'})[e.message]||'Firebase 暫時無法連線'
}
module.exports={create,message,pack,unpack};

return module.exports})();
modules['./supadata.cjs']=(()=>{const module={};
const base='https://api.supadata.ai/v1/transcript';
async function get(url,key){
 const res=await fetch(url,{headers:{'x-api-key':key},redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error('字幕無法讀取');
 return res.json()
}
async function transcript(id,key,lang){
 if(!/^[\w-]{11}$/.test(id)||!key||/[\r\n]/.test(key))throw Error('invalid input');
 const params=new URLSearchParams({url:'https://youtu.be/'+id,mode:'native',text:'false'});
 if(lang)params.set('lang',lang);
 let data=await get(base+'?'+params,key);
 const job=data.jobId;
 for(let n=0;n<5&&job&&/^[\w-]+$/.test(job)&&!data.content;n++){
  await new Promise(r=>setTimeout(r,2000));data=await get(base+'/'+job,key)
 }
 if(typeof data.content==='string')data.content=data.content.split(/\r?\n/).filter(x=>x.trim()).map(text=>({text}));
 if(!Array.isArray(data.content)||!data.content.length)throw Error('no timed captions');
 return data
}
function format(data){
 return data.content.filter(c=>Number.isFinite(c.offset)&&c.offset>=0&&typeof c.text==='string').map(c=>{
  const t=Math.round(c.offset);
  return '['+Math.floor(t/60000)+':'+(t%60000/1000).toFixed(3).padStart(6,'0')+']'+c.text.replace(/\s+/g,' ')
 }).join('\n')
}
const {norm,assess}=require('./matcher.cjs');
function evaluateStart(data,rows,duration,kind='asr',meta={}){
 const source='Supadata · '+(data.lang||'und')+' · '+data.content.length+' 段';
 const r={...assess(format(data),rows,kind,duration,meta),source,format:'',provider:'supadata'};
 const cues=data.content.map(c=>({t:c.offset,text:norm(c.text.replace(/\[(?:音樂|音乐|music|掌聲|掌声)\]/gi,''))})).filter(c=>c.text&&Number.isFinite(c.t));
 const origin=Math.round(rows[0].time*1000);
 const target=r.ok?Math.round(r.time*1000):Math.round(r.audition*1000);
 if(!Number.isFinite(target))return r;
 const shift=target-origin;
 r.preview=target/1000;
 if(!r.ok){
  r.reason='只供試聽，首句未通過完整比對';return r
 }
 const rest=[];let prev=target;
 for(const row of rows.slice(1,121)){
  const text=norm(row.text),ms=Math.round(row.time*1000);
  const cue=cues.find(c=>c.t>prev&&c.text===text&&Math.abs(c.t-ms-shift)<5000);
  if(cue){prev=cue.t;rest.push(cue.t-ms)}
 }
 if(rest.length>=5){
  const mean=s=>Math.round(rest.reduce((sum,d)=>sum+Math.abs(d-s),0)/rest.length);
  const before=mean(0),after=mean(shift);
  r.stats={n:rest.length,before,after};
  r.reason='另有 '+rest.length+' 句可核對，與字幕平均絕對差距 '+before+' → '+after+' ms';
  if(after>=before&&shift!==0){r.ok=false;r.level='待核對';r.reason+='，未見改善'}
 }
 return r
}
const {matchText,textCues,commonOffset}=require('./text-alignment.cjs');
function textFallback(data,rows,duration,result){
 const match=matchText(data,rows);
 if(!match)return null;
 const delta=commonOffset(match);
 const label='字幕文字對齊 '+match.count+'/'+match.total+' 句';
 result.match=label;
 if(delta!==null&&rows[0].time+delta/1000>=0&&(!duration||rows.at(-1).time+delta/1000<duration)){
  const time=Math.round(rows[0].time*1000+delta)/1000;
  Object.assign(result,{ok:true,level:'高',time,preview:time,score:undefined,support:4,
   reason:'多句時間差一致，全曲偏移 '+(delta>0?'+':'')+(delta/1000).toFixed(3)+' 秒'});
 }else{
  result.reason='以文字配對，保留原歌詞時間';
 }
 return match
}
function evaluate(data,rows,duration,kind='asr',meta={}){
 const result=evaluateStart(data,rows,duration,kind,meta);
 if(!result.ok)textFallback(data,rows,duration,result);
 return result
}
function presentation(data,reference,meta,duration){
 const direct=subtitleLines(data,meta,duration);
 const ref=Array.isArray(reference)?reference:[];
 const cues=textCues(data);
 const timed=cues.filter(c=>Number.isFinite(c.offset)&&c.offset>=0);
 const precise=timed.length===cues.length&&timed.every((c,i)=>!i||c.offset>timed[i-1].offset)&&
  timed.filter(c=>c.offset%500!==0).length>=Math.min(2,cues.length);
 if(ref.length){
  const result=evaluateStart(data,ref,duration,'standard',{titles:[meta?.title||''],artists:[meta?.artist||'']});
  if(!result.ok||!precise||direct.length===0){
   if(!precise)result.ok=false;
   const match=textFallback(data,ref,duration,result);
   if(match){
    const delta=result.ok?Math.round((result.time-ref[0].time)*1000):0;
    const shift=t=>Math.round(t*1000+delta)/1000;
    const lines=match.lines.map(r=>({...r,time:shift(r.time),end:r.end===null?null:shift(r.end)}));
    const timing='字幕文字對齊 '+match.count+'/'+match.total+' 句 · '+(delta?'全曲偏移 '+(delta/1000).toFixed(3)+' 秒':'沿用原歌詞時間');
    return {lines,timing,textAligned:true}
   }
  }
 }
 if(direct.length&&timed.length===cues.length&&direct.length>1&&timed.every((c,i)=>!i||c.offset>timed[i-1].offset))
  return {lines:direct,timing:precise?'依字幕時間':'無足夠文字對照，沿用粗略字幕時間'};
 const plain=cues.map(c=>c.text).join('\n');
 return {lines:[],plain,timing:'無可用的時間對照，顯示字幕文字'}
}
function subtitleLines(data,meta,duration){
 const {vocalText}=require('./vocal.cjs');
 const title=norm(String(meta?.title||'')),artist=norm(String(meta?.artist||''));
 const list=[];
 for(const c of data.content.slice(0,1200).sort((a,b)=>a.offset-b.offset)){
  if(!Number.isFinite(c.offset))continue;
  const time=c.offset/1000;
  if(!Number.isFinite(time)||time<0||time>=(duration||86400)||typeof c.text!=='string')continue;
  const text=vocalText(c.text.replace(/<[^>]*>|\[(?:音樂|音乐|music|掌聲|掌声|applause)\]/gi,'').replace(/\s+/g,' ').trim());
  if(!text||!norm(text)||text.length>1000)continue;
  const line=norm(text);
  if(!list.length&&(line===artist||line===title+artist||line===artist+title||line===title)&&time<30)continue;
  const last=list.at(-1);
  if(last?.time===time){if(last.text!==text)last.text+=' '+text;continue}
  list.push({text,time,end:c.duration>0?time+c.duration/1000:null,parts:[]})
 }
 for(let i=0;i<list.length;i++){
  const r=list[i];
  if(r.end)r.end=Math.min(r.end,list[i+1]?.time??Infinity,duration||86400)
 }
 return list
}
module.exports={presentation,transcript};
return module.exports})();

const source=require('./source.cjs'),store=require('./subtitle-store.cjs').create({KTV_SUBTITLE_FIREBASE:'1'});
const sd=require('./supadata.cjs'),memory=new Map();
// Convert complete lyric lines to preserve context. Keep original text for timing and matching.
const toHK=self.OpenCC.Converter({from:'cn',to:'hk'});
function traditionalLine(text){
 if(!/\p{Script=Han}/u.test(text)||/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))return text;
 return toHK(text)
}
async function resolveLyrics(path,o){
 if(path==='traditional')return o.texts.map(traditionalLine);
 if(path==='match'){await indexReady;return source.search(o)}
 if(path==='detail')return source.detail(o.type,o.id);
 const {id,rows,duration,raw,meta}=o;
 if(!/^[\w-]{11}$/.test(id))throw Error('影片編號無效');
 if(raw!==undefined)return require('./matcher.cjs').assess(raw,rows,'local',duration,meta);
 let data=await Promise.resolve(store.read(id)).catch(()=>null),storage=data?'已從 Firebase 讀取':'';
 if(!data){
  if(!memory.has(id)){
   if(!SUPADATA_API_KEY)return {ok:false,reason:'未有已存字幕或可用的 Supadata 連線'};
   memory.set(id,sd.transcript(id,SUPADATA_API_KEY).catch(e=>{memory.delete(id);throw e}));
   if(memory.size>50)memory.delete(memory.keys().next().value)
  }
  data=await memory.get(id);
 }
 if(path==='align')return require('./text-alignment.cjs').lineTimeline(data,rows,duration);
 if(path==='subtitleLyrics'){
  if(!storage&&o.persist){
   try{data=await store.save(id,data);storage='已儲存至 Firebase'}catch{}
  }
  return {ok:true,lang:data.lang,storage,...sd.presentation(data,o.reference,o.song,duration)}
 }
 throw Error('未知歌詞請求')
}
self.onmessage=async({data:{seq,path,o}})=>{
 try{self.postMessage({seq,result:await resolveLyrics(path,o)})}
 catch{self.postMessage({seq,error:'歌詞服務未能回應，請檢查網絡或金鑰。'})}
};

