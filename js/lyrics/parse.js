
            // Timings in seconds. Token positions are UTF-16 offsets into the displayed text.
function labStamp(v){
 const s=String(v||'').trim();
 if(/^\d+(?:\.\d+)?ms$/.test(s))return parseFloat(s)/1000;
 if(/^\d+(?:\.\d+)?s?$/.test(s))return parseFloat(s);
 if(!/^\d+(?::\d+){1,2}(?:[.,]\d+)?$/.test(s))return NaN;
 return s.replace(',','.').split(':').reduce((n,v)=>n*60+Number(v),0);
}
function labNormalize(rows,plain=''){
 const lines=rows.filter(x=>Number.isFinite(x.time)&&x.time>=0&&x.time<86400&&x.text?.trim()&&x.text.length<1500).sort((a,b)=>a.time-b.time).slice(0,1200);
 let words=0,known=0,han=0,chars=0;
 lines.forEach((line,i)=>{
 const next=lines[i+1]?.time;
 if(!Number.isFinite(line.end)||line.end<=line.time)line.end=null;
 const arr=line.parts||[];let prev=-1,low=-1;
 if(arr.some(p=>{const bad=!Number.isFinite(p.t)||p.t<line.time-.35||p.t<prev||p.a<low||p.b<=p.a||p.b>line.text.length||p.t>(line.end||next||line.time+60)+.5;prev=p.t;low=p.b;return bad})){line.parts=[];return}
 arr.forEach((p,j)=>{
 const bound=arr[j+1]?.t??line.end??next;
 const hasEnd=Number.isFinite(p.e)&&p.e>p.t&&p.e<=(bound??p.t+45)+.04;
 p.measured=hasEnd;
 p.e=hasEnd?p.e:p.lineTail&&line.end>p.t?line.end:Math.max(p.t+.01,Math.min(bound??p.t+1.25,p.t+Math.max(.9,.4*(p.b-p.a))));
 if(hasEnd)known++;words++;
 const hs=(line.text.slice(p.a,p.b).match(/\p{Script=Han}/gu)||[]).length;if(hs){han+=hs;if(hs===1)chars++}
 });
 if(arr.length&&arr.at(-1).measured&&!line.end)line.end=arr.at(-1).e;
 });
 if(!lines.length&&!plain.trim())throw Error('此版本沒有可用歌詞');
 let kind=!lines.length?'純文字':!words?'逐句估算':han&&chars/han<.7?'短語時間':han?'逐字時間':'逐詞時間';
 if(words&&known<words&&kind!=='短語時間')kind+=known?' · 部分估尾':' · 估尾';
 return {lines,plain:lines.length?'':plain.slice(0,65000),kind,words,known,chars,han}
}
function labTTML(xml){
 if(xml.length>1300000||/<!DOCTYPE/i.test(xml))throw Error('TTML 格式不支援');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw Error('TTML 解析失敗');
 const rows=[];
 for(const p of doc.getElementsByTagNameNS('*','p')){
 const row={time:labStamp(p.getAttribute('begin')),end:labStamp(p.getAttribute('end')),parts:[],text:''};
 function walk(el){
 for(const n of el.childNodes){
 if(n.nodeType===3||n.nodeType===4){if(!/^\s*[\n\r]\s*$/.test(n.data))row.text+=n.data.replace(/[\r\n\t]+/g,' ');continue}
 if(n.nodeType!==1)continue;
 const role=Array.from(n.attributes).find(a=>a.localName==='role')?.value||'';
 if(/x-bg|translat|roman|phonetic|x-translation/i.test(role)||['translation','translations','romanization','metadata','ruby'].includes(n.localName))continue;
 if(n.localName==='br'){row.text+=' ';continue}
 const a=row.text.length,t=labStamp(n.getAttribute('begin')),e=labStamp(n.getAttribute('end')),before=row.parts.length;
 walk(n);
 if(before===row.parts.length&&Number.isFinite(t)&&row.text.slice(a).trim())row.parts.push({a,b:row.text.length,t,e})
 }}
 walk(p);if(!Number.isFinite(row.time))row.time=row.parts[0]?.t;
 rows.push(row)
 }
 return labNormalize(rows)
}
function labLRC(raw,plain=''){
 const rows=[],offset=Number(raw.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000;
 for(const l of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
 const times=[...l.matchAll(/\[(\d+:\d\d(?:[.,]\d{1,3})?)\]/g)];
 if(!times.length)continue;
 const text=l.replace(/\[\d+:\d\d(?:[.,]\d{1,3})?\]/g,'').trim();
 const parts=[];let clean='',p;
 for(const chunk of text.split(/(<\d+:\d\d(?:[.,]\d{1,3})?>)/g)){
 if(/^<\d+:\d\d/.test(chunk)){
 const t=labStamp(chunk.slice(1,-1))-offset;
 if(p&&p.b>p.a){p.e=t;parts.push(p)}
 p={a:clean.length,b:clean.length,t};
 }else{clean+=chunk;if(p)p.b=clean.length}
 }
 if(p&&p.b>p.a)parts.push(p);
 for(const stamp of times){
 const start=labStamp(stamp[1]),diff=start-labStamp(times[0][1]);
 rows.push({time:Math.max(0,start-offset),text:clean,parts:parts.map(v=>({...v,t:v.t+diff,e:v.e+diff}))})
 }
 }
 return labNormalize(rows,plain||(!rows.length?raw:''))
}
function labDecode(data){
 if(data.xml)return labTTML(data.xml);
 const rows=(data.lines||[]).filter(l=>Number.isFinite(l.start)).map(l=>{
 const text=l.text,parts=[];let k=0;
 for(const w of l.words){
 const part=w.text.trim();if(!part)continue;
 const a=text.indexOf(part,k);
 if(a<0||!Number.isFinite(w.start)){parts.length=0;break}
 k=a+part.length;parts.push({a,b:k,t:w.start/1000,e:Number.isFinite(w.end)?w.end/1000:null})
 }
 if(parts.length&&Number.isFinite(l.end)&&parts.at(-1).t<l.end/1000)parts.at(-1).lineTail=true;
 return {time:l.start/1000,end:Number.isFinite(l.end)?l.end/1000:null,text,parts}
 });
 if(rows.some(r=>r.parts.length)||(!data.synced&&rows.some(r=>r.text.trim())))return labNormalize(rows,data.plain);
 return labLRC(data.synced||'',data.plain||'')
}
