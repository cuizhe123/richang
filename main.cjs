const {app,BrowserWindow,ipcMain}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
// Keep the same profile as the original directory build, including after an EXE upgrade.
const profile=app.commandLine.getSwitchValue('user-data-dir')||path.join(app.getPath('appData'),'richang-desktop');
fs.mkdirSync(profile,{recursive:true});
app.setPath('userData',profile);
let win;
function createWindow(){
  win=new BrowserWindow({
    width:1220,height:820,minWidth:900,minHeight:620,
    title:'日常',backgroundColor:'#f7f5ee',
    frame:false,autoHideMenuBar:true,show:false,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}
  });
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.once('ready-to-show',()=>win.show());
  win.loadFile(path.join(__dirname,'日常.html'));
  win.on('closed',()=>{win=null});
}
if(!app.requestSingleInstanceLock())app.quit();
else {
  app.on('second-instance',()=>{if(!win)return;if(win.isMinimized())win.restore();win.show();win.focus()});
  app.whenReady().then(()=>{app.setAppUserModelId('com.annian.richang');createWindow()});
  app.on('window-all-closed',()=>app.quit());
  ipcMain.on('window-action',(e,action)=>{
    if(!win||e.sender!==win.webContents)return;
    if(action==='minimize')win.minimize();
    else if(action==='maximize')win.isMaximized()?win.unmaximize():win.maximize();
    else if(action==='close')win.close();
  });
}
const lan=require('./sync.cjs');
const {safeStorage}=require('electron');
const qr=require('qrcode-generator');
const pairFile=path.join(profile,'lan-device.bin');
let active,paired,host,proposed,waiting=false;
function sendData(data){if(win&&!win.isDestroyed())win.webContents.send('incoming',data)}
function closeLan(){active?.stop();active=null;host=null;waiting=false;proposed=null}
function readPair(){
 if(!fs.existsSync(pairFile))return null;
 return JSON.parse(safeStorage.decryptString(fs.readFileSync(pairFile)));
}
async function enable(){
 if(proposed||waiting||!paired)return;
 const list=lan.addresses(),ip=list.find(a=>a.name===paired.name)?.ip;
 if(active&&ip===host)return;
 closeLan();if(!ip)return;
 host=ip;
 const server=lan.listen(ip,data=>{
   if(active!==server)return;
   waiting=!!data;sendData(data);
 },false,paired.secret);
 active=server;
 try{await server.ready}catch{if(active===server)closeLan()}
}
app.whenReady().then(()=>{
 try{paired=readPair()}catch{paired=null}
 enable();setInterval(enable,10000).unref();
});
ipcMain.handle('exchange',async(e,action,value)=>{
 if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('窗口不可用');
 if(action==='addresses')return lan.addresses();
 if(action==='status')return {paired:!!paired,online:!!host};
 if(action==='forget'){
   closeLan();paired=null;fs.rmSync(pairFile,{force:true});return;
 }
 if(action==='stop'){closeLan();return enable()}
 if(action==='reply'){
   if(!waiting||!active)throw Error('连接已关闭');
   const reply=JSON.parse(value);
   if(proposed&&reply.rows){
     const next={name:proposed.name,secret:require('node:crypto').randomBytes(32).toString('hex')};
     fs.writeFileSync(pairFile+'.new',safeStorage.encryptString(JSON.stringify(next)));
     fs.renameSync(pairFile+'.new',pairFile);paired=next;reply.secret=next.secret;
   }
   active.reply(JSON.stringify(reply));waiting=false;
   if(proposed){closeLan();await enable()}
   return;
 }
 if(action==='listen'){
   const address=lan.addresses().find(a=>a.ip===value);if(!address)throw Error('地址已变化');
   closeLan();proposed=address;
   const server=lan.listen(value,data=>{
     if(active!==server)return;
     waiting=!!data;sendData(data);if(!data){closeLan();enable()}
   });active=server;
   const code=await server.ready;
   const image=qr(0,'M');image.addData(`richang4:${value}:${code}`);image.make();
   return image.createDataURL(6,24);
 }
});
app.on('before-quit',closeLan);
