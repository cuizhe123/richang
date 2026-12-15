const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const tmp=fs.mkdtempSync(path.join(app.getPath('temp'),'richang-qr-'));
const root=path.resolve('release/v040/win-unpacked/resources/app.asar');
const run=require('node:util').promisify(require('node:child_process').execFile);
const jar=path.join(process.env.RICHANG_SDK||'F:/RichangSDK','core.jar');
app.commandLine.appendSwitch('user-data-dir',tmp);app.setPath('userData',tmp);
const lan=require(path.join(root,'sync.cjs')),listen=lan.listen;
lan.addresses=()=>[{name:'Test',ip:'127.0.0.1'}];
lan.listen=(host,notify,_,secret)=>listen(host,notify,true,secret);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const until=async fn=>{for(let i=0;i<100;i++){if(await fn())return;await pause(75)}throw Error('timeout '+fn)};
app.on('browser-window-created',(_,win)=>win.removeAllListeners('ready-to-show'));
require(path.join(root,'main.cjs'));
app.whenReady().then(async()=>{
 const win=BrowserWindow.getAllWindows()[0];win.removeAllListeners('ready-to-show');
 const dw=s=>win.webContents.executeJavaScript(s);
 await run('javac',['-encoding','UTF-8','-cp',jar,'-d',tmp,'android/Exchange.java','tests/Loopback.java','tests/ScanTest.java']);
 await until(()=>dw('!!document.querySelector(".dockSettings")'));
 await dw(`document.querySelector('.dockSettings').click();document.querySelector('[data-act=sync]').click()`);
 await until(()=>dw(`!!document.querySelector('#qrBox img')`));
 const url=await dw(`document.querySelector('#qrBox img').src`);
 const img=path.join(tmp,'qr.gif');fs.writeFileSync(img,Buffer.from(url.split(',')[1],'base64'));
 const java=async (name,...args)=>(await run('java',['-Dstdout.encoding=UTF-8','-cp',tmp+';'+jar,'com.annian.richang.'+name,...args],{timeout:12000})).stdout;
 const qr=await java('ScanTest',img);assert.ok(/^richang4:127\.0\.0\.1:[a-f0-9]{64}$/.test(qr));
 console.log('QR decoded after 90 degree rotation');
 const phoneWin=new BrowserWindow({show:false,width:360,height:760,useContentSize:true,webPreferences:{partition:'phone'}});
 const page=path.join(tmp,'index.html');
 await run('python',['-c',`import zipfile,sys;open(sys.argv[1],'wb').write(zipfile.ZipFile('release/日常-0.4.0-Android.apk').read('assets/index.html'))`,page]);
 await phoneWin.loadFile(page);const mobile=s=>phoneWin.webContents.executeJavaScript(s);
 await mobile(`window.phone={paired:()=>!!window.saved,remember:(h,k)=>window.saved=k,send:(...args)=>window.packet=args};storage();startSync();acceptPair('${qr}')`);
 async function roundtrip(confirm,edit){
  const [secret,body,token]=await mobile(`[packet[1]||saved,packet[2],packet[3]]`);
  const response=java('Loopback',secret,body);
  if(confirm){await until(()=>dw(`!!document.querySelector('dialog[open] #confirmSync')`));await dw(`document.querySelector('#confirmSync').requestSubmit()`)}
  if(edit)await edit();
  const raw=await response;
  await mobile(`receiveSync('${token}',${JSON.stringify(raw)})`);
 }
 await roundtrip(true);assert.ok(await mobile('phone.paired()'));await pause(250);
 await dw(`dialog.close();applySync([newItem('测试桌面','task',today)])`);
 await mobile(`dialog.close();applySync([newItem('手机日程','task',today)])`);
 await pause(100);await mobile(`sendPhone(false)`);await roundtrip(false);
 assert.equal(await dw('items.length'),2);assert.equal(await mobile('items.length'),2);
 console.log('First pairing and subsequent approval-free merge OK');
 await mobile('sendPhone(false)');await roundtrip(false,()=>mobile(`items[0].text='编辑中'`));
 assert.equal(await mobile('items[0].text'),'编辑中');
 await dw(`desktopSync.request('forget')`);assert.equal(fs.existsSync(path.join(tmp,'lan-device.bin')),false);
 console.log('In-flight edit preserved, unpair OK');app.quit();
}).catch(e=>{console.error(e.message.slice(0,150));app.exit(1)});
