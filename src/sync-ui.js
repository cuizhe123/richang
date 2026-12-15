const cleanRows=data=>importTools.backup(JSON.stringify(data),[]).rows;
const syncKey=prefix+'syncBase', stampKey=prefix+'lastExchange';
let flight=null, reviewing=false, pairing=false, syncTimer;
function syncNotice(text){show('设备同步',`<p>${esc(text)}</p>${button('close','知道了','','primary')}`)}
function editing(){return !!$('.quick,.inlineEdit')||document.activeElement.matches('input,textarea,select')||[...document.querySelectorAll('.entry input')].some(el=>el.value)||dragId}
function sameRows(rows){return JSON.stringify(cleanRows(items))===JSON.stringify(rows)}
function applySync(rows){
 if(!storageOK||mode!=='mine')throw Error('当前清单不可用');
 if(sameRows(rows))return;
 if(!write(key(),JSON.stringify(rows)))throw Error('保存失败');
 items=rows;undo=null;$('#notice').hidden=true;render();
}
function stamp(){write(stampKey,new Date().toLocaleString('zh-CN',{hour12:false}))}
function scheduleSync(delay=1600){clearTimeout(syncTimer);syncTimer=setTimeout(()=>sendPhone(false),delay)}
function sendPhone(manual,host='',secret=''){
 if(!window.phone||flight||mode!=='mine'||!storageOK||(!secret&&!phone.paired()))return;
 if(!manual&&(document.hidden||dialog.open||editing()||undo))return;
 const snapshot=JSON.stringify(items),token=id();
 flight={token,snapshot,manual,host};
 if(manual)show('正在同步','<p id="waitingPhone">请保持此页打开。如电脑提示核对，请在电脑上确认。</p>');
 phone.send(host,secret,JSON.stringify({last:JSON.parse(read(syncKey)||'null'),rows:items}),token);
}
function acceptPair(text){
 const m=/^richang4:([0-9.]{7,15}):([0-9a-f]{64})$/.exec(text);
 if(m&&mode==='mine'&&$('#scanPair'))sendPhone(true,m[1],m[2]);
}
function receiveSync(token,raw){
 if(!flight||flight.token!==token)return;
 const {manual,host,snapshot}=flight;flight=null;
 const info=msg=>{if(manual&&$('#waitingPhone'))syncNotice(msg)};
 if(!raw)return info('未连接。请确认电脑端已打开，两端网络互通。如首次配对，请重新扫码。');
 try{
  const result=JSON.parse(raw);
  if(result.busy)return info('电脑正在编辑或已取消，下次将自动重试。');
  const rows=cleanRows(result.rows);
  if(host&&(!result.secret||!phone.remember(host,result.secret)))throw Error();
  // A response must never replace edits made in the meantime.
  if(mode!=='mine'||snapshot!==JSON.stringify(items)||(!manual&&(dialog.open||editing()||undo))){scheduleSync();return info('已保留本机新修改，稍后自动重试。')}
  applySync(rows);
  if(!write(syncKey,JSON.stringify({desktop:result.desktop,rows})))throw Error();
  stamp();info(host?'配对成功，已开启自动同步。':'同步完成。');
 }catch{info('同步未完成。请检查存储空间，必要时重新配对。')}
}
if(window.phone){
 window.resumeSync=()=>scheduleSync(500);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSync(500)});
 window.addEventListener('online',()=>scheduleSync());
 setInterval(()=>sendPhone(false),20000);scheduleSync(900);
}
async function startSync(){
 if(!storageOK||mode!=='mine')return syncNotice('请检查本机存储并使用我的清单。');
 const mobile=!!window.phone;
 const paired=mobile?phone.paired():(await desktopSync.request('status')).paired;
 if(!dialog.open)return;
 const when=read(stampKey);
 show(mobile?'与电脑同步':'与手机同步',`<p>${paired?'已配对 · 自动同步已开启':'请让手机和电脑连接同一局域网。'}</p>
 ${paired?`<p class="dim">两端打开，手机在前台时自动同步。${when?'<br>上次同步 '+esc(when):''}</p>`:''}
 <div class="actionRow">${mobile&&paired?'<button class="primary" id="syncNow">立即同步</button>':''}
 <button class="${paired?'secondary':'primary'}" id="scanPair">${paired?'重新':''}${mobile?'扫码配对':'显示配对二维码'}</button>
 ${paired?'<button class="link" id="forgetPair">解除配对</button>':''}</div><p id="syncHint"></p>`);
 if($('#syncNow'))$('#syncNow').onclick=()=>{if(flight)$('#syncHint').textContent='正在自动同步，请稍候。';else sendPhone(true)};
 if($('#forgetPair'))$('#forgetPair').onclick=()=>{
  show('解除配对','<p>此设备将停止自动同步，两端的日程都会保留。</p><button id="forgetYes" class="danger">确认解除</button>');
  $('#forgetYes').onclick=async()=>{flight=null;if(mobile)phone.forget();else await desktopSync.request('forget');syncNotice('已解除配对。')};
 };
 $('#scanPair').onclick=()=>{
  if(flight){$('#syncHint').textContent='正在同步，请稍后重试。';return}
  if(mobile)phone.scan();else displayQr();
 };
 if(!mobile&&!paired)displayQr();
}
async function displayQr(){
 const hosts=await desktopSync.request('addresses');if(!dialog.open)return;
 if(!hosts.length)return syncNotice('未找到局域网地址，请连接 Wi-Fi 或手机热点。');
 show('扫码配对',`<p>手机打开「本机数据 → 与电脑同步 → 扫码配对」。</p><div id="qrBox" style="text-align:center"></div><p class="dim">二维码 3 分钟内有效，仅供自己的手机扫描。</p><select aria-label="网络接口" id="host">${hosts.map(h=>`<option value="${esc(h.ip)}">${esc(h.name)} · ${esc(h.ip)}</option>`).join('')}</select>`);
 const select=$('#host'),box=$('#qrBox');
 select.onchange=async()=>{
  select.disabled=true;pairing=true;box.textContent='正在生成…';
  try{const url=await desktopSync.request('listen',select.value);box.innerHTML=`<img alt="日常配对二维码" style="width:min(100%,270px);image-rendering:pixelated" src="${esc(url)}">`}
  catch{box.textContent='生成失败，请检查网络后重新打开。'}finally{select.disabled=false}
 };select.onchange();
}
dialog.addEventListener('close',()=>{
 if(dialog.open)return;
 if(window.desktopSync&&(reviewing||pairing)){reviewing=false;pairing=false;desktopSync.request('stop')}
 if(window.phone&&flight?.manual)flight=null;
});
function describeRow(x){if(Array.isArray(x))return x.length?x.map(describeRow).join(' / '):'删除目标及子任务';return x?[x.text,x.date,x.time,x.end&&'至 '+x.end,x.due&&'截止 '+x.due,x.done?'已完成':'未完成',...(x.logs||[]).map(l=>l.date+' '+l.text)].filter(Boolean).join(' · '):'已删除'}

