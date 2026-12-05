const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const playwright = require('playwright');
module.exports = async function launch(engine) {
  const opts={headless:true};
  if(engine==='chromium'&&process.env.CHROMIUM_EXECUTABLE_PATH){
    opts.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
    opts.args=['--no-sandbox','--disable-dev-shm-usage'];
  }
  const browser=await playwright[engine].launch(opts);
  if(engine==='webkit'){
    // Linux WebKit's ephemeral profiles cannot persist Blob records in this
    // runner. Isolated, temporary persistent profiles exercise real IndexedDB.
    const profiles=[],contexts=[],close=browser.close.bind(browser);
    browser.newContext=async contextOptions=>{
      const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cheap-webkit-'));profiles.push(dir);
      const context=await playwright.webkit.launchPersistentContext(dir,{...opts,...contextOptions});
      contexts.push(context);return context;
    };
    browser.close=async()=>{for(const c of contexts)await c.close();await close();for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});};
  }
  return browser;
};
