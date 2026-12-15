const {app,BrowserWindow,ipcMain}=require('electron'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve('release/v030/win-unpacked/resources/app.asar');
app.setPath('userData',fs.mkdtempSync(path.join(app.getPath('temp'),'richang-test-')));
const lan=require(path.join(root,'sync.cjs'));
let session;
ipcMain.handle('exchange',(e,action,v)=>{
 if(action==='addresses')return [{ip:'127.0.0.1',name:'Test'}];
 if(action==='listen'){session=lan.listen(v,json=>e.sender.send('incoming',json),true);return session.ready}
 if(action==='reply')return session.reply(v);session?.stop();
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:380,height:800,useContentSize:true,webPreferences:{preload:path.join(root,'preload.cjs')}});
 const wc=win.webContents,run=s=>wc.executeJavaScript(s);
 wc.on('console-message',(_,d)=>{if(d.level==='error')console.log(d.message)});
 await win.loadFile(path.join(root,'日常.html'));
 console.log(await run(`[innerWidth,document.body.scrollWidth,document.querySelector('nav').innerText]`));
 await run(`document.querySelector('[data-act=new]').click();document.querySelector('textarea').value='测试记录';document.querySelector('#editor').requestSubmit()`);
 await wc.reload();await new Promise(r=>wc.once('did-finish-load',r));
 assert.equal(await run(`items[0].text`),'测试记录');
 await run(`document.querySelector('.mobile[data-act=storage]').click();document.querySelector('[data-act=sync]').click()`);await wait(150);
 await run(`document.querySelector('#listen').click()`);await wait(200);
 const code=await run(`document.querySelector('code').textContent.replaceAll(' ','')`);
 const payload=JSON.stringify({last:null,rows:[{id:'abc',text:'手机事项',time:'',date:'',type:'idea',done:false}]});
 const java=require('node:util').promisify(require('node:child_process').execFile);
 const out=fs.mkdtempSync(path.join(app.getPath('temp'),'richang-java-'));
 await java('javac',['-encoding','UTF-8','-d',out,'android/Exchange.java','tests/Loopback.java']);
 const response=java('java',['-Dstdout.encoding=UTF-8','-cp',out,'com.annian.richang.Loopback',code,payload],{timeout:6000});
 await wait(1000);console.log(await run(`document.querySelector('#panel').innerText`));
 await run(`document.querySelector('#confirmSync').requestSubmit()`);
 const reply=JSON.parse((await response).stdout);assert.equal(reply.rows.length,2);assert.equal(await run('items.length'),2);
 console.log('Packaged UI + isolated persistence + pairing + Java confirmation passed');app.quit();
}).catch(e=>{console.error(e);app.exit(1)});
