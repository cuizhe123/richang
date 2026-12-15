const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('appWindow',Object.freeze({
  minimize:()=>ipcRenderer.send('window-action','minimize'),
  maximize:()=>ipcRenderer.send('window-action','maximize'),
  close:()=>ipcRenderer.send('window-action','close')
}));
contextBridge.exposeInMainWorld('desktopSync',{
 request:(action,value)=>ipcRenderer.invoke('exchange',action,value),
 receive:cb=>ipcRenderer.on('incoming',(_,data)=>cb(data))
});
