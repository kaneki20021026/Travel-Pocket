const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {execFileSync} = require('node:child_process');
const playwright = require('playwright');
const {root,baseline,original,urls} = require('./verify-structure.cjs');
const oldSW=execFileSync('git',['show',`${baseline}:sw.js`],{cwd:root}).toString();
let version='old',networkDown=false,failAsset=false,futureHTML=false;
const counts={};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://local');counts[u.pathname]=(counts[u.pathname]||0)+1;
  if(networkDown){req.socket.destroy();return;}
  const match=u.pathname.match(/^\/(upgrade|failure|clean)\/(.*)$/);
  if(!match){res.writeHead(404);res.end();return;}
  const scope=match[1],file=match[2]||'index.html',old=scope==='upgrade'&&version==='old';
  if(scope==='failure'&&failAsset&&file==='assets/js/app.js'){res.writeHead(503);res.end();return;}
  let body;
  if(old&&file==='index.html')body=original;
  else if(old&&file==='sw.js')body=oldSW;
  else if(fs.existsSync(path.join(root,file)))body=fs.readFileSync(path.join(root,file));
  else{res.writeHead(404);res.end();return;}
  if(futureHTML&&file==='index.html')body=body.toString().replace(/\?v=[a-f0-9]+/g,'?v=future-version');
  res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'image/png','Cache-Control':'no-store'});res.end(body);
});
const all=[];
const report=(name)=>{all.push(name);console.log('PASS:',name);};
async function waitController(p){await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);await p.evaluate(()=>navigator.serviceWorker.ready);}
async function update(p){await p.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
  await reg.update();await changed;
});}
async function run(browser,engine,origin){
  version='old';networkDown=false;futureHTML=false;
  // WebKit's offline emulation rejects even SW navigations in the baseline.
  // Its network failure cases use the real server socket failure instead.
  const setOffline=(ctx,value)=>engine==='webkit'?Promise.resolve():ctx.setOffline(value);
  const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Hong_Kong'});
  await context.addInitScript(()=>{localStorage.setItem('tp-location-prompted','1');localStorage.setItem('tp-auto-location','0');});
  let p=await context.newPage();await p.goto(origin+'/upgrade/');await waitController(p);
  await p.evaluate(async()=>{
    data.hotel={name:'保留酒店',address:'札幌',url:''};persist();
    localStorage.setItem('tp-aerodatabox-key','test-placeholder-not-a-real-key');
    localStorage.setItem('cheap-theme-v1',JSON.stringify({id:'pink',shade:60,glassControlsV2:true,material:{mode:'outline'}}));
    await localReceipt('put',{id:'keep',date:'2026-12-05T12:00:00Z',shop:'保留收據',amount:123,blob:new Blob(['receipt-byte-fixture'],{type:'image/png'})});
    const s=tpCdDefault();s.assets=[{id:'gif-fixture',name:'keep.gif',blob:new Blob(['GIF89a-fixture'],{type:'image/gif'})}];await tpCdStore(true,s);
  });
  const stored=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
  networkDown=true;await setOffline(context,true);await p.close();p=await context.newPage();await p.goto(origin+'/upgrade/index.html');
  assert.equal(await p.evaluate(()=>data.hotel.name),'保留酒店');
  report(`${engine}: baseline worker offline cold-page navigation`);
  networkDown=false;await setOffline(context,false);version='new';await update(p);await p.goto(origin+'/upgrade/');await waitController(p);
  const cached=await p.evaluate(async()=>{const key=(await caches.keys()).find(k=>k.includes('/upgrade/')&&k.includes(':split-v1:'));return (await (await caches.open(key)).keys()).map(r=>r.url);});
  assert.equal(cached.length,5);for(const url of urls)assert(cached.includes(new URL(url,origin+'/upgrade/').href));
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),stored);
  const bytes=await p.evaluate(async()=>({receipt:await (await localReceipt('getAll'))[0].blob.text(),gif:await (await tpCdStore(false)).assets[0].blob.text()}));
  assert.deepEqual(bytes,{receipt:'receipt-byte-fixture',gif:'GIF89a-fixture'});
  report(`${engine}: existing worker upgraded; all 5 shell resources cached; all localStorage keys and receipt/GIF bytes retained`);
  networkDown=true;await setOffline(context,true);await p.close();p=await context.newPage();await p.goto(origin+'/upgrade/?offline=1');
  await p.waitForFunction(()=>document.querySelectorAll('#nav button').length===5);
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.nav')).position),'fixed');
  assert.equal(await p.evaluate(()=>data.hotel.name),'保留酒店');
  await p.click('#nav [data-page="links"]');await p.click('#nav [data-page="trip"]');
  await p.evaluate(()=>{data.hotel.name='離線修改';persist();});await p.reload();assert.equal(await p.evaluate(()=>data.hotel.name),'離線修改');
  report(`${engine}: split shell offline cold-page navigation, query URL, tab interaction, write/reload`);
  networkDown=false;await setOffline(context,false);
  // An old worker must not replace its offline HTML with a future asset manifest.
  futureHTML=true;await p.goto(origin+'/upgrade/');futureHTML=false;
  const retained=await p.evaluate(async()=>{const key=(await caches.keys()).find(k=>k.includes('/upgrade/')&&k.includes(':split-v1:'));return (await (await caches.open(key)).match(new URL('./index.html',location.href).href)).text();});
  assert(!retained.includes('future-version'));
  report(`${engine}: newer HTML with a different manifest does not corrupt the installed offline shell`);
  version='old';await update(p);await p.goto(origin+'/upgrade/');networkDown=true;await setOffline(context,true);await p.reload();
  assert.equal(await p.evaluate(()=>data.hotel.name),'離線修改');assert.equal(await p.locator('script[src]').count(),0);
  assert.equal(await p.evaluate(async()=>await (await localReceipt('getAll'))[0].blob.text()),'receipt-byte-fixture');
  report(`${engine}: rollback to original HTML/worker, then offline reload, preserves user data`);
  networkDown=false;await setOffline(context,false);await context.close();
  const clean=await browser.newContext();p=await clean.newPage();await p.goto(origin+'/clean/');await waitController(p);
  await setOffline(clean,true);networkDown=true;await p.close();p=await clean.newPage();await p.goto(origin+'/clean/index.html');assert.equal(await p.locator('#nav button').count(),5);
  report(`${engine}: first install followed by offline cold-page load`);networkDown=false;await setOffline(clean,false);await clean.close();
  const failure=await browser.newContext();p=await failure.newPage();failAsset=true;await p.goto(origin+'/failure/');
  const failed=await p.evaluate(async()=>{
    const reg=await navigator.serviceWorker.register('./sw.js');
    const worker=reg.installing||reg.waiting||reg.active;
    if(worker.state!=='redundant')await new Promise(resolve=>worker.addEventListener('statechange',()=>{if(worker.state==='redundant'||worker.state==='activated')resolve();}));
    return {state:worker.state,controller:!!navigator.serviceWorker.controller,entries:await Promise.all((await caches.keys()).filter(k=>k.includes('/failure/')).map(async k=>(await (await caches.open(k)).keys()).length))};
  });
  assert.equal(failed.state,'redundant');assert.equal(failed.controller,false);assert(failed.entries.every(n=>n===0));
  report(`${engine}: missing JS rejects installation without activating or caching a partial shell`);
  failAsset=false;await p.reload();await waitController(p);await failure.close();
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
for(const engine of (process.env.BROWSERS||'chromium,firefox,webkit').split(',')){
 const browser=await require('./browser-launch.cjs')(engine);try{await run(browser,engine,origin);}finally{await browser.close();}
}
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/offline-results.json'),JSON.stringify(all,null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>server.close());