window.desktopSync?.receive(async raw=>{
 if(!raw){if(reviewing||pairing){reviewing=pairing=false;syncNotice('连接已关闭，请重新尝试。')}return}
 const busy=()=>desktopSync.request('reply',JSON.stringify({busy:true})).catch(()=>{});
 if(!storageOK||mode!=='mine'||(!pairing&&(dialog.open||editing()||undo)))return busy();
 try{
  const {last,rows}=JSON.parse(raw),desktop=read(prefix+'desktop')||id();
  if(!read(prefix+'desktop')&&!write(prefix+'desktop',desktop))throw Error();
  const local=cleanRows(items),remote=cleanRows(rows),known=last?.desktop===desktop;
  const plan=reconcile(known?cleanRows(last.rows):[],local,remote);
  const ids=new Set(plan.rows.map(x=>x.id));
  const removed=[...new Set([...local,...remote].filter(x=>!ids.has(x.id)&&!plan.conflicts.some(c=>c.id===x.id||c.id===x.parent)).map(x=>x.text))];
  const finish=async merged=>{
   const visible=reviewing;
   try{
    if(!sameRows(local)||mode!=='mine')throw Error();
    applySync(merged);await desktopSync.request('reply',JSON.stringify({desktop,rows:merged}));stamp();
    if(visible&&reviewing)syncNotice(pairing?'已配对并启用自动同步。请查看手机上的结果。':'已发送合并结果。');
   }catch{await busy();if(visible&&reviewing)syncNotice('同步中断，请核对本机记录后重试。')}
   finally{reviewing=pairing=false}
  };
  if(!pairing&&known&&!plan.conflicts.length&&!removed.length)return finish(cleanRows(plan.rows));
  reviewing=true;
  show(pairing?'确认手机配对':'核对同步内容',`<p>电脑 ${local.length} 条，手机 ${remote.length} 条。${pairing?'仅在你刚用自己的手机扫码后确认。':''}</p>${removed.length?`<p>确认后将同步删除</p><p>${removed.map(esc).join('、')}</p>`:''}<form id="confirmSync">${plan.conflicts.map(({a,b},i)=>`<fieldset><legend>选择保留的版本</legend>${[a,b].map((x,n)=>`<label style="overflow-wrap:anywhere"><input type="radio" style="width:auto;min-height:0" required name="pick${i}" value="${n}"> ${n?'手机':'电脑'} · ${esc(describeRow(x))}</label>`).join('')}</fieldset>`).join('')}<p id="syncError"></p><button class="primary">${pairing?'确认配对并同步':'确认合并'}</button></form>`);
  $('#confirmSync').onsubmit=e=>{
   e.preventDefault();const f=e.target,data=new FormData(f);
   try{
    const selected=plan.conflicts.map(({a,b},i)=>data.get('pick'+i)==='0'?a:b).flat().filter(Boolean);
    const merged=cleanRows([...plan.rows,...selected]);f.querySelector('button').disabled=true;finish(merged);
   }catch{$('#syncError').textContent='请检查子任务和长期目标是否一致。'}
  };
 }catch{await busy();if(pairing)syncNotice('数据校验失败，请检查清单。');pairing=reviewing=false}
});
