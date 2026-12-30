const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('cinder',Object.freeze({
  load:()=>ipcRenderer.invoke('journey:load'),
  // The call completes before a window can close, even immediately after a move.
  persist:value=>ipcRenderer.sendSync('journey:store',value),
  search:value=>ipcRenderer.invoke('chess:search',value),
  score:track=>ipcRenderer.invoke('score:read',track),
  export:(kind,text)=>ipcRenderer.invoke('journey:export',kind,text),
  open:target=>ipcRenderer.invoke('help:open',target),
  fullscreen:()=>ipcRenderer.invoke('window:fullscreen'),
  quit:()=>ipcRenderer.send('window:quit')
}))
