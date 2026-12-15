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
