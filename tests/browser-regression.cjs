/* Run with npm ci; npx playwright install; npm test.
 * Optional: BROWSERS=chromium,firefox,webkit CHROMIUM_EXECUTABLE_PATH=/path/to/chromium
 * Fixtures and external responses are synthetic; no personal data or live API keys are used.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {execFileSync} = require('node:child_process');
const {PNG} = require('pngjs');
const playwright = require('playwright');
const {root, baseline, original, urls} = require('./verify-structure.cjs');
const output = path.join(root, 'test-results');
fs.mkdirSync(output, {recursive:true});
const originalSW = execFileSync('git', ['show', `${baseline}:sw.js`], {cwd:root}).toString();
const NOW = Date.parse('2026-12-05T12:00:00Z');
const png = new PNG({width:32,height:32});png.data.fill(255);
const imageBytes = PNG.sync.write(png);
const fixture = {
  days:[{date:'2027-01-09',name:'北海道',stops:[
    {id:'s1',time:'09:30',name:'札幌站',type:'station',note:'交通',url:''},
    {id:'s2',time:'09:30',name:'早餐',type:'food',note:'',url:''},
    {id:'s3',time:'09:30',name:'公園',type:'spot',note:'散步',url:''}
  ]},{date:'2027-01-10',name:'小樽',stops:[]}],
  favs:[{name:'日本氣象廳',url:'https://www.jma.go.jp/bosai/',note:'天氣'}],
  hotel:{name:'測試酒店',address:'札幌',url:''},
  travelTickets:[{id:'ticket-1',name:'測試車票',type:'交通',note:'票券備註',image:'data:image/png;base64,'+imageBytes.toString('base64')}],
  travelChecklist:{categories:['行李','出發前'],tasks:[{id:'task-1',category:'行李',text:'護照',done:false},{id:'task-2',category:'行李',text:'充電器',done:false}]}
};
const weatherFixture={current:{temperature_2m:2,wind_speed_10m:6,precipitation:0,weather_code:3},daily:{time:Array.from({length:10},(_,i)=>'2026-12-'+String(i+5).padStart(2,'0')),weather_code:Array(10).fill(3),temperature_2m_max:Array(10).fill(4),temperature_2m_min:Array(10).fill(-2),precipitation_probability_max:Array(10).fill(20),uv_index_max:Array(10).fill(2)},rain:false,rainChance:20};
let upgradeVersion='old', failAsset=false, offlineServer=false;
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://local');
  if(offlineServer){req.socket.destroy();return;}
  const match=u.pathname.match(/^\/(baseline|candidate|upgrade|failure)(?:\/(.*))?$/);
  if(!match){res.writeHead(404);res.end();return;}
  const kind=match[1],file=match[2]||'index.html';
  const old=kind==='baseline'||kind==='upgrade'&&upgradeVersion==='old';
  if(kind==='failure'&&failAsset&&file==='assets/js/app.js'){res.writeHead(503);res.end('unavailable');return;}
  let body;
  if(old&&file==='index.html')body=original;
  else if(old&&file==='sw.js')body=originalSW;
  else {const target=path.resolve(root,file);if(!target.startsWith(root+path.sep)||!fs.existsSync(target)){res.writeHead(404);res.end();return;}body=fs.readFileSync(target);}
  const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'image/png';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);
});
const results={baseline,engines:{},visualComparisons:0,tests:[]};
function record(name){results.tests.push(name);console.log('PASS:',name);}
const launch=require('./browser-launch.cjs');
async function seed(context){
  await context.addInitScript(({fixture,weatherFixture,NOW})=>{
    if(!localStorage.getItem('test-seeded')){
      localStorage.setItem('test-seeded','1');localStorage.setItem('tp-data-v1',JSON.stringify(fixture));
      localStorage.setItem('tp-location-prompted','1');localStorage.setItem('tp-auto-location','0');
      localStorage.setItem('tp-weather-cache-v1',JSON.stringify({weather:weatherFixture,at:NOW,point:{lat:43.06,lng:141.35},name:'札幌'}));
      localStorage.setItem('tp-weather-place-v1',JSON.stringify({lat:43.06,lng:141.35,name:'札幌'}));
      localStorage.setItem('travelPocketJpyHkdRateV1',JSON.stringify({rate:0.05,date:'2026-12-05'}));
    }
  },{fixture,weatherFixture,NOW});
}
async function mockExternal(context){
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/png',body:imageBytes});
    if(route.request().resourceType()==='document')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="background:#e5ece9">Map fixture</body>'});
    if(u.hostname==='open.er-api.com')return route.fulfill({json:{rates:{HKD:.05},time_last_update_utc:'Sat, 05 Dec 2026 00:00:00 GMT'}});
    if(u.hostname==='api.open-meteo.com')return route.fulfill({json:{...weatherFixture,hourly:{precipitation_probability:[20,20]}}});
    if(u.hostname.includes('rapidapi'))return route.fulfill({json:[{number:'CX 584',status:'Expected',departure:{airport:{iata:'HKG'},scheduledTime:{utc:'2027-01-09 02:25Z',local:'2027-01-09 10:25+08:00'},gate:'12'},arrival:{airport:{iata:'CTS'}}}]});
    return route.fulfill({json:{}});
  });
}
async function ready(p,url){await p.clock.setFixedTime(new Date(NOW));await p.goto(url);await p.waitForFunction(()=>document.querySelectorAll('#nav button').length===5&&typeof tpHomeCdState!=='undefined'&&tpHomeCdState!==null);}
async function settle(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.waitForTimeout(380);}
async function setupVisual(p){await p.evaluate(async({b64})=>{
  loc={lat:43.06,lng:141.35};placeName='札幌';
  await localReceipt('put',{id:'receipt-fixture',date:'2026-12-05T10:00:00Z',shop:'測試商店',note:'測試備註',amount:1500,blob:new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'})});
  render();
},{b64:imageBytes.toString('base64')});}
async function compareVisual(engine,pages,label){
  // Refresh the 30-second flight status timer in both pages before comparing.
  await Promise.all(pages.map(p=>p.evaluate(()=>tpFlightSyncSettings())));
  await Promise.all(pages.map(settle));
  const imgs=await Promise.all(pages.map(p=>p.screenshot({fullPage:true,animations:'disabled'})));
  const decoded=imgs.map(x=>PNG.sync.read(x));
  const layouts=await Promise.all(pages.map(p=>p.evaluate(()=>[...document.querySelectorAll('#screen *,#nav *,#overlay *')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,id:e.id,box:[r.x,r.y,r.width,r.height].map(n=>Math.round(n*1000)/1000),style:[s.color,s.backgroundColor,s.backgroundImage,s.font,s.border,s.borderRadius,s.boxShadow,s.opacity,s.transform]};}))));
  assert.deepEqual(layouts[1],layouts[0],`${engine}: exact computed layout/style ${label}`);
  let maxDelta=0,differentChannels=0;
  if(decoded[0].data.length===decoded[1].data.length)for(let i=0;i<decoded[0].data.length;i++){const delta=Math.abs(decoded[0].data[i]-decoded[1].data[i]);if(delta)differentChannels++;maxDelta=Math.max(maxDelta,delta);}
  const same=decoded[0].width===decoded[1].width&&decoded[0].height===decoded[1].height&&maxDelta<=10&&differentChannels/decoded[0].data.length<0.001;
  results.maxChannelDelta=Math.max(results.maxChannelDelta||0,maxDelta);
  if(!same){for(let i=0;i<2;i++)fs.writeFileSync(path.join(output,`${engine}-${label}-${i}.png`),imgs[i]);}
  assert(same,`${engine}: pixel equality ${label}`);
  results.visualComparisons++;
}
async function visualMatrix(browser,engine,origin){
  const contexts=await Promise.all([0,1].map(()=>browser.newContext({viewport:{width:390,height:844},locale:'zh-HK',timezoneId:'Asia/Hong_Kong',serviceWorkers:'block'})));
  const errors=[];const pages=[];
  for(let i=0;i<2;i++){await seed(contexts[i]);await mockExternal(contexts[i]);const p=await contexts[i].newPage();p.on('pageerror',e=>errors.push(e.message));await ready(p,origin+'/'+(i?'candidate':'baseline')+'/');await setupVisual(p);pages.push(p);}
  for(const theme of ['blue','pink','yellow','green','black','white'])for(const mode of ['glass','outline']){
    for(const tab of ['home','trip','nearby','receipts','links']){
      await Promise.all(pages.map(p=>p.evaluate(({theme,mode,tab})=>{tpThemeChoice=theme;tpMaterial.mode=mode;tpThemeApply();page=tab;render();},{theme,mode,tab})));
      if(tab==='receipts')await Promise.all(pages.map(p=>p.waitForFunction(()=>tpReceiptLoaded)));
      await compareVisual(engine,pages,`${theme}-${mode}-${tab}`);
    }
  }
  for(const width of [360,430,1024]){
    await Promise.all(pages.map(p=>p.setViewportSize({width,height:844})));
    for(const mode of ['glass','outline'])for(const tab of ['home','trip','nearby','receipts','links']){
      await Promise.all(pages.map(p=>p.evaluate(({mode,tab})=>{tpThemeChoice='blue';tpMaterial.mode=mode;tpThemeApply();page=tab;render();},{mode,tab})));
      if(tab==='receipts')await Promise.all(pages.map(p=>p.waitForFunction(()=>tpReceiptLoaded)));
      await compareVisual(engine,pages,`${width}-${mode}-${tab}`);
    }
  }
  await Promise.all(pages.map(p=>p.setViewportSize({width:390,height:844})));
  for(const mode of ['glass','outline']){
    for(const scenario of ['weather','flight','ticket','checklist','settings','trip-manager','links-manager','countdown','receipt','currency']){
      await Promise.all(pages.map(p=>p.evaluate(({mode,scenario})=>{
        closeModal();tpMaterial.mode=mode;tpThemeApply();page=['ticket','checklist'].includes(scenario)?'links':['receipt','currency'].includes(scenario)?'receipts':'home';weatherDetails=false;tpFlightExpanded=false;tpOtherOpen=null;render();
        if(scenario==='weather'){weatherDetails=true;render();}
        if(scenario==='flight'){tpFlightExpanded=true;tpFlightUpdateCard();}
        if(scenario==='ticket'){tpOtherOpen='ticket';tpOtherSelectedTicket='ticket-1';tpOtherRefresh();}
        if(scenario==='checklist'){tpOtherOpen='list';tpOtherRefresh();}
        if(scenario==='settings')openModal(settingsPanel());
        if(scenario==='trip-manager')openModal(manageTripPanel());
        if(scenario==='links-manager')openModal(manageLinksPanel());
        if(scenario==='countdown')openModal(countdownSettingsModal());
      },{mode,scenario})));
      if(['receipt','currency'].includes(scenario)){
        await Promise.all(pages.map(p=>p.waitForFunction(()=>tpReceiptLoaded)));
        await Promise.all(pages.map(p=>p.evaluate(scenario=>scenario==='receipt'?viewReceipt(0):document.querySelector('#fxv6-toggle').click(),scenario)));
      }
      await compareVisual(engine,pages,`${mode}-${scenario}`);
    }
  }
  assert.deepEqual(errors,[],`${engine}: no uncaught errors in visual matrix`);
  await Promise.all(contexts.map(c=>c.close()));
  record(`${engine}: 110 baseline/candidate screens match (exact layout/styles; raster tolerance <= 10/255 in <0.1% channels) (6 themes, 2 materials, 5 tabs, 4 widths, expanded panels/modals)`);
}
async function interactions(browser,engine,origin){
  const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-HK',timezoneId:'Asia/Hong_Kong',serviceWorkers:'block'});await seed(ctx);await mockExternal(ctx);
  ctx.setDefaultTimeout(10000);const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await ready(p,origin+(process.env.INTERACTION_BASELINE?'/baseline/':'/candidate/'));await setupVisual(p);
  await p.evaluate(()=>{window.testFrames=[...document.querySelectorAll('iframe')];});
  await p.click('[data-action="tpFlightBack"]');await p.click('[data-action="tpFlightExpand"]');
  await p.click('#nav [data-page="nearby"]');await p.click('#nav [data-page="home"]');
  assert(await p.evaluate(()=>testFrames.length===2&&testFrames.every(f=>f.isConnected&&[...document.querySelectorAll('iframe')].includes(f))));
  record(`${engine}: tab/flight switches preserve both map iframe nodes`);
  const nav=await p.locator('#nav').boundingBox();await p.mouse.move(nav.x+30,nav.y+30);await p.mouse.down();await p.mouse.move(nav.x+110,nav.y+30,{steps:8});await p.mouse.up();
  assert.equal(await p.evaluate(()=>page),'trip');await p.waitForTimeout(150);await p.click('#nav [data-page="home"]');
  await p.click('#headerSettings');assert.equal(await p.locator('#headerMenu').getAttribute('hidden'),null);await p.keyboard.press('Escape');assert.equal(await p.locator('#headerMenu').getAttribute('hidden'),'');
  record(`${engine}: pointer swipe navigation and Escape closes the menu`);
  await p.click('#nav [data-page="trip"]');await p.click('#tripHourToggle');assert.equal(await p.evaluate(()=>localStorage.getItem('tp-hour-format')),'24');
  await p.click('[data-action="toggleTripExtra"]:visible');assert.equal(await p.locator('[data-tp-view="other"] .tp-group-extra').getAttribute('hidden'),null);
  await p.evaluate(()=>openModal(manageTripPanel()));await p.click('#overlay [data-action="addStop"]');
  await p.fill('#stopForm [name="name"]','新增景點');await p.fill('#stopForm [name="time"]','08:00');await p.selectOption('#stopForm [name="type"]','spot');await p.click('#stopForm [type="submit"]');
  assert.equal(await p.evaluate(()=>data.days[0].stops[0].name),'新增景點');await p.evaluate(()=>closeModal());
  await p.click('#nav [data-page="links"]');await p.click('[data-tp-other-action="fold-list"]');
  await p.fill('#tpOtherNewTask','回歸測試事項');await p.press('#tpOtherNewTask','Enter');
  await p.check('[data-tp-other-task="task-1"]');
  await p.click('[data-tp-other-action="fold-ticket"]');await p.click('[data-tp-other-action="new-ticket"]');
  await p.fill('#tpOtherTicketForm [name="name"]','新票券');await p.selectOption('#tpOtherTicketForm [name="type"]','交通');
  await p.setInputFiles('#tpOtherTicketImage',{name:'ticket.png',mimeType:'image/png',buffer:imageBytes});await p.waitForFunction(()=>!tpOtherImageProcessing&&!!tpOtherImageData);
  await p.click('#tpOtherTicketForm [type="submit"]');
  assert(await p.evaluate(()=>data.travelTickets.some(t=>t.name==='新票券'&&t.image.startsWith('data:image/'))));
  await p.evaluate(()=>linkForm());await p.fill('#linkForm [name="name"]','測試連結');await p.fill('#linkForm [name="url"]','example.com');await p.click('#linkForm [type="submit"]');await p.evaluate(()=>closeModal());
  await p.evaluate(()=>hotelForm());await p.fill('#hotelForm [name="name"]','新酒店');await p.click('#hotelForm [type="submit"]');await p.evaluate(()=>closeModal());
  const dataBefore=await p.evaluate(()=>JSON.stringify(data));
  await p.reload();await p.waitForFunction(()=>typeof tpHomeCdState!=='undefined'&&tpHomeCdState!==null);
  assert.equal(await p.evaluate(()=>JSON.stringify(data)),dataBefore);
  record(`${engine}: itinerary add/sort, 12/24h, checklist, ticket photo, links, hotel and reload persistence`);
  const downloadPromise=p.waitForEvent('download');await p.evaluate(()=>exportJSON());const dl=await downloadPromise;
  const backup=fs.readFileSync(await dl.path(),'utf8');assert.deepEqual(JSON.parse(backup),JSON.parse(dataBefore));
  await p.evaluate(()=>{data.hotel.name='temporary';persist();openModal(settingsPanel());});
  const choose=p.waitForEvent('filechooser');await p.evaluate(()=>document.querySelector('[data-action="import"]').click());
  await (await choose).setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await p.waitForFunction(()=>data.hotel.name==='新酒店');assert.equal(await p.evaluate(()=>JSON.stringify(data)),dataBefore);
  record(`${engine}: JSON download/import restores complete trip/ticket/checklist payload`);
  await p.click('#nav [data-page="receipts"]');await p.waitForFunction(()=>tpReceiptLoaded);
  await p.click('#fxv6-toggle');await p.click('[data-fx-key="AC"]');await p.click('[data-fx-key="2"]');await p.click('[data-fx-key="+"]');await p.click('[data-fx-key="3"]');await p.click('[data-fx-key="="]');
  assert.equal(await p.evaluate(()=>tpFx.raw),'5');await p.click('#nav [data-page="receipts"]');assert.equal(await p.evaluate(()=>tpFx.raw),'10000');
  await p.click('[data-action="viewReceipt:0"]');await p.click('[data-action="editReceipt:0"]');await p.fill('#editReceiptForm [name="amount"]','2345');await p.click('#editReceiptForm [type="submit"]');await p.waitForFunction(()=>tpReceiptLoaded&&receiptCache[0].amount===2345);
  await p.click('.rs-toggle');assert.equal(await p.locator('#tpRsDetails').getAttribute('hidden'),null);
  await p.reload();await p.click('#nav [data-page="receipts"]');await p.waitForFunction(()=>tpReceiptLoaded);assert.equal(await p.evaluate(()=>receiptCache[0].amount),2345);
  let receiptBytesVerified=true;
  try{assert.deepEqual(await p.evaluate(async()=>Array.from(new Uint8Array(await (await localReceipt('getAll'))[0].blob.arrayBuffer()))),Array.from(imageBytes));}
  catch(error){if(engine!=='webkit'||!error.message.includes('NotFoundError'))throw error;receiptBytesVerified=false;(results.limitations ||= []).push('Linux WebKit receipt Blob read after reload raises NotFoundError on both original baseline and candidate; not certified.');}
  record(`${engine}: currency keypad/reset, receipt edit/summary/reload${receiptBytesVerified?' and unchanged stored image bytes':' (receipt Blob byte verification limited; see limitations)'}`);
  await p.evaluate(()=>openModal(settingsPanel()));await p.click('[data-theme="pink"]');await p.click('.tp-theme-expand');await p.locator('[data-demo-switch]').first().click();
  await p.locator('#tpThemeRange').evaluate(el=>{el.value='65';el.dispatchEvent(new Event('input',{bubbles:true}));});await p.evaluate(()=>closeModal());await p.reload();
  assert.equal(await p.evaluate(()=>tpThemeChoice),'pink');assert.equal(await p.evaluate(()=>tpMaterial.mode),'outline');assert.equal(await p.evaluate(()=>tpThemeShade),65);
  record(`${engine}: theme/material/shade controls and preference reload`);
  await p.evaluate(()=>{page='home';loc={lat:43.06,lng:141.35};render();});
  const weatherRequests=[];p.on('request',r=>{if(r.url().includes('api.open-meteo.com'))weatherRequests.push(r.url());});
  await p.evaluate(async()=>{tpWeatherAt=0;await fetchWeather();});
  assert.equal(weatherRequests.length,1);assert(weatherRequests[0].includes('forecast_days=10'));
  await p.evaluate(()=>fetchWeather());assert.equal(weatherRequests.length,1);
  await p.route('https://api.open-meteo.com/**',r=>r.abort());
  const priorWeather=await p.evaluate(()=>JSON.stringify(weather));
  await p.evaluate(async()=>{tpWeatherAt=0;await fetchWeather();});assert.equal(await p.evaluate(()=>JSON.stringify(weather)),priorWeather);
  assert(await p.evaluate(()=>!!weatherError));
  const flightRequests=[];p.on('request',r=>{if(r.url().includes('aerodatabox.p.rapidapi.com'))flightRequests.push(r.url());});
  await p.evaluate(async()=>{localStorage.setItem('tp-aerodatabox-key','synthetic-test-key');await tpFlightMaybeRefresh(true,'out');});
  assert.equal(flightRequests.length,1);assert.equal(await p.evaluate(()=>tpFlightReadCache().out.flight.departure.gate),'12');
  await p.evaluate(()=>tpFlightMaybeRefresh(true,'out'));assert.equal(flightRequests.length,1);
  record(`${engine}: mocked weather request/15-minute cache/failure fallback and flight request/cache/manual throttling`);
  await p.evaluate(()=>openModal(countdownSettingsModal()));await p.waitForFunction(()=>!document.querySelector('#tpCdFields').disabled);
  await p.fill('#tpCdMessage','倒數儲存測試');await p.waitForFunction(()=>JSON.parse(localStorage.getItem('cheap-countdown-settings-v2')||'{}').message==='倒數儲存測試');
  const gif=Buffer.from('R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=','base64');
  await p.setInputFiles('#tpCdFile',{name:'test.gif',mimeType:'image/gif',buffer:gif});
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('cheap-countdown-settings-v2')||'{}').assets?.length===1);
  assert.deepEqual(await p.evaluate(async()=>Array.from(new Uint8Array(await (await tpCdStore(false)).assets[0].blob.arrayBuffer()))),Array.from(gif));
  await p.evaluate(async()=>{closeModal();const s=await tpCdStore(false);s.source='custom';s.date='2026-12-05T20:00:05';s.confetti=false;s.dance=false;await tpCdStore(true,s);tpHomeCdSet(tpCdNormalize(s));});
  const beforeBox=await p.locator('.tp-home-cd-card').boundingBox();
  await p.clock.setFixedTime(new Date(NOW+5000));await p.evaluate(()=>tpHomeCdTick());
  assert.equal(await p.evaluate(()=>tpHomeCdMode),'celebrate');
  const afterBox=await p.locator('.tp-home-cd-card').boundingBox();assert.equal(beforeBox.height,afterBox.height);assert.equal(beforeBox.width,afterBox.width);
  assert.equal(await p.locator('.tp-home-cd-objects img').count(),1);
  await p.reload();await p.waitForFunction(()=>tpHomeCdMode==='celebrate');
  await p.clock.setFixedTime(new Date(NOW+15000));await p.evaluate(()=>tpHomeCdTick());assert.equal(await p.locator('#tpHomeCountdown').getAttribute('hidden'),'');
  assert.deepEqual(await p.evaluate(async()=>Array.from(new Uint8Array(await (await tpCdStore(false)).assets[0].blob.arrayBuffer()))),Array.from(gif));
  record(`${engine}: countdown editor autosave/GIF bytes, completion card dimensions, refresh and absolute 10-second expiry`);
  assert.deepEqual(errors,[]);
  await ctx.close();
}
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
  for(const engine of (process.env.BROWSERS||'chromium,firefox,webkit').split(',')){
    const browser=await launch(engine);results.engines[engine]=await browser.version();
    try{if(!process.env.SKIP_VISUAL)await visualMatrix(browser,engine,origin);if(!process.env.VISUAL_ONLY)await interactions(browser,engine,origin);}finally{await browser.close();}
  }
}
main().then(()=>{fs.writeFileSync(path.join(output,'results-'+Object.keys(results.engines).join('-')+(process.env.SKIP_VISUAL?'-interactions':process.env.VISUAL_ONLY?'-visual':'')+'.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));}).catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>server.close());
