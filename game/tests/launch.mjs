// Test a packaged application. Always use a fresh, private home directory.
// The Linux sandbox flags are restricted to this Xvfb test harness.
import {_electron as electron} from 'playwright'
import path from 'node:path'
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import {repo,product} from '../build/prepare.mjs'

const base=path.resolve(repo,'work','checks')
fs.mkdirSync(base,{recursive:true})
export const newHome=()=>fs.mkdtempSync(path.join(base,'profile-'))
export const userFile=home=>path.join(home,'Crown and Cinder','journey.json')
export function seed(home,data){
  fs.mkdirSync(path.dirname(userFile(home)),{recursive:true})
  fs.writeFileSync(userFile(home),JSON.stringify(data))
}
export const read=home=>JSON.parse(fs.readFileSync(userFile(home),'utf8'))
const win=process.platform==='win32'
export async function launch(home=newHome(),gl=false){
  const executablePath=path.join(repo,'dist','game-'+process.platform,win?product+'.exe':'crown-and-cinder')
  const app=await electron.launch({executablePath,
    args:[...(win?[]:['--no-sandbox','--disable-dev-shm-usage']),...(gl?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl','--disable-gpu'])],
    env:{...process.env,APPDATA:home,XDG_CONFIG_HOME:home,HOME:home},timeout:35000})
  try{
    const errors=[],requests=[]
    const page=await app.firstWindow({timeout:30000})
    page.on('pageerror',err=>{errors.push(err.message);console.error('Page',err.message)})
    page.on('console',msg=>{
      if(msg.type()==='error'){errors.push(msg.text());console.error('Console',msg.text().slice(0,260))}
      else if(msg.type()==='warning')console.log(msg.text().slice(0,150))
    })
    page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())})
    page.setDefaultTimeout(gl?60000:15000)
    const control=(action,value)=>page.locator(`[data-action="${action}"]`+(value==null?'':`[data-value="${value}"]`)).filter({visible:true})
    const click=(action,value)=>control(action,value).first().click()
    const shot=name=>page.screenshot({path:path.join(base,name+'.png'),animations:'disabled',timeout:60000})
    const square=sq=>page.locator('[data-square='+sq+']')
    const move=async lan=>{
      await square(lan.slice(0,2)).click()
      await square(lan.slice(2,4)).click()
      if(lan.length===5)await click('promote',lan)
    }
    const dimensions=async(width,height)=>{
      const window=await app.browserWindow(page)
      await window.evaluate((w,size)=>w.setContentSize(...size),[width,height])
      await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height])
    }
    const wait=selector=>page.locator(selector).first().waitFor()
    const verify=()=>{
      assert.deepEqual(requests,[],'The game never needs an HTTP request')
      assert.deepEqual(errors,[],'No renderer errors')
    }
    await page.locator('.welcome').waitFor()
    const profileDir=await app.evaluate(({app})=>app.getPath('userData'))
    assert.equal(profileDir,path.dirname(userFile(home)))
    return {app,page,click,control,move,square,wait,shot,home,dimensions,verify,errors}
  }catch(e){await app.close();throw e}
}
