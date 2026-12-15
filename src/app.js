'use strict';
const $=s=>document.querySelector(s), paths={
 day:'M4 5h16q1 0 1 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 1-2ZM7 3v4m10-4v4M3 10h18M7 15h3m4 0h3',goal:'M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4Z',due:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',history:'M3 12a9 9 0 1 0 3-6L3 9m0-5v5h5m4-2v5l3 2',plus:'M5 12h14M12 5v14',check:'M5 12l5 5L19 7',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',more:'M5 12h.2m6.8 0h.2m6.8 0h.2',clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',close:'m6 6 12 12M18 6 6 18',spark:'M10 4q1 7 8 8-7 1-8 9-1-8-8-9 7-1 8-8M19 2v6m-3-3h6',shuffle:'M20 10a8 8 0 0 0-14-3L3 10m0-5v5h5m-4 4a8 8 0 0 0 14 3l3-3m0 5v-5h-5',data:'M4 5a8 3 0 1 0 16 0 8 3 0 1 0-16 0v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',leaf:'M4 19Q0 4 21 3q1 20-17 16ZM3 21l12-12'};
const icon=n=>n?`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${n==='more'?3.4:1.75}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[n]}"/></svg>`:'';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(a,t='',i='',c='link',label='')=>`<button type="button" class="${c}" data-act="${a}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''}>${icon(i)}${esc(t)}</button>`;
const id=()=>globalThis.crypto?.randomUUID?.()||("x"+Date.now().toString(36)+Math.random().toString(36).slice(2)),pad=n=>String(n).padStart(2,'0');
function dateAt(n=0){const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
const md=d=>`${+d.slice(5,7)} 月 ${+d.slice(8)} 日`,week=d=>'星期'+'日一二三四五六'[new Date(d+'T12:00:00').getDay()];
let today=dateAt(),yesterday=dateAt(-1),screen='day',expanded=false,opened=new Set(),oldSearch='',ideaId,dragId,timeout,undo,mode='demo',storageOK=true;
const pages={day:'日程',goal:'长期清单',due:'Deadline',history:'时间线'};
const newItem=(text,type='task',date='',attrs={})=>({id:id(),text,type,date,time:'',done:false,...attrs});
function sample(){const g=newItem('找到适合自己的实习','goal','',{logs:[{date:yesterday,text:'看了几份岗位要求，准备补充一段项目经历。'}]});return [g,newItem('整理简历里的项目经历','task',today,{parent:g.id}),newItem('挑选感兴趣的岗位','task','',{parent:g.id}),newItem('和朋友商量去哪滑雪','task',today),newItem('表演小课','event',today,{time:'晚上'}),newItem('去取衣服','task',today,{done:true}),newItem('整理实验记录','task',yesterday),newItem('研究一下量化因子','task',yesterday),newItem('声乐排练','event',yesterday,{time:'18:30 – 20:00'}),newItem('图论课程汇报','event',dateAt(-4),{time:'下午'}),newItem('提交签到材料','due',dateAt(3),{due:dateAt(3),time:'12:00'}),newItem('完成线上期末考试','due',dateAt(5),{due:dateAt(5),time:'23:30'}),newItem('提交英语作业','due',dateAt(9),{due:dateAt(9)}),...['试着写一段音乐剧歌词','搭配一份周末早午餐','试试用 AI 做一段短片'].map(t=>newItem(t,'idea'))]}
const prefix='richang.v1.',key=()=>prefix+mode;
function read(k){try{return localStorage.getItem(k)}catch{storageOK=false;return null}}
function write(k,v){try{localStorage.setItem(k,v);if(window.phone&&k===prefix+'mine')setTimeout(()=>scheduleSync(5500),0);return true}catch{storageOK=false;return false}}
mode=read(prefix+'mode')==='demo'?'demo':'mine';
function load(){const raw=read(key());if(raw!==null){try{const a=JSON.parse(raw);if(Array.isArray(a))return a}catch{}storageOK=false;return []}const a=mode==='demo'?sample():[];if(storageOK)write(key(),JSON.stringify(a));return a}
let items=load();const get=i=>items.find(x=>x.id===i),ideas=()=>items.filter(x=>x.type==='idea'&&!x.done&&!x.date);
function toast(msg,cb){const el=$('#notice');clearTimeout(timeout);undo=storageOK?cb:null;el.hidden=false;el.className=storageOK?'':'fail';el.innerHTML=storageOK?esc(msg)+(cb?button('undo','撤销'):''):'当前无法写入本机，请先导出备份。';if(storageOK)timeout=setTimeout(()=>{el.hidden=true;undo=null},5000)}
function commit(fn,msg){const prev=JSON.stringify(items);fn();if(storageOK)write(key(),JSON.stringify(items));render();if(!storageOK||msg)toast(msg,()=>{items=JSON.parse(prev);if(storageOK)write(key(),prev);render()});else{$('#notice').hidden=true;undo=null}}
function chooseIdea(){const all=ideas(),other=all.filter(x=>x.id!==ideaId);if(other.length)ideaId=other[Math.floor(Math.random()*other.length)].id;else ideaId=all[0]?.id}
function idea(){const all=ideas();let x=all.find(v=>v.id===ideaId)||all[0];ideaId=x?.id;if(!x)return '';return `<div class="idea" data-id="${x.id}"><div>${icon('spark')}有空可以做${all.length>1?button('shuffle','','shuffle','ico','换一个'):''}</div><p>${esc(x.text)}</p>${button('today','放到今天','plus')}</div>`}
function record(x,context=''){
 const event=x.type==='event',due=x.type==='due',sub=get(x.parent),actions=[];
 if(!x.done&&!event&&x.date!==today&&context!=='today'&&(context==='old'||context==='idea'||context==='sub'||context==='due'||context==='history'&&x.type==='task'))actions.push(button('today','放到今天','','secondary'));
 if(!x.done&&context==='old')actions.push(button('later','有空可以做'));
 if(!x.done&&x.date&&x.type==='idea'&&context==='idea')actions.push(button('later','移回清单'));
 let meta=due?`${x.date!==x.due&&context!=='due'?md(x.due)+' ':''}${x.time?x.time+' ':''}截止`:x.time;
 if(x.end&&x.end>x.date)meta='至 '+md(x.end)+' '+meta;
 if(context==='sub'||context==='idea')meta=x.date===today?'今天':x.date?md(x.date):'';
 const draggable=screen==='day'&&!x.done&&context!=='old';
 return `<div class="task ${x.done?'done':''} ${actions.length?'withActions':''}" data-id="${x.id}" draggable="${draggable}">${event?`<span class="mark">${icon('clock')}</span>`:`<button class="check" data-act="check" aria-label="${x.done?'取消完成':'完成'}${esc(x.text)}" aria-pressed="${x.done}"><span>${x.done?icon('check'):''}</span></button>`}<div class="middle"><button class="label" data-act="edit">${esc(x.text)}</button>${sub&&context!=='sub'?`<div class="tag">${esc(sub.text)}</div>`:''}</div>${meta?`<span class="meta ${due?'due':''}">${due?icon('due'):''}${esc(meta)}</span>`:''}${actions.length?`<div class="rowActions">${actions.join('')}</div>`:''}${button('detail','','more','ico more','编辑与移动')}</div>`
}
const order=(a,b)=>Number(a.done)-Number(b.done);
function timeline(data,context=''){
 const dateOf=x=>context==='due'?x.due:x.date;
 const dates=[...new Set(data.map(dateOf))].sort();if(context==='history')dates.reverse();if(!context&&!dates.includes(today))dates.unshift(today);
 return dates.map(d=>{const rows=data.filter(x=>dateOf(x)===d).sort(order);const name=d===today?'今天':d===dateAt(1)?'明天':md(d);const suffix=(d.slice(0,4)!==today.slice(0,4)?d.slice(0,4)+' 年 ':'')+([today,dateAt(1)].includes(d)?md(d)+' · ':'')+week(d);
 return `<section class="day ${d===today?'today':''}" id="date-${d}" data-date="${d}"><div class="dayHead"><h2>${name}</h2><small>${suffix}</small>${context?'':button('quick','','plus','ico','在这一天添加')}</div><div class="stack">${rows.map(x=>record(x,context)).join('')||`<div class="empty">今天还没有安排。${button('quick','写一件事','plus')}</div>`}</div></section>`}).join('')
}
function schedule(){const prev=items.filter(x=>x.date===yesterday&&!x.done&&['task','idea'].includes(x.type));
 return `<div class="dayHero"><div><strong>${+today.slice(8)}</strong><span>${week(today)}</span></div><small>${+today.slice(5,7)} 月 ${today.slice(0,4)} 年</small></div>${prev.length?`<div class="yesterday"><button class="disclose" aria-expanded="${expanded}" data-act="old">${icon(expanded?'down':'right')}昨日待办</button>${expanded?`<div class="stack">${prev.map(x=>record(x,'old')).join('')}</div>`:''}</div>`:''}${timeline(items.filter(x=>x.date>=today))}`}
function goals(){let gs=items.filter(x=>x.type==='goal').sort(order),ls=items.filter(x=>x.type==='idea').sort(order);
 return `<div class="day"><div class="dayHead"><h2>长期目标</h2></div>${gs.map(x=>`<section class="goal" data-id="${x.id}"><div class="goalTop"><button class="goalName" aria-expanded="${opened.has(x.id)}" data-act="toggleGoal">${icon(opened.has(x.id)?'down':'right')}${esc(x.text)}${x.done?' · 已完成':''}</button>${button('detail','','more','ico','编辑目标')}</div>${opened.has(x.id)?`<div class="inside"><h3>子任务</h3><div class="stack">${items.filter(y=>y.parent===x.id).sort(order).map(y=>record(y,'sub')).join('')}</div>${entry('sub','添加子任务')}<h3>进展记录</h3>${(x.logs||[]).map(l=>`<div class="log"><small>${esc(l.date)}</small>${esc(l.text)}</div>`).join('')}${entry('log','写下今天的进展')}</div>`:''}</section>`).join('')||`<div class="empty">${button('new','写下一个长期目标','plus')}</div>`}</div><section class="day"><div class="dayHead"><h2>有空可以做</h2>${button('newIdea','','plus','ico','添加点子')}</div><div class="mobile">${idea()}</div><div class="stack">${ls.map(x=>record(x,'idea')).join('')||`<div class="empty">${button('newIdea','记下一个点子','plus')}</div>`}</div></section>`}
function entry(type,title){return `<form class="entry" data-kind="${type}"><input name="text" aria-label="${title}" placeholder="${title}…" required maxlength="500">${button('submit','','plus','ico',title)}</form>`}
function past(){const rows=items.filter(x=>x.date&&x.date<today&&x.text.toLowerCase().includes(oldSearch.toLowerCase()));return timeline(rows,'history')||`<div class="empty day">没有符合的记录</div>`}
function render(){
 $('.dockNav').innerHTML=Object.entries(pages).map(([k,v])=>`<button data-act="page" data-page="${k}" ${screen===k?'aria-current="page"':''} aria-label="${v}">${icon(k)}<span>${v}</span></button>`).join('');
 $('.ideaBox').innerHTML=idea();$('.storage').innerHTML=icon('data')+(mode==='demo'?'示例模式':'本机数据');
 $('.jumpTitle').textContent=screen==='day'?`${+today.slice(5,7)} 月 · 快速定位`:`${pages[screen]} · 快速查看`;
 $('.jumpList').innerHTML=screen==='day'?Array.from({length:14},(_,i)=>{const d=dateAt(i),count=items.filter(x=>x.date===d).length;return `<button class="jump" data-act="jump" data-date="${d}" ${d===today?'aria-current="date"':''}><strong>${+d.slice(8)}</strong><span>${d===today?'今天':week(d).slice(2)}</span>${count?`<i class="hasItems" aria-label="有安排"></i>`:''}</button>`}).join(''):screen==='goal'?`<div class="paneLabel">进行中</div>${items.filter(x=>x.type==='goal'&&!x.done).map(x=>`<div data-id="${x.id}">${button('jumpGoal',x.text,'right','goalJump')}</div>` ).join('')}<div class="paneLabel">灵感</div>${button('newIdea','记下一个点子','plus','goalJump')}`:screen==='due'?`<div class="paneLabel">未完成</div>${items.filter(x=>x.type==='due'&&!x.done).sort((a,b)=>a.due.localeCompare(b.due)).map(x=>`<button class="dueJump" data-act="jump" data-date="${x.due}"><span>${esc(x.text)}</span><small>${md(x.due)}</small></button>`).join('')||'<div class="paneEmpty">暂无截止任务</div>'}`:`<div class="paneEmpty">${new Set(items.filter(x=>x.date&&x.date<today).map(x=>x.date)).size} 天有记录</div>`;
 $('header').innerHTML=`<h1>${screen==='day'?'我的日程':pages[screen]}</h1><div class="actions">${button('storage','','data','mobile ico',mode==='demo'?'示例模式':'本机数据')}${screen==='day'?button('search','','search','ico','搜索日程'):''}${button('new',screen==='goal'?'新建目标':screen==='due'?'新建截止任务':'新建日程','plus','primary')}</div>`;
 const list=$('#list');
 if(screen==='day')list.innerHTML=schedule();
 if(screen==='goal')list.innerHTML=goals();
 if(screen==='due'){const due=items.filter(x=>x.type==='due');list.innerHTML=timeline(due.filter(x=>!x.done),'due')||'<div class="empty">暂时没有未完成的截止任务</div>';if(due.some(x=>x.done))list.insertAdjacentHTML('beforeend',`<details><summary class="dim">已完成</summary>${timeline(due.filter(x=>x.done),'due')}</details>`)}
 if(screen==='history')list.innerHTML=`<div class="search">${icon('search')}<input id="historySearch" placeholder="查找过去的事情" value="${esc(oldSearch)}"></div><div id="past">${past()}</div>`;
 if(!storageOK)toast();
}
const dialog=$('dialog');
function show(title,html){$('#panel').innerHTML=`<div class="dlgHead"><h2 id="dlgTitle">${title}</h2>${button('close','','close','ico','关闭')}</div>${html}`;if(!dialog.open)dialog.showModal()}
function editor(x,kind='task',text='',date=today){const v=x||newItem(text,kind,kind==='goal'?'':date);const isGoal=v.type==='goal',sub=!!v.parent;const types=isGoal?{goal:'长期目标'}:sub?{task:'子任务'}:{task:'普通待办',event:'固定日程',due:'截止任务',idea:'有空可以做'};
 show(x?'编辑事项':isGoal?'新建目标':'新建日程',`<form id="editor" data-id="${x?.id||''}"><label>事情<textarea name="text" required rows="2" maxlength="500" placeholder="想记下什么？">${esc(v.text)}</textarea></label>${isGoal?`<label>状态<select name="done"><option value="0">进行中</option><option value="1" ${v.done?'selected':''}>已完成</option></select></label>`:`<label>类型<select name="type">${Object.entries(types).map(([n,t])=>`<option value="${n}" ${v.type===n?'selected':''}>${t}</option>`).join('')}</select></label><div class="slots"><label id="plan"><span>日期</span><input type="date" name="date" value="${v.date}"></label><label id="limit">截止日期<input name="due" type="date" value="${v.due||v.date||today}"></label><label id="through">结束日期（可选）<input type="date" name="end" value="${v.end||''}"></label></div><label id="when"><span>时间（可选）</span><input name="time" maxlength="38" placeholder="晚上、13:30 或 14:00 – 16:00" value="${esc(v.time)}"></label>`}
 <div class="foot">${x?button('delete','删除','','danger'):''}${button('close','取消','','secondary')}<button class="primary" type="submit">${x?'保存':'添加'}</button></div></form>`);
 const f=$('#editor'),el=f.elements;
 if(!isGoal){function refresh(){const type=el.type.value;$('#limit').hidden=type!=='due';$('#through').hidden=type!=='event';$('#when').hidden=type==='idea';$('#plan span').textContent=type==='due'?'计划处理日期（可选）':type==='event'?'开始日期':type==='idea'||sub?'安排日期（可选）':'日期';$('#when span').textContent=type==='due'?'截止时间（可选）':'时间（可选）';el.due.required=type==='due';el.date.required=!sub&&['task','event'].includes(type);el.end.disabled=type!=='event';el.end.min=el.date.value}
 el.type.onchange=()=>{if(['idea','due'].includes(el.type.value))el.date.value='';else el.date.value||=today;refresh()};el.date.onchange=refresh;refresh()}
 el.text.focus();
 el.text.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing&&!ev.shiftKey){ev.preventDefault();f.requestSubmit()}};
 f.onsubmit=e=>{e.preventDefault();const t=el.text.value.trim();if(!t)return;let updated={...v,text:t};if(isGoal){updated.done=el.done.value==='1';updated.date='';opened.add(updated.id)}else{const k=el.type.value;Object.assign(updated,{type:k,date:el.date.value||(k==='due'?el.due.value:''),due:k==='due'?el.due.value:'',end:k==='event'?el.end.value:'',time:k==='idea'?'':el.time.value.trim(),done:k==='event'?false:v.done})}
 dialog.close();commit(()=>{if(x)Object.assign(x,updated);else items.push(updated)},x?'已保存':'已添加')}
}
function inline(b,x){const e=document.createElement('textarea');e.rows=1;e.maxLength=500;e.value=x.text;e.className='inlineEdit';e.setAttribute('aria-label','修改文字');b.replaceWith(e);e.focus();const size=()=>{e.style.height='auto';e.style.height=e.scrollHeight+2+'px'};size();e.oninput=size;e.onkeydown=ev=>{if(ev.isComposing)return;if(ev.key==='Escape'){e.value=x.text;e.blur()}if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();e.blur()}};e.onblur=()=>{const t=e.value.trim();if(t&&t!==x.text){x.text=t;if(storageOK)write(key(),JSON.stringify(items));if(!storageOK)toast();$('#notice').hidden=storageOK;undo=null;b.textContent=t;const r=e.closest('.task');r.querySelector('.check')?.setAttribute('aria-label',(x.done?'取消完成':'完成')+t);if(x.type==='idea'){const side=$('.ideaBox');side.innerHTML=idea();document.querySelectorAll('.idea').forEach(a=>{if(a.dataset.id===x.id)a.querySelector('p').textContent=t})}}e.replaceWith(b)}}
function quick(day,value=''){const sec=document.querySelector(`section[data-date="${day}"]`);if(!sec)return;const stack=sec.querySelector('.stack');if(stack.querySelector('textarea'))return stack.querySelector('textarea').focus();stack.querySelector('.empty')?.remove();const form=document.createElement('form');form.className='quick';form.innerHTML=icon('plus')+`<textarea rows="1" aria-label="快速添加" placeholder="输入事项，回车继续…" maxlength="500" required></textarea>${button('options','','more','ico','更多选项')}<button class="primary" type="submit">添加</button>${button('cancelQuick','','close','ico','收起')}`;stack.prepend(form);const field=form.querySelector('textarea');field.value=value;field.focus();field.oninput=()=>{field.style.height='auto';field.style.height=field.scrollHeight+'px'};field.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Escape')render();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit()}};form.onsubmit=e=>{e.preventDefault();const t=field.value.trim();if(t){commit(()=>items.push(newItem(t,'task',day)),'已添加');quick(day)}}}
function move(x,day){if(x.end&&x.date){let end=new Date(day+'T12:00:00');end.setDate(end.getDate()+(Date.parse(x.end)-Date.parse(x.date))/86400000);x.end=`${end.getFullYear()}-${pad(end.getMonth()+1)}-${pad(end.getDate())}`}x.date=day}
function lookup(q){const list=items.filter(x=>x.text.toLowerCase().includes(q.toLowerCase()));$('#matches').innerHTML=list.map(x=>`<div data-id="${x.id}">${button('detail',x.text,'','result')}<small>${x.date||'长期清单'}</small></div>`).join('')||'<p>没有匹配的事项</p>'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,x=get(b.closest('[data-id]')?.dataset.id),day=b.closest('[data-date]')?.dataset.date;
 switch(a){
 case 'page':screen=b.dataset.page;render();window.scrollTo(0,0);break;
 case 'jump':{const target=document.getElementById('date-'+b.dataset.date);if(target)target.scrollIntoView({behavior:'smooth',block:'start'});else if(screen==='day')editor(null,'task','',day);break}
 case 'storage':storage();break;
 case 'importMd':chooseFile(true);break;
 case 'importJson':chooseFile(false);break;
 case 'switch':dialog.close();clearTimeout(timeout);undo=null;$('#notice').hidden=true;mode=mode==='demo'?'mine':'demo';write(prefix+'mode',mode);items=load();screen='day';oldSearch='';opened.clear();expanded=false;render();toast(mode==='demo'?'已切回示例清单':'正在使用我的清单');window.scrollTo(0,0);break;
 case 'sync':startSync();break;
 case 'export':{if(window.phone){phone.save(JSON.stringify(items,null,2));break}const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}));link.download=`日常-${mode}-${today}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);break}
 case 'search':show('搜索日程','<input type="search" aria-label="关键词" id="query" placeholder="输入关键词"><div id="matches"></div>');$('#query').focus();$('#query').oninput=()=>lookup($('#query').value);lookup('');break;
 case 'old':expanded=!expanded;render();break;
 case 'quick':quick(day);break;
 case 'options':editor(null,'task',b.form.querySelector('textarea').value,day);break;
 case 'cancelQuick':render();break;
 case 'new':editor(null,screen==='goal'?'goal':screen==='due'?'due':'task','',screen==='due'?'':today);break;
 case 'newIdea':editor(null,'idea','','');break;
 case 'edit':inline(b,x);break;
 case 'detail':editor(x);break;
 case 'delete':{const children=items.some(y=>y.parent===x.id);show('删除事项',`<p>${esc(x.text)}</p>${children?'<p>这个目标里的子任务和进展也会一起删除。</p>':''}<div class="foot">${button('close','取消','','secondary')}<button type="button" class="danger" id="confirmDelete">确认删除</button></div>`);$('#confirmDelete').onclick=()=>{dialog.close();commit(()=>{items=items.filter(y=>y.id!==x.id&&y.parent!==x.id)},'已删除')};break}
 case 'close':dialog.close();break;
 case 'check':commit(()=>x.done=!x.done,x.done?'已恢复待办':'已完成');break;
 case 'later':commit(()=>{x.date='';x.type='idea';x.time='';ideaId=x.id},'已放入有空可以做');break;
 case 'today':commit(()=>move(x,today),'已放到今天');break;
 case 'shuffle':chooseIdea();render();break;
 case 'undo':if(undo){const run=undo;undo=null;$('#notice').hidden=true;run()}break;
 case 'jumpGoal':if(x){opened.add(x.id);render();document.querySelector(`.goal[data-id="${x.id}"]`)?.scrollIntoView({block:'start'})}break;
 case 'toggleGoal':if(opened.has(x.id))opened.delete(x.id);else opened.add(x.id);render();break;
 case 'submit':b.form.requestSubmit();break;
 }
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('.entry'))return;e.preventDefault();const t=f.elements.text.value.trim(),g=get(f.closest('[data-id]').dataset.id);if(!t)return;commit(()=>{if(f.dataset.kind==='log')(g.logs??=[]).unshift({date:today,text:t});else items.push(newItem(t,'task','',{parent:g.id}))},'已添加')});
document.addEventListener('input',e=>{if(e.target.id==='historySearch'){oldSearch=e.target.value;$('#past').innerHTML=past()}});
document.addEventListener('dragstart',e=>{const n=e.target.closest('.task[draggable=true]');if(n){dragId=n.dataset.id;e.dataTransfer.setData('text/plain',dragId)}});
function clearDrag(){document.querySelectorAll('.dragging').forEach(s=>s.classList.remove('dragging'))}
document.addEventListener('dragover',e=>{const sec=e.target.closest('[data-date]');if(screen==='day'&&sec&&dragId){e.preventDefault();clearDrag();sec.querySelector('.stack')?.classList.add('dragging')}});
document.addEventListener('drop',e=>{const sec=e.target.closest('[data-date]');if(screen==='day'&&sec&&dragId){e.preventDefault();const x=get(dragId);commit(()=>move(x,sec.dataset.date),'已修改计划日期')}clearDrag();dragId=null});document.addEventListener('dragend',()=>{clearDrag();dragId=null});
function checkDate(){if(today!==dateAt()&&!dialog.open&&!document.querySelector('.quick,.inlineEdit')&&!document.activeElement.matches('input,textarea')){today=dateAt();yesterday=dateAt(-1);expanded=false;render()}}
window.addEventListener('focus',checkDate);setInterval(checkDate,30000);render();
if(window.appWindow){const bar=$('.windowControls');bar.hidden=false;bar.addEventListener('click',e=>{const b=e.target.closest('[data-window]');if(b)window.appWindow[b.dataset.window]()})}
