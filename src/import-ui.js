function storage(){
  const mine=mode==='mine';
  show('本机数据',`<p>正在使用${mine?'我的清单':'示例清单'}。两份清单分开保存。</p>
    <div class="actionRow">${button('switch',mine?'查看示例清单':'使用我的清单','',mine?'secondary':'primary')}${button('export','导出 JSON 备份','','secondary')}</div>
    ${mine?`${window.phone||window.desktopSync?`<div class="actionRow">${button('sync',window.phone?'与电脑同步':'与手机同步','shuffle','primary')}</div>`:''}<div class="importActions"><h3>导入到我的清单</h3><div class="actionRow">${button('importMd','导入 Markdown','','primary')}${button('importJson','从 JSON 恢复','','secondary')}</div><small>先预览，再确认。只添加新记录，保留已有内容。</small></div>`:''}
    <p class="dim">${window.appWindow?'数据保存在这台电脑的 Windows 用户目录中。':window.phone?'数据保存在这部手机中。':'数据保存在当前浏览器中。'}换设备前请导出备份。</p>`);
}
function chooseFile(mdFile){
  const input=document.createElement('input');input.type='file';input.accept=mdFile?'.md,.markdown,.txt':'.json';
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    try{
      if(file.size>4*1024*1024)throw Error('文件超过 4 MB，请分成小文件再试。');
      const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(dialog.open && mode==='mine')previewImport(raw,mdFile,file.name);
    }catch(err){show('无法导入',`<p>${esc(err instanceof SyntaxError?'文件不是有效的 JSON 备份。':err instanceof TypeError?'请将文件保存为 UTF-8 编码后再试。':err.message)}</p>${button('storage','返回数据设置')}`)}
  };
  input.click();
}
function previewImport(raw,mdFile,name){
  const initial=Number(today.slice(0,4));
  const parse=year=>mdFile?importTools.markdown(raw,year,today,items,id):importTools.backup(raw,items);
  let result=parse(initial);
  show('导入预览',`<p class="fileName">${esc(name)}</p>${mdFile?`<label class="yearChoice">缺少年份时使用<input id="year" type="number" min="1000" max="9999" value="${initial}"></label><p class="dim">按行识别，旧日未勾选的内容只记入时间线。无日期的内容放进「有空可以做」。改年份后会重新全选。</p>`:'<p class="dim">合并备份，编号相同的事项以本机为准。目标、子任务和进展一起恢复。</p>'}
    <div class="previewHint"><small id="importStats"></small>${mdFile?'<button id="selectAll" type="button" class="link">全不选</button>':''}</div>
    <div id="previewRows"></div><div class="foot">${button('storage','返回','','secondary')}<button type="button" id="applyImport" class="primary"></button></div>`);
  const apply=$('#applyImport'),container=$('#previewRows'),all=$('#selectAll');
  const labels={task:'待办',goal:'目标',event:'日程',due:'截止',idea:'点子'};
  let selected=[];
  function update(){
    const n=selected.filter(Boolean).length;
    apply.textContent=`导入 ${n} 条`;apply.disabled=!n||!storageOK;
    if(all){all.textContent=n===selected.length?'全不选':'全选';all.disabled=!selected.length}
  }
  function draw(){
    const {rows,skipped,invalid}=result;
    selected=rows.map(()=>true);
    $('#importStats').textContent=`可添加 ${rows.length} 条，跳过 ${skipped} 条重复记录`+(invalid?`，${invalid} 处日期或内容异常`:'');
    container.innerHTML=rows.map((x,i)=>`<label class="previewItem">${mdFile?`<input type="checkbox" checked data-index="${i}">`:''}<span><small>${esc(x.date||x.due||'无日期')} ${esc(x.time)} · ${x.done?'已完成':mdFile&&x.type==='event'?'历史记录':labels[x.type]}</small>${esc(x.text)}</span></label>`).join('')||'<p>没有可添加的内容。</p>';
    update();
  }
  if(mdFile){
    const year=$('#year');
    year.oninput=()=>{if(!year.value||!year.validity.valid){apply.disabled=true;all.disabled=true;container.innerHTML='';$('#importStats').textContent='请输入四位年份';return}result=parse(year.value);draw()};
    container.onchange=e=>{selected[Number(e.target.dataset.index)]=e.target.checked;update()};
    all.onclick=()=>{const check=!selected.every(Boolean);selected.fill(check);container.querySelectorAll('input').forEach(c=>c.checked=check);update()};
  }
  apply.onclick=()=>{
    const additions=result.rows.filter((_,i)=>selected[i]);
    if(!additions.length||mode!=='mine'||!storageOK)return;
    const next=items.concat(additions),previous=items;
    if(!write(key(),JSON.stringify(next))){dialog.close();toast();return}
    dialog.close();items=next;screen=additions.every(x=>x.date&&x.date<today)?'history':additions.every(x=>!x.date)?'goal':'day';oldSearch='';render();
    toast(`已导入 ${additions.length} 条`,()=>{if(write(key(),JSON.stringify(previous)))items=previous;render()});
  };
  draw();
}
