'use strict';
// Both parsers only prepare a preview. Applying it is an explicit, separate step.
const importTools = (() => {
  const validDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
  const validText = v => typeof v === 'string' && v.trim() && v.length <= 500;
  const validId = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
  function backup(raw, current) {
    const data = JSON.parse(raw.replace(/^\uFEFF/,''));
    if (!Array.isArray(data)) throw Error('请选择由「日常」导出的 JSON 清单。');
    const seen = new Map(), existing = new Map(current.map(x=>[x.id,x]));
    const rows = data.map((x,i) => {
      const fail = () => {throw Error(`第 ${i+1} 条记录格式不正确，清单没有改变。`)};
      if (!x || !validId(x.id) || seen.has(x.id) || !validText(x.text) || typeof x.done!=='boolean' ||
          !['task','due','event','idea','goal'].includes(x.type) || typeof x.time!=='string' || x.time.length>38 ||
          !(validDate(x.date) || x.date==='') || (x.type==='goal' && x.date) ||
          (!x.date && (x.type==='event' || x.type==='task' && !x.parent)) ||
          (x.type==='due' && !validDate(x.due)) || (x.end && (x.type!=='event' || !validDate(x.end) || x.end<x.date))) fail();
      const row = {id:x.id,text:x.text,type:x.type,date:x.date,time:x.time,done:x.done};
      if(x.type==='due') row.due=x.due;
      if(x.end) row.end=x.end;
      if(x.parent!==undefined){if(!validId(x.parent)||!['task','idea'].includes(x.type)) fail(); row.parent=x.parent}
      if(x.logs!==undefined){
        if(x.type!=='goal'||!Array.isArray(x.logs)) fail();
        row.logs=x.logs.map(l=>{if(!l||!validDate(l.date)||!validText(l.text)) fail();return {date:l.date,text:l.text}});
      }
      seen.set(x.id,x.type);
      return row;
    });
    for(const row of rows)if(row.parent && (seen.get(row.parent)!=='goal'||(existing.has(row.parent)&&existing.get(row.parent).type!=='goal')))
      throw Error('子任务找不到对应的长期目标，请检查备份。');
    const fresh=rows.filter(x=>!existing.has(x.id));
    return {rows:fresh,skipped:rows.length-fresh.length};
  }
  function markdown(raw,year,today,current,makeId){
    const fingerprint=x=>JSON.stringify([x.date,x.time,x.text]);
    const known=new Set(current.map(fingerprint)),rows=[];
    let date='',skipped=0,invalid=0,code=false;
    for(let line of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
      line=line.trim();
      if(/^(```|~~~)/.test(line)){code=!code;continue}
      if(code||!line||/^([-*_])\1{2,}$/.test(line))continue;
      if(/^#{1,6}\s*/.test(line)){
        date='';
        const m=line.match(/^#+\s*(?:(\d{4})[年.\/-])?(\d{1,2})[月.\/-](\d{1,2})(?!\d)日?/);
        if(m){const d=`${m[1]||year}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;if(validDate(d))date=d;else invalid++}
        continue;
      }
      let text=line.replace(/^(?:[-+*]|\d+[.、)])(?:\s+|$)/,'').trim();
      const done=/^\[[xX✓√]\]|[√✓✔✅]$/.test(text);
      text=text.replace(/^\[[ xX✓√]\]\s*/,'').replace(/[√✓✔✅]$/,'').replace(/\*\*/g,'').trim();
      if(!text)continue;
      const stamp=text.match(/^((?:[01]?\d|2[0-3])[:：][0-5]\d(?:\s*[-~至—–]\s*(?:[01]?\d|2[0-3])[:：][0-5]\d)?|上午|下午|晚上|早上)\s*(.+)$/);
      let time='';
      if(stamp && !/^[\d:：]/.test(stamp[2]) && stamp[1].length<=38){time=stamp[1].replaceAll('：',':');text=stamp[2].trim()}
      if(!validText(text)){invalid++;continue}
      // Unchecked historical notes shouldn't become unfinished tasks.
      const type=!date?'idea':date<today&&!done?'event':'task';
      const row={id:makeId(),text,type,date,time,done};
      const key=fingerprint(row);
      if(known.has(key)){skipped++;continue}
      known.add(key);rows.push(row);
    }
    return {rows,skipped,invalid};
  }
  return {backup,markdown};
})();
if(typeof module!=='undefined')module.exports=importTools;
