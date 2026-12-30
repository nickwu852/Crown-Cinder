const {app,BrowserWindow,ipcMain,dialog,Menu,shell,session,screen}=require('electron')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {NativeEngine}=require('./engine.cjs')
const {Profile}=require('./storage.cjs')

app.setName('Crown & Cinder')
app.setAppUserModelId('com.crownandcinder.chess')
const profilePath=path.join(app.getPath('appData'),'Crown and Cinder')
app.setPath('userData',profilePath)
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')

const engineDir=path.join(process.resourcesPath,'stockfish')
const executable=process.platform==='win32'?'stockfish-windows-x86-64-universal.exe':'stockfish-linux-x86-64-universal'
const gameFile=path.join(__dirname,'index.html')
const url=pathToFileURL(gameFile).href
let main,engine,profile,initial
const own=e=>Boolean(main && !main.isDestroyed() && e.senderFrame===main.webContents.mainFrame && e.senderFrame.url===url)
function register(name,fn){
  ipcMain.handle(name,(event,...args)=>{
    if(!own(event))throw Error('Unknown game window')
    return fn(...args)
  })
}
function controls(){
  register('journey:load',()=>({data:initial,recovered:profile.recovered}))
  ipcMain.on('journey:store',(event,data)=>{
    if(!own(event)){event.returnValue=false;return}
    try{profile.write(data);initial=data;event.returnValue=true}
    catch{event.returnValue=false}
  })
  register('chess:search',spec=>engine.search(spec))
  // Permit only packaged game audio. Keep the renderer's network policy closed.
  register('score:read',async track=>{
    if(!['wood','citadel','stars','ash','library','win','draw','loss'].includes(track))
      throw Error('Unknown track')
    const buffer=await fs.promises.readFile(path.join(__dirname,'score',track+'.ogg'))
    return buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)
  })
  register('journey:export',async(kind,text)=>{
    if(!['pgn','backup'].includes(kind)||typeof text!=='string')return false
    const pgn=kind==='pgn'
    const ext=pgn?'pgn':'json'
    const date=new Date().toISOString().slice(0,10)
    const {filePath,canceled}=await dialog.showSaveDialog(main,{
      title:pgn?'Save chess game':'Export local backup',
      defaultPath:'Crown-and-Cinder-'+date+'.'+ext,
      filters:[{name:pgn?'Chess game (PGN)':'Journey backup',extensions:[ext]}]
    })
    if(canceled||!filePath)return false
    if(!filePath.toLowerCase().endsWith('.'+ext))throw Error('Unexpected file extension')
    fs.writeFileSync(filePath,text,'utf8')
    return true
  })
  register('help:open',async target=>{
    const local={authors:'AUTHORS',license:'Copying.txt',source:'src',folder:'',credits:'Top CPU Contributors.txt'}
    if(Object.hasOwn(local,target)){
      const err=await shell.openPath(path.join(engineDir,local[target]))
      if(err)throw Error('Could not open the requested file')
    }else if(target==='profile')await shell.openPath(profilePath)
    else if(target==='notices')await shell.openPath(path.join(__dirname,'Notices.txt'))
    else if(target==='stockfish')await shell.openExternal('https://stockfishchess.org/')
    else if(target==='fishtest')await shell.openExternal('https://stockfishchess.org/get-involved/#fishtest')
    else throw Error('Unknown help page')
  })
  register('window:fullscreen',()=>main.setFullScreen(!main.isFullScreen()))
  ipcMain.on('window:quit',e=>{if(own(e))main.close()})
}
function open(){
  Menu.setApplicationMenu(null)
  const ses=session.defaultSession
  ses.setPermissionRequestHandler((_,__,cb)=>cb(false))
  ses.setPermissionCheckHandler(()=>false)
  ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_,cb)=>cb({cancel:true}))
  const area=screen.getPrimaryDisplay().workAreaSize
  main=new BrowserWindow({
    width:Math.min(1460,area.width),height:Math.min(930,area.height),
    minWidth:Math.min(900,area.width),minHeight:Math.min(565,area.height),
    center:true,show:false,autoHideMenuBar:true,
    title:'Crown & Cinder',backgroundColor:'#000000',icon:path.join(__dirname,'icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,
      sandbox:true,webSecurity:true,webviewTag:false,devTools:false,spellcheck:false}
  })
  main.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  main.webContents.on('will-navigate',e=>e.preventDefault())
  main.webContents.on('will-attach-webview',e=>e.preventDefault())
  main.webContents.on('before-input-event',(event,key)=>{
    if(key.type!=='keyDown')return
    if(key.key==='F11'){event.preventDefault();main.setFullScreen(!main.isFullScreen())}
    if(key.key==='F5'||((key.control||key.meta)&&key.key.toLowerCase()==='r'))event.preventDefault()
  })
  function fit(){
    if(!main||main.isMinimized())return
    const [w,h]=main.getContentSize()
    if(w>0&&h>0)main.webContents.setZoomFactor(Math.min(1,w/960,h/640))
  }
  main.on('resize',fit)
  main.once('ready-to-show',()=>{fit();main.show()})
  main.on('closed',()=>{main=null})
  main.loadFile(gameFile)
}
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',()=>{if(main){if(main.isMinimized())main.restore();main.focus()}})
  app.whenReady().then(()=>{
    profile=new Profile(profilePath)
    initial=profile.load()
    engine=new NativeEngine(path.join(engineDir,executable))
    controls()
    open()
  }).catch(err=>{dialog.showErrorBox('Could not open Crown & Cinder',err.message+'\n\n'+profilePath);app.quit()})
}
app.on('window-all-closed',()=>app.quit())
app.on('before-quit',()=>engine?.close())
