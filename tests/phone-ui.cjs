const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const tmp=fs.mkdtempSync(path.join(app.getPath('temp'),'richang-phone-'));
app.setPath('userData',tmp);
app.whenReady().then(async()=>{
 const page=path.join(tmp,'index.html');
 require('node:child_process').execFileSync('python',['-c',`import zipfile,sys;open(sys.argv[1],'wb').write(zipfile.ZipFile('release/日常-0.3.0-Android.apk').read('assets/index.html'))`,page]);
 const w=new BrowserWindow({show:false,width:360,height:740,useContentSize:true});const wc=w.webContents;
 const run=s=>wc.executeJavaScript(s);await w.loadFile(page);
 await run(`window.phone={send:(...args)=>window.packet=args};document.querySelector('.mobile[data-act=storage]').click();document.querySelector('[data-act=sync]').click();const f=document.querySelector('#pair');f.elements.host.value='192.168.1.2';f.elements.code.value='ABCD 1234 ABCD 1234 ABCD';f.requestSubmit()`);
 assert.equal(await run('packet[1]'),'abcd1234abcd1234abcd');
 await run(`receiveSync(packet[3],JSON.stringify({desktop:'d1',rows:[newItem('来自电脑','task',today)]}));dialog.close()`);
 await w.loadFile(page);assert.equal(await run('items[0].text'),'来自电脑');assert.equal(await run('JSON.parse(read(syncKey)).desktop'),'d1');
 console.log('APK HTML verified at 360px, mock Java bridge, sync response and reload passed');app.quit();
}).catch(e=>{console.error(e);app.exit(1)});
