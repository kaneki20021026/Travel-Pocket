
'use strict';const $=id=>document.getElementById(id),icon=(id,cl='')=>`<svg class="icon ${cl}" aria-hidden="true"><use href="#i-${id}"/></svg>`,escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const initial={days:[{date:'2027-01-09',name:'東京',stops:[{id:'s1',time:'09:30',name:'東京站',note:'抵達、交通',url:''},{id:'s2',time:'12:30',name:'午餐',note:'',url:''}]},{date:'2027-01-10',name:'淺草',stops:[{id:'s3',time:'10:00',name:'淺草寺',note:'',url:''}]},{date:'2027-01-11',name:'新宿',stops:[{id:'s4',time:'11:00',name:'新宿御苑',note:'',url:''}]}],favs:[{name:'日本氣象廳',url:'https://www.jma.go.jp/bosai/'},{name:'Tabelog',url:'https://tabelog.com/'}]};let data;try{data=JSON.parse(localStorage.getItem('tp-data-v1'))||structuredClone(initial);if(!Array.isArray(data.days)||data.days.length>500)throw Error();if(!Array.isArray(data.favs))data.favs=[];if(!data.days.length)data.days=[{date:new Date().toISOString().slice(0,10),name:'新行程',stops:[]}];for(const d of data.days){if(!Array.isArray(d.stops))d.stops=[];}}catch{data=structuredClone(initial);}function persist(){tpSortStopsByTime();try{localStorage.setItem('tp-data-v1',JSON.stringify(data));}catch{toast('本機儲存失敗，請匯出備份');}}let page='home',day=0,tripDayScroll=0,tripDaySnapTimer=null,tripDayAligning=false,category='train',radius=1000,loc=null,placeName='',nearby=[],weather=null,weatherError='',weatherDetails=false,receiptCache=[],modal=null,editingStop=null,editingLink=null;let tpWeatherAt=0,tpWeatherPoint=null,tpWeatherName='',tpWeatherRetry=0;try{const c=JSON.parse(localStorage.getItem('tp-weather-cache-v1')||'null');if(c&&Number.isFinite(c.at)&&Number.isFinite(c.weather?.current?.temperature_2m)&&Number.isFinite(c.point?.lat)&&Number.isFinite(c.point?.lng)){weather=c.weather;tpWeatherAt=c.at;tpWeatherPoint=c.point;tpWeatherName=c.name||'';}}catch{} const categories=[['train','車站','railway=station'],['store','便利店','shop=convenience'],['pill','藥妝店','shop=chemist'],['toilet','洗手間','amenity=toilets']];const receiptDB=(()=>{let promise;return()=>promise||(promise=new Promise((resolve,reject)=>{const req=indexedDB.open('travel-pocket-receipts',1);req.onupgradeneeded=()=>req.result.createObjectStore('photos',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);}));})();async function localReceipt(method,record){const db=await receiptDB();return new Promise((res,rej)=>{const tx=db.transaction('photos',method==='getAll'?'readonly':'readwrite');const req=method==='getAll'?tx.objectStore('photos').getAll():tx.objectStore('photos')[method](record);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});}function toast(t,flightClock=false){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';e.style='position:fixed;z-index:1200;bottom:90px;left:50%;transform:translateX(-50%);padding:11px 17px;border-radius:12px;background:var(--tp-toast-bg,#214e75);color:white;max-width:90%;font-size:12px;text-align:center';document.body.append(e);}e.textContent=t;if(flightClock){const content=document.createElement('span');content.className='tp-flight-toast-content';content.innerHTML=tpFlightIcon('clock');content.append(document.createTextNode(t));e.replaceChildren(content);}clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.remove(),3500);}function maps(lat,lng){return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat+','+lng)}&travelmode=walking`;}function mapSearch(name){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', Japan');}
function nearbyGoogleUrl(cat=category){
  // Native Google Maps page, using the position-biased URL shape tested by the user.
  const terms={store:'便利店',pill:'藥妝店',toilet:'洗手間',train:'車站'};
  const name=terms[cat]||'附近地點',encoded=encodeURIComponent(name);
  if(!loc)return 'https://www.google.com/maps/search/'+encoded+'/?hl=zh-tw';
  const zoom=cat==='pill'?13:15;
  return 'https://www.google.com/maps/search/'+encoded+'/@'+loc.lat.toFixed(7)+','+loc.lng.toFixed(7)+','+zoom+'z?hl=zh-tw';
}
// Experimental legacy Google Maps iframe endpoint: undocumented, may stop working or be frame-blocked.
function experimentalGoogleEmbedUrl(cat=category,position=loc){
  // C4: category search with a local position-reference overlay.
  if(!position)return '';
  const lat=position.lat.toFixed(7),lng=position.lng.toFixed(7);
  return 'https://maps.google.com/maps?output=embed&hl=zh-TW&z='+(cat==='pill'?13:15)+'&ll='+encodeURIComponent(lat+','+lng)+'&q='+encodeURIComponent(({store:'便利店',pill:'藥妝店',toilet:'洗手間',train:'車站'}[cat]||'附近地點'));
}
function safeUrl(u){try{const x=new URL(u);return ['https:','http:'].includes(x.protocol)?x.href:'';}catch{return '';}}
function normalizeLinkUrl(raw){
  const value=String(raw||'').trim();if(!value||value.length>2048)return '';
  const complete=/^[a-z][a-z0-9+.-]*:/i.test(value)?value:'https://'+value;
  return safeUrl(complete);
}
function closeSettingsDropdown(){
  const menu=$('headerMenu'),trigger=$('headerSettings');
  if(menu)menu.hidden=true;
  if(trigger)trigger.setAttribute('aria-expanded','false');
}
function toggleSettingsDropdown(){
  const menu=$('headerMenu'),trigger=$('headerSettings');
  if(!menu||!trigger)return;
  menu.hidden=!menu.hidden;
  trigger.setAttribute('aria-expanded',String(!menu.hidden));
}
function button(label,action,cls=''){return `<button class="btn ${cls}" data-action="${action}">${label}</button>`;}
function navPrefs(){const p=data.navPrefs||{};return {station:['google','walk'].includes(p.station)?p.station:'google',food:['google','tabelog'].includes(p.food)?p.food:'google',spot:['google','walk'].includes(p.spot)?p.spot:'google'};}
function hotelInfo(){return data.hotel&&typeof data.hotel==='object'?data.hotel:{};}
function hotelTarget(){const h=hotelInfo(),link=safeUrl(h.url||'');if(link)return link;const v=String(h.address||h.name||'').trim();return v?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(v)+'&travelmode=walking':'';}
function stopType(s){if(['station','food','spot'].includes(s?.type))return s.type;const n=String(s?.name||'');if(/(?:站|駅|車站|火車站|地鐵站|station|terminal|metro|jr\s)/i.test(n))return 'station';if(/(?:早餐|午餐|晚餐|餐廳|食堂|拉麵|壽司|咖啡|cafe|restaurant|dinner|lunch)/i.test(n))return 'food';if(/(?:寺|神社|公園|博物館|神宮|寺院|temple|park|museum|garden)/i.test(n))return 'spot';return 'unknown';}
const stopTypes={station:['車站','train'],food:['美食','food'],spot:['景點','pin'],unknown:['未分類','pin']};
function stopInfo(s){return stopTypes[stopType(s)]||stopTypes.unknown;}
function stopDestination(s){const saved=safeUrl(s?.url||'');if(saved)return saved;const n=String(s?.name||'').trim();if(!n)return '';const type=stopType(s),pref=navPrefs();if(type==='food'&&pref.food==='tabelog')return 'https://tabelog.com/rstLst/?sk='+encodeURIComponent(n);const v=type==='station'?pref.station:type==='spot'?pref.spot:'google';return v==='walk'?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(n+', Japan')+'&travelmode=walking':mapSearch(n);}
function stopRow(s,cl,hideTime=false){const info=stopInfo(s),u=stopDestination(s),inner=(hideTime?'':'<span class="stop-time">'+escapeHtml(s.time||'--:--')+'</span>')+'<span class="stop-icon">'+icon(info[1])+'</span><span class="stop-summary"><b>'+escapeHtml(s.name||'未命名地點')+'</b><small>'+escapeHtml(info[0])+(s.note?' · '+escapeHtml(s.note):'')+'</small></span>'+icon('chevron','right');return u?'<a class="'+cl+'" href="'+escapeHtml(u)+'" target="_blank" rel="noopener noreferrer">'+inner+'</a>':'<div class="'+cl+'">'+inner+'</div>';}
function categoriesToolbar(){return '<div class="tp-near-cats">'+categories.map(([id,n])=>'<button type="button" class="'+(category===id?'active':'')+'" data-category="'+id+'">'+icon(id==='pill'?'drugstore-bag':id)+'<span>'+escapeHtml(n)+'</span></button>').join('')+'</div>';}

const tpNavPageOrder=['home','trip','nearby','receipts','links'];
function tpNavSetMagnet(index,animate=true){
 const nav=$('nav');if(!nav)return;
 const magnet=nav.querySelector('.tp-nav-magnet');
 if(magnet)magnet.classList.toggle('tp-nav-dragging',!animate);
 nav.style.setProperty('--tp-nav-index',String(Math.max(0,Math.min(4,index))));
}
function tpNavEnableSwipe(){
 const nav=$('nav');if(!nav||nav.dataset.tpMagnetReady)return;
 nav.dataset.tpMagnetReady='1';
 let startX=0,origin=0,tracking=false,moved=false,suppress=false;
 nav.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  startX=e.clientX;origin=tpNavPageOrder.indexOf(page);tracking=true;moved=false;
 });
 nav.addEventListener('pointermove',e=>{
  if(!tracking)return;
  const dx=e.clientX-startX;
  if(Math.abs(dx)>7)moved=true;
  if(!moved)return;
  const step=(nav.clientWidth-10-8)/5+2;
  nav.style.setProperty('--tp-nav-index',String(Math.max(0,Math.min(4,origin+dx/step))));
  nav.querySelector('.tp-nav-magnet')?.classList.add('tp-nav-dragging');
 });
 nav.addEventListener('pointerup',e=>{
  if(!tracking)return;
  tracking=false;
  if(!moved)return;
  const dx=e.clientX-startX;
  const step=(nav.clientWidth-10-8)/5+2;
  const next=Math.max(0,Math.min(4,origin+Math.round(dx/step)));
  suppress=true;
  nav.querySelector('.tp-nav-magnet')?.classList.remove('tp-nav-dragging');
  tpNavSetMagnet(next,true);
  if(tpNavPageOrder[next]!==page){page=tpNavPageOrder[next];render();}
  setTimeout(()=>{suppress=false},100);
 });
 nav.addEventListener('pointercancel',()=>{tracking=false;tpNavSetMagnet(tpNavPageOrder.indexOf(page),true)});
 nav.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();}},true);
}
// Two permanently mounted map views share one URL/category/location state.
// Embedded iframes scroll with their cards natively; a fixed-position overlay lags on iOS.
const TP_MAP_REFRESH_MS=30*60*1000,TP_MAP_MOVE_METERS=180;
const tpMapFrames={home:null,nearby:null};
let tpMapSharedState=null;
function tpMapMorph(oldNode,newNode){
 if(!oldNode||oldNode.nodeType!==newNode.nodeType||(oldNode.nodeType===1&&oldNode.tagName!==newNode.tagName)){
  oldNode?.replaceWith(newNode.cloneNode(true));return;
 }
 if(oldNode.nodeType===3||oldNode.nodeType===8){
  if(oldNode.nodeValue!==newNode.nodeValue)oldNode.nodeValue=newNode.nodeValue;return;
 }
 if(oldNode.nodeType!==1)return;
 // Countdown owns its DOM and visibility; generic page morph must not reset it.
 if(oldNode.id==='tpHomeCountdown'&&newNode.id==='tpHomeCountdown')return;
 if(oldNode.classList.contains('tp-c4-map')&&newNode.classList.contains('tp-c4-map'))return;
 // Preserve each iframe browsing context; switching tabs must not reload it.
 if(oldNode.tagName==='IFRAME'&&(oldNode.classList.contains('home-map-iframe')||oldNode.id==='googleMapFrame')){
  for(const a of [...newNode.attributes])if(a.name!=='src'&&oldNode.getAttribute(a.name)!==a.value)oldNode.setAttribute(a.name,a.value);
  return;
 }
 for(const a of [...oldNode.attributes])if(!newNode.hasAttribute(a.name))oldNode.removeAttribute(a.name);
 for(const a of [...newNode.attributes])if(oldNode.getAttribute(a.name)!==a.value)oldNode.setAttribute(a.name,a.value);
 // Outline decorations are owned by the frame observer, not the page template.
 // Exclude them from positional reconciliation so map ancestors stay mounted.
 const owned=node=>node.nodeType===1&&node.classList.contains('tp-pixel-frame-svg');
 const current=[...oldNode.childNodes].filter(node=>!owned(node));
 const next=[...newNode.childNodes].filter(node=>!owned(node));
 for(let i=0;i<next.length;i++){
  if(i>=current.length)oldNode.appendChild(next[i].cloneNode(true));
  else tpMapMorph(current[i],next[i]);
 }
 for(let i=next.length;i<current.length;i++)current[i].remove();
}
function tpMapEnsurePanels(){
 const screen=$('screen');if(screen.dataset.tpPanelsReady)return;
 for(const id of ['home','nearby','other']){
  const panel=document.createElement('div');panel.dataset.tpView=id;panel.hidden=true;screen.appendChild(panel);
 }
 screen.dataset.tpPanelsReady='1';
}

const tpC4States=new WeakMap();
function tpC4FrameStyle(f,z){f.style.cssText='position:absolute;inset:0;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;border:0!important;border-radius:0!important;display:block;z-index:'+z+';margin:0;padding:0;opacity:1';}
function tpC4Bind(frame){
 if(!frame)return null;
 const box=frame.parentElement;let st=tpC4States.get(box);if(st)return st;
 box.style.position='relative';box.style.overflow='hidden';
 if(box.classList.contains('tp-near-map')){box.style.padding='0';box.style.gap='0';box.style.borderRadius='17px';box.style.background='transparent';}
 box.style.height=box.classList.contains('tp-near-map')?'320px':'200px';box.style.isolation='isolate';
 tpC4FrameStyle(frame,1);
 const dot=document.createElement('span'),guard=document.createElement('button');
 dot.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:17px;height:17px;border:3px solid white;background:#4285f4;border-radius:50%;box-shadow:0 0 0 1px #4285f4,0 0 0 20px #4285f425;pointer-events:none;z-index:3;box-sizing:border-box';
 dot.title='定位參考（搜尋可能偏移）';dot.setAttribute('aria-hidden','true');
 guard.type='button';guard.setAttribute('aria-label','隱藏定位參考並操作地圖');guard.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:4;border:0;background:transparent;padding:0;touch-action:none';
 if(frame.classList.contains('home-map-iframe')){guard.style.left='25px';guard.style.right='25px';guard.style.width='calc(100% - 50px)';}
 dot.style.opacity='0';guard.hidden=true;box.append(dot,guard);
 st={box,frame,dot,guard,phase:'loading',spare:null,cache:new Map(),warmTimer:0,timer:0,raf:0,url:frame.dataset.c4Src||frame.getAttribute('src'),pending:false,desired:frame.dataset.c4Src||frame.getAttribute('src')};tpC4States.set(box,st);
 frame.addEventListener('load',()=>{if(st.phase!=='loading'||st.frame!==frame)return;setTimeout(()=>{if(st.phase!=='loading'||st.frame!==frame||!box.isConnected)return;st.phase='armed';dot.style.transition='none';dot.style.opacity='1';guard.hidden=false;tpC4Warm(st);},350);});
 if(st.url)frame.src=st.url;
 guard.addEventListener('click',()=>{if(st.phase!=='armed')return;st.phase='active';st.dirty=true;guard.hidden=true;dot.style.transition='opacity 180ms ease-out';dot.style.opacity='0';tpC4Preload(st,st.desired);});
 return st;
}
function tpC4Drop(st,e){
 clearTimeout(e.timer);clearTimeout(e.settle);e.frame.remove();st.cache.delete(e.url);if(st.spare===e)st.spare=null;
}
function tpC4Warm(st){
 clearTimeout(st.warmTimer);
 if(!st.box.isConnected||st.box.closest('[data-tp-view]')?.hidden||document.hidden||!navigator.onLine||st.phase!=='armed')return;
 const urls=st.warmUrls||[];if([...st.cache.values()].some(e=>!e.ready))return;
 const url=urls.find(u=>!st.cache.has(u)&&(u!==st.url||st.dirty));
 if(url)st.warmTimer=setTimeout(()=>{if(st.phase==='armed'&&!st.box.closest('[data-tp-view]')?.hidden)tpC4Preload(st,url,true);},450);
}
function tpC4Preload(st,url,warm=false){
 if(!url||!st.box.isConnected)return;
 let e=st.cache.get(url);
 if(e){if(!warm)st.spare=e;return;}
 // Four cached URLs at most: current reset copy and three other categories.
 if(st.cache.size>=4){const victim=[...st.cache.values()].find(x=>x!==st.spare&&x.url!==st.desired);if(!victim)return;tpC4Drop(st,victim);}
 const f=st.frame.cloneNode(false);f.removeAttribute('id');f.removeAttribute('src');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.inert=true;
 tpC4FrameStyle(f,0);f.style.pointerEvents='none';f.dataset.c4Src=url;
 st.frame.style.zIndex='1';
 e={frame:f,url,ready:false,timer:0,settle:0};st.cache.set(url,e);if(!warm)st.spare=e;
 f.addEventListener('load',()=>{if(st.cache.get(url)!==e)return;clearTimeout(e.settle);e.settle=setTimeout(()=>{if(st.cache.get(url)!==e)return;e.ready=true;clearTimeout(e.timer);if(st.pending&&st.spare===e&&e.url===st.desired)tpC4Swap(st);tpC4Warm(st);},350);});
 e.timer=setTimeout(()=>{if(st.cache.get(url)!==e)return;const selected=st.spare===e;tpC4Drop(st,e);if(selected)st.pending=false;},20000);
 f.src=url;st.box.append(f);
}
function tpC4Swap(st){
 const e=st.spare;if(!e?.ready||st.phase==='fading'||e.url!==st.desired)return;
 st.pending=false;st.spare=null;st.cache.delete(e.url);st.phase='fading';st.guard.hidden=true;
 const old=st.frame,oldUrl=st.url,oldDirty=st.dirty,next=e.frame,id=old.id;st.dirty=false;old.removeAttribute('id');if(id)next.id=id;
 st.frame=next;st.url=e.url;for(const k of ['home','nearby'])if(tpMapFrames[k]===old)tpMapFrames[k]=next;
 next.style.zIndex='2';next.style.opacity='0';old.style.pointerEvents='none';st.dot.style.transition='none';st.dot.style.opacity='0';
 let start=null;const tick=now=>{if(!st.box.isConnected){old.remove();return;}if(start===null)start=now;const t=Math.min(1,(now-start)/800),v=t*t*(3-2*t);next.style.opacity=String(v);st.dot.style.opacity=String(v);if(t<1){st.raf=requestAnimationFrame(tick);return;}if(!oldDirty&&oldUrl!==e.url&&st.warmUrls.includes(oldUrl)&&!st.cache.has(oldUrl)){tpC4FrameStyle(old,0);old.inert=true;old.style.pointerEvents='none';old.setAttribute('aria-hidden','true');old.tabIndex=-1;st.cache.set(oldUrl,{frame:old,url:oldUrl,ready:true,timer:0,settle:0});}else old.remove();tpC4FrameStyle(next,1);next.inert=false;next.removeAttribute('aria-hidden');next.removeAttribute('tabindex');st.phase='armed';st.guard.hidden=false;st.pending=st.desired!==st.url;if(st.pending){tpC4Preload(st,st.desired);tpC4Swap(st);}else tpC4Warm(st);};st.raf=requestAnimationFrame(tick);
}
function tpC4ResetOutside(target){
 for(const frame of Object.values(tpMapFrames)){const st=frame&&tpC4States.get(frame.parentElement);if(!st||st.phase!=='active'||(target&&st.box.contains(target)))continue;clearTimeout(st.timer);st.timer=setTimeout(()=>{if(st.phase!=='active'||!st.box.isConnected)return;st.pending=true;tpC4Preload(st,st.desired||st.url);tpC4Swap(st);},180);}
}
document.addEventListener('pointerdown',e=>tpC4ResetOutside(e.target),{capture:true,passive:true});
window.addEventListener('scroll',()=>tpC4ResetOutside(null),{capture:true,passive:true});

// Size the nearby map against the actual fixed dock, without replacing its iframe.
let tpNearbyFitRaf=0;
function tpNearbyFit(){
 cancelAnimationFrame(tpNearbyFitRaf);
 tpNearbyFitRaf=requestAnimationFrame(()=>{
  const card=document.querySelector('#screen [data-tp-view="nearby"]:not([hidden]) .tp-nearby-page-glass');
  const box=card?.querySelector('.tp-near-map'),dock=document.querySelector('.nav');
  if(!box||!dock||!box.getClientRects().length)return;
  const cr=card.getBoundingClientRect(),br=box.getBoundingClientRect(),dr=dock.getBoundingClientRect();
  const viewportBottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:window.innerHeight;
  const target=Math.min(dr.top,viewportBottom)-24;
  const height=Math.max(240,Math.floor(br.height+target-cr.bottom-Math.max(0,window.scrollY)));
  if(Math.abs(br.height-height)>=1)box.style.height=height+'px';
 });
}
window.addEventListener('resize',tpNearbyFit,{passive:true});
window.visualViewport?.addEventListener('resize',tpNearbyFit,{passive:true});
function tpSyncMapPreloads(){
 if(!loc)return;
 const p=tpMapSharedState,moved=!!(p&&haversine(p.lat,p.lng,loc.lat,loc.lng)>=TP_MAP_MOVE_METERS);
 const due=false; // C4 category frames remain valid until significant movement.
 const changed=!p||p.category!==category||moved||due;
 const position=(!p||moved||due)?loc:p;
 const url=experimentalGoogleEmbedUrl(category,position);
 const warmUrls=[category,...categories.map(x=>x[0]).filter(x=>x!==category)].map(cat=>experimentalGoogleEmbedUrl(cat,position));
 for(const id of ['home','nearby']){
  const frame=tpMapFrames[id];
  if(!frame?.isConnected||!url)continue;const st=tpC4Bind(frame);st.desired=url;st.warmUrls=warmUrls;for(const e of [...st.cache.values()])if(!warmUrls.includes(e.url))tpC4Drop(st,e);if(st.phase==='fading')continue;if(st.url!==url){st.pending=true;tpC4Preload(st,url);tpC4Swap(st);}else{st.pending=false;if(st.dirty)tpC4Preload(st,url);}tpC4Warm(st);
 }
 if(changed)tpMapSharedState={category,lat:position.lat,lng:position.lng,updatedAt:(!p||moved||due)?Date.now():p.updatedAt,url};
 tpNearbyFit();
}
function tpMapRenderPanels(){
 tpOtherCommitTaskEdits();
 tpLinkIconPreload();
 tpMapEnsurePanels();
 const screen=$('screen');
 for(const [id,view] of [['home',homePage],['nearby',nearbyPage]]){
  const panel=screen.querySelector('[data-tp-view="'+id+'"]'),fresh=document.createElement('div');
  fresh.dataset.tpView=id;fresh.hidden=page!==id;fresh.innerHTML=view();tpMapMorph(panel,fresh);
  tpMapFrames[id]=(tpC4States.get(panel.querySelector('.tp-c4-map'))?.frame||panel.querySelector(id==='home'?'iframe.home-map-iframe':'iframe#googleMapFrame'));
 }
 const other=screen.querySelector('[data-tp-view="other"]');
 if(page==='home'||page==='nearby'){
  if(other.childNodes.length)other.replaceChildren();other.hidden=true;
 }else{
  other.innerHTML=({trip:tripPage,receipts:receiptPage,links:linksPage}[page])();if(page==='links')tpLinkIconMount(other);other.hidden=false;
 }
 tpSyncMapPreloads();
}
function tpMapRefreshActiveIfDue(){if(!document.hidden&&loc)tpSyncMapPreloads();}
/* Keep all saved itinerary stops in chronological order; equal times retain their order. */
function tpStopTimeMinutes(stop){
 const match=/^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/.exec(String(stop?.time||'').trim());
 if(!match)return Number.POSITIVE_INFINITY;
 const hours=Number(match[1]);
 return hours<24?hours*60+Number(match[2]):Number.POSITIVE_INFINITY;
}
function tpSortStopsByTime(){
 let changed=false;
 for(const d of data.days){
  if(!Array.isArray(d.stops)||d.stops.length<2)continue;
  const before=d.stops.slice();
  d.stops.sort((a,b)=>{
   const aTime=tpStopTimeMinutes(a),bTime=tpStopTimeMinutes(b);
   return aTime===bTime?0:aTime-bTime;
  });
  if(!changed&&d.stops.some((stop,i)=>stop!==before[i]))changed=true;
 }
 return changed;
}
/* Group adjacent chronological stops; retain indices for independent editing. */
function tpGroupStopsByTime(items){
 const groups=[];
 (items||[]).forEach((stop,index)=>{
  const minutes=tpStopTimeMinutes(stop);
  const key=Number.isFinite(minutes)?'time:'+minutes:'raw:'+String(stop?.time||'').trim();
  const prev=groups[groups.length-1];
  const entry={stop,index};
  if(prev&&prev.key===key)prev.entries.push(entry);
  else groups.push({key,time:stop?.time||'--:--',entries:[entry]});
 });
 return groups;
}
function render(){
  if(tpSortStopsByTime())persist();
  releaseReceiptThumbnails();
  closeSettingsDropdown();
  nearbyRequest++; if(nearbyAbortController)nearbyAbortController.abort();
  const names=[['home','首頁','home'],['trip','行程','calendar'],['nearby','附近','map'],['receipts','收據','receipt'],['links','其他','layout-grid']];
  $('nav').innerHTML='<span class="tp-nav-magnet" aria-hidden="true"></span>'+names.map(([id,name,ic])=>`<button class="${page===id?'active':''}" data-page="${id}">${icon(ic)}${name}</button>`).join('');
  tpNavSetMagnet(names.findIndex(([id])=>id===page),true);
  tpNavEnableSwipe();
  tpMapRenderPanels();
  if(page==='trip')setupTripDateScroller();
  if(page==='links'){const v=$('tpOtherCatViewport');if(v){v.scrollLeft=tpOtherCategoryScroll;tpOtherBindCategory(v);}}
  if(page==='receipts'){tpFxInit();loadReceipts();}
  if(page==='home')void tpFlightMaybeRefresh();
  if(typeof tpHomeCdTick==='function')tpHomeCdTick();
}
function setupTripDateScroller(){
 const track=$('tripDateScroller');if(!track)return;
 const hourToggle=$('tripHourToggle');if(hourToggle)hourToggle.addEventListener('click',()=>{tpSetHourFormat(tpManageHourFormat===24?12:24);tpSyncVisibleHourFormat();});
 if(tripDaySnapTimer){clearTimeout(tripDaySnapTimer);tripDaySnapTimer=null;}
 tripDayAligning=false;
 track.scrollLeft=tripDayScroll;
 track.addEventListener('scroll',()=>{
  tripDayScroll=track.scrollLeft;
  if(tripDayAligning)return;
  clearTimeout(tripDaySnapTimer);
  tripDaySnapTimer=setTimeout(()=>{
   if(!track.isConnected)return;
   const unit=track.clientWidth/6;if(!unit)return;
   const target=Math.max(0,Math.min(track.scrollWidth-track.clientWidth,Math.round(track.scrollLeft/unit)*unit));
   if(Math.abs(target-track.scrollLeft)<1)return;
   tripDayAligning=true;
   track.scrollTo({left:target,behavior:'smooth'});
   setTimeout(()=>{tripDayAligning=false;if(track.isConnected)tripDayScroll=track.scrollLeft;},400);
  },180);
 },{passive:true});
}
/* Shared minimal expand control: only groups with more than two stops receive a button. */
function tpExpandArrow(hiddenCount){
 return '<button type="button" class="tp-expand-arrow" data-action="toggleTripExtra" data-extra-count="'+hiddenCount+'" aria-expanded="false" aria-label="展開其餘 '+hiddenCount+' 個行程">'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button>';
}
function itineraryTimeline(items,cls='trip-stop',useTripHours=false){
 return '<div class="trip-timeline '+(cls==='today-stop'?'home-timeline':'')+'">'+tpGroupStopsByTime(items).map(group=>{
  const display=useTripHours?tpManageDisplayTime(group.time):String(group.time||'--:--');
  const parts=display.split(' ');
  const timeMarkup='<span>'+escapeHtml(parts[0])+(parts[1]?'<small class="tp-trip-period">'+escapeHtml(parts[1])+'</small>':'')+'</span>';
  const shown=group.entries.slice(0,2).map(({stop})=>stopRow(stop,cls,true)).join('');
  const hiddenCount=group.entries.length-2;
  const collapsed=hiddenCount>0
   ?'<div class="tp-group-extra" hidden>'+group.entries.slice(2).map(({stop})=>stopRow(stop,cls,true)).join('')+'</div>'+tpExpandArrow(hiddenCount)
   :'';
  return '<div class="trip-timeline-item tp-time-group"><div class="tp-time-cell"><div class="trip-timeline-time">'+timeMarkup+'<svg class="tp-time-svg-frame" aria-hidden="true"><rect/></svg></div><svg class="tp-outline-node" viewBox="0 0 13 13" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5.75" fill="white" stroke="black" stroke-width="1"/><circle class="tp-outline-node-center" cx="6.5" cy="6.5" r="2.5"/></svg></div>'+
   '<div class="tp-group-stops">'+shown+collapsed+'</div></div>';
 }).join('')+'</div>';
}

/* JMA live weather advisories — read-only; nearby municipality is estimated from JMA area centres. */
const specialInfoTestLocation=new URLSearchParams(window.location.search).get('testSpecialInfo');
const specialInfoDemoCases={earthquake:{label:'地震',text:'熊本 · 地震 震度3',url:'https://www.jma.go.jp/jma/menu/20260728_kumamoto_jishin.html'},rain:{label:'暴雨',text:'宮崎 · 大雨警報',url:jmaWarningLink('450000')},snow:{label:'暴雪',text:'札幌 · 大雪警報',url:jmaWarningLink('016000')}};
const specialInfoDemo=specialInfoTestLocation?.startsWith('demo-')?specialInfoDemoCases[specialInfoTestLocation.slice(5)]:null;
const specialInfoTestPoint=specialInfoTestLocation==='kumamoto-quake'?{lat:32.30,lng:130.50}:specialInfoTestLocation==='nobeoka'?{lat:32.5823,lng:131.6650}:specialInfoTestLocation==='oshima'?{lat:34.7494,lng:139.3600}:specialInfoTestLocation==='sapporo'?{lat:43.0618,lng:141.3545}:null;
const specialInfoTestLabel=specialInfoTestLocation==='kumamoto-quake'?'熊本天草・芦北':specialInfoTestLocation==='nobeoka'?'宮崎縣延岡':specialInfoTestLocation==='oshima'?'伊豆大島':specialInfoTestLocation==='sapporo'?'札幌':'';
let specialInfo={text:specialInfoDemo?specialInfoDemo.text:specialInfoTestPoint?specialInfoTestLabel+'測試模式 · 正在查詢警報…':'啟用定位後查看當地警報／注意報',url:specialInfoDemo?.url||'https://www.jma.go.jp/bosai/warning/'};
let jmaAreaCache=null,specialInfoCheckedAt=0,specialInfoRequest=0;
const jmaWarningNames={
 '33':['大雨特別警報',5],'43':['大雨危險警報',4],'03':['大雨警報',3],'10':['大雨注意報',2],
 '39':['土砂災害特別警報',5],'49':['土砂災害危險警報',4],'09':['土砂災害警報',3],'29':['土砂災害注意報',2],
 '38':['高潮特別警報',5],'48':['高潮危險警報',4],'08':['高潮警報',3],'19':['高潮注意報',2],
 '32':['暴風雪特別警報',5],'02':['暴風雪警報',3],'13':['風雪注意報',2],
 '35':['暴風特別警報',5],'05':['暴風警報',3],'15':['強風注意報',2],
 '36':['大雪特別警報',5],'06':['大雪警報',3],'12':['大雪注意報',2],
 '37':['波浪特別警報',5],'07':['波浪警報',3],'16':['波浪注意報',2],
 '14':['雷注意報',2],'17':['融雪注意報',2],'20':['濃霧注意報',2],
 '21':['乾燥注意報',2],'22':['雪崩注意報',2],'23':['低溫注意報',2],
 '24':['霜注意報',2],'25':['結冰注意報',2],'26':['積雪附著注意報',2],'27':['其他注意報',2]
};
function specialInfoSvg(kind){
 const cloud='<path d="M15 37H48A9 9 0 0 0 49 19.1 17 17 0 0 0 17 22a7.5 7.5 0 0 0-2 15Z" fill="currentColor"/>';
 const icons={
  quake:'<path fill="currentColor" fill-rule="evenodd" d="M32 4 64 36.5 59.3 41.3 54 36V60H36.8L40.8 48.5 30.7 44.9 34.4 25.2 22.3 46.3 32.7 49.7 27 60H10V36L4.7 41.3 0 36.5Z"/>',
  rain:cloud+'<g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M16 43 12 52M27 43 23 52M38 43 34 52M49 43 45 52"/><path d="M19 55 17 60M30 55 28 60M41 55 39 60"/></g>',
  snow:cloud+'<g stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M21 43v17M14 47l14 9M14 56l14-9M43 43v17M36 47l14 9M36 56l14-9"/></g>'
 };
 return '<svg viewBox="0 0 64 64" width="17" height="17" fill="none" aria-hidden="true" style="vertical-align:-3px;flex:none;margin-right:4px">'+(icons[kind]||icons.quake)+'</svg>';
}
function specialInfoKinds(message){
 const kinds=[];
 if(/地震/.test(message))kinds.push('quake');
 if(/大雨/.test(message))kinds.push('rain');
 if(/大雪|暴風雪/.test(message))kinds.push('snow');
 return kinds;
}
function specialInfoMarkup(message){
 return escapeHtml(message);
}
function specialInfoRightIcons(message){
 const kinds=specialInfoKinds(message);
 return kinds.length?kinds.map(specialInfoSvg).join(''):'';
}
function setSpecialInfo(message,link){
 specialInfo={text:message,url:link||'https://www.jma.go.jp/bosai/warning/'};
 const detail=$('specialInfoDetail'),anchor=$('specialInfoLink');
 if(detail){detail.textContent=message;detail.title=message;}
 if(anchor){anchor.href=specialInfo.url;const right=$('specialInfoRightIcons');if(right)right.innerHTML=specialInfoRightIcons(message);}
}
async function fetchJmaJson(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),11000);
 try{
  const response=await fetch(url,{signal:controller.signal,cache:'no-store'});
  if(!response.ok)throw Error('日本氣象廳 HTTP '+response.status);
  return await response.json();
 }finally{clearTimeout(timer);}
}
function jmaAreaData(){
 if(!jmaAreaCache)jmaAreaCache=Promise.all([
  fetchJmaJson('https://www.jma.go.jp/bosai/common/const/area.json'),
  fetchJmaJson('https://www.jma.go.jp/bosai/common/const/xy.json')
 ]).catch(error=>{jmaAreaCache=null;throw error;});
 return jmaAreaCache;
}
function jmaOfficeFor(class20,areas){
 let code=String(class20);
 for(let i=0;i<5;i++){
  if(areas.offices?.[code])return code;
  const entry=areas.class20s?.[code]||areas.class15s?.[code]||areas.class10s?.[code];
  if(!entry?.parent)return '';
  code=String(entry.parent);
 }
 return '';
}
function jmaNearestArea(position,areas,xy){
 const rad=Math.PI/180,lat=position.lat*rad,lng=position.lng*rad;
 let best=null;
 for(const [code,coordinates] of Object.entries(xy.class20s||{})){
  if(!areas.class20s?.[code]||!Array.isArray(coordinates)||coordinates.length<2)continue;
  const a=Number(coordinates[0])*rad,b=Number(coordinates[1])*rad;
  if(!Number.isFinite(a)||!Number.isFinite(b))continue;
  const dLat=a-lat,dLng=b-lng;
  const h=Math.sin(dLat/2)**2+Math.cos(lat)*Math.cos(a)*Math.sin(dLng/2)**2;
  const distance=6371*2*Math.asin(Math.min(1,Math.sqrt(h)));
  if(!best||distance<best.km)best={code,km:distance,name:areas.class20s[code].name};
 }
 if(!best||best.km>75)return null;
 const office=jmaOfficeFor(best.code,areas);
 return office?{...best,office}:null;
}
function jmaActiveWarnings(reports,areaCode){
 if(!Array.isArray(reports)||!reports.length)throw Error('警報資料格式不符');
 let incomplete=false,recent=0;
 const active=new Map();
 for(const report of reports){
  if(!report||!report.warning||!Array.isArray(report.warning.class20Items)){incomplete=true;continue;}
  const stamp=Date.parse(report.reportDatetime||'');
  if(Number.isFinite(stamp))recent=Math.max(recent,stamp);
  const item=report.warning.class20Items.find(row=>String(row.areaCode)===areaCode);
  if(!item||!Array.isArray(item.kinds)||!item.kinds.length){incomplete=true;continue;}
  for(const kind of item.kinds){
   const status=kind?.status,code=String(kind?.code||'');
   if(status==='発表'||status==='継続'){
    if(!code){incomplete=true;continue;}
    const known=jmaWarningNames[code];
    active.set(code,{label:known?.[0]||'未識別警報（'+code+'）',priority:known?.[1]||1});
    if(!known)incomplete=true;
   }else if(status!=='解除'&&status!=='発表警報・注意報はなし'){
    incomplete=true;
   }
  }
 }
 if(!recent||recent>Date.now()+3600000||Date.now()-recent>60*86400000)incomplete=true;
 return {active:[...active.values()].sort((a,b)=>b.priority-a.priority),incomplete};
}
function jmaWarningLink(office){
 return /^\d{6}$/.test(String(office||''))?'https://www.jma.go.jp/bosai/warning/#lang=ja&area_type=offices&area_code='+office:'https://www.jma.go.jp/bosai/warning/';
}
function jmaQuakeLink(quake){
 const report=String(quake?.reportId||''),eid=String(quake?.eid||'');
 if(/^\d{14}$/.test(report))return 'https://www.data.jma.go.jp/multi/quake/quake_detail.html?eventID='+report+'&lang=jp';
 if(/^\d{14}$/.test(eid))return 'https://www.jma.go.jp/bosai/map.html#elem=int&contents=earthquake_map&id='+eid;
 return 'https://www.data.jma.go.jp/multi/quake/index.html?lang=jp';
}
function localQuakeSummary(rows,point){
 if(!Array.isArray(rows))throw Error('地震資料格式不符');
 const seen=new Set(),now=Date.now(),events=[];
 for(const row of rows){
  if(!row||!row.eid||seen.has(row.eid))continue;
  const timestamp=Date.parse(row.at||'');
  if(!Number.isFinite(timestamp)||timestamp>now+300000||now-timestamp>24*3600000)continue;
  const match=String(row.cod||'').match(/^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/);
  if(!match)continue;
  const toDegrees=value=>{const v=Math.abs(Number(value)),deg=Math.floor(v/100);return Math.sign(Number(value))*(deg+(v-deg*100)/60);};
  const lat=toDegrees(match[1]),lng=toDegrees(match[2]);
  if(!Number.isFinite(lat)||!Number.isFinite(lng))continue;
  const rad=Math.PI/180,a=point.lat*rad,b=lat*rad;
  const h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin((lng-point.lng)*rad/2)**2;
  const km=6371*2*Math.asin(Math.min(1,Math.sqrt(h)));
  if(km>150)continue;
  seen.add(row.eid);
  events.push({timestamp,region:String(row.anm||'震央附近'),maxi:String(row.maxi||''),eid:String(row.eid),reportId:String(row.ctt||'')});
 }
 events.sort((a,b)=>b.timestamp-a.timestamp);
 return events[0]||null;
}
async function fetchSpecialInfo(){
 if(specialInfoDemo){setSpecialInfo(specialInfoDemo.text,specialInfoDemo.url);return;}
 if(!loc&&!specialInfoTestPoint)return;
 const point=specialInfoTestPoint||{lat:loc.lat,lng:loc.lng},request=++specialInfoRequest;
 specialInfoCheckedAt=Date.now();
 setSpecialInfo('正在查詢地震、暴雨及暴雪…');
 if(point.lat<20||point.lat>46.5||point.lng<122||point.lng>155){
  setSpecialInfo('目前只支援日本地區資訊');return;
 }
 const testPrefix=specialInfoTestPoint?'【'+specialInfoTestLabel+'模擬】':'';
 const items=[],links=[];
 let failed=false,areaName=placeName||'附近地區';
 const [weatherResult,quakeResult]=await Promise.allSettled([
  (async()=>{
   const [areas,xy]=await jmaAreaData();
   const nearest=jmaNearestArea(point,areas,xy);
   if(!nearest)throw Error('找不到對應地區');
   const reports=await fetchJmaJson('https://www.jma.go.jp/bosai/warning/data/r8/'+nearest.office+'.json');
   const result=jmaActiveWarnings(reports,nearest.code);
   return {nearest,result};
  })(),
  fetchJmaJson('https://www.jma.go.jp/bosai/quake/data/list.json')
 ]);
 if(request!==specialInfoRequest)return;
 if(weatherResult.status==='fulfilled'){
  const {nearest,result}=weatherResult.value;
  areaName=String(nearest.name||areaName);
  const relevant=result.active.filter(w=>/^(大雨|大雪|暴風雪)/.test(w.label));
  for(const warning of relevant.slice(0,2)){
   items.push(areaName+' · '+warning.label);
  }
  if(result.incomplete)failed=true;
  links.push(jmaWarningLink(nearest.office));
 }else{failed=true;console.warn('Travel Pocket warning:',weatherResult.reason);}
 if(quakeResult.status==='fulfilled'){
  try{
   const quake=localQuakeSummary(quakeResult.value,point);
   if(quake){
    const label=quake.region.replace(/県/g,'縣').replace(/東京都/g,'東京').replace(/北海道/g,'北海道').replace(/近海/g,'近海');
    items.unshift(label+' · 地震'+(quake.maxi?' 震度'+quake.maxi:''));
    links.unshift(jmaQuakeLink(quake));
   }
  }catch(error){failed=true;console.warn('Travel Pocket quake parse:',error);}
 }else{failed=true;console.warn('Travel Pocket quake:',quakeResult.reason);}
 if(items.length){
  setSpecialInfo(testPrefix+items.join(' ｜ ')+(failed?' · 部分資料未核實':''),links[0]);
 }else if(failed){
  setSpecialInfo(testPrefix+areaName+' · 資料暫未能完整確認');
 }else{
  setSpecialInfo('暫時沒有資訊',links[0]);
 }
}
function refreshSpecialInfoIfDue(){
 if(!document.hidden&&!specialInfoDemo&&(loc||specialInfoTestPoint)&&Date.now()-specialInfoCheckedAt>=15*60*1000)fetchSpecialInfo();
}


let tpFlightDirection='out',tpFlightExpanded=false;
const tpFlightInfo={out:{code:'CX584',date:'2027/01/09',from:'HKG',to:'CTS',dep:'10:25',arr:'16:00'},back:{code:'CX587',date:'2027/01/16',from:'CTS',to:'HKG',dep:'19:05',arr:'23:55'}};
function tpFlightIcon(kind){const paths={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',plane:'<path d="M47 8.5c2.8-2.8 7.2-2.8 9.5-.5s2.3 6.7-.5 9.5L42 31.5l7 21.2-5.8 5.8-12.7-17.4-12.1 12.1 1.3 7.1-4.4 2.5-6.1-9.4-9.4-6.1 2.5-4.4 7.1 1.3 12.1-12.1L4.1 19.4l5.8-5.8L31.1 20.6Z" transform="translate(3 -2) scale(.91)"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',ticket:'<path d="M3 8V5h18v3a3 3 0 0 0 0 6v5H3v-5a3 3 0 0 0 0-6Z"/><path d="M13 5v14" stroke-dasharray="2 2"/>',terminal:'<rect x="4" y="2" width="16" height="20" rx="1.5"/><path d="M9 22v-5h6v5M8 6h2m4 0h2M8 10h2m4 0h2M8 14h2m4 0h2"/>',checkin:'<rect x="3" y="10" width="18" height="5" rx="1"/><path d="M5 15v6m14-6v6M3 21h18M12 10V7"/><rect x="8" y="2" width="8" height="5" rx="1"/>',gate:'<path d="M5 21V3h14v18M9 21V7h6v14M13 14h.01"/>',luggage:'<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 20v2m6-2v2M9 11v5m6-5v5"/>'};return '<svg class="tp-flight-svg" viewBox="0 0 '+(kind==='plane'?'64 64':'24 24')+'" aria-hidden="true">'+(paths[kind]||paths.plane)+'</svg>';}
const tpFlightPending={out:false,back:false},tpFlightProblem={out:'',back:''},tpFlightRetryAt={out:0,back:0},tpFlightManualAt={out:0,back:0};
function tpFlightConfig(dir){
 const fallback=tpFlightInfo[dir];
 const saved=data.flightPrefs?.[dir]||{};
 const code=String(saved.code||fallback.code).trim().toUpperCase().replace(/\s+/g,'');
 const date=String(saved.date||fallback.date.replace(/\//g,'-'));
 return {code,date,original:fallback};
}

function tpFlightApiKey(){try{return localStorage.getItem('tp-aerodatabox-key')||'';}catch{return '';}}

function tpFlightConfigured(){return !!tpFlightApiKey();}

function tpFlightReadCache(){
 let obj={};
 try{obj=JSON.parse(localStorage.getItem('tp-flight-cache-v1')||'{}')||{};}catch{}
 const age=7*24*60*60*1000;
 for(const dir of ['out','back'])if(obj[dir]&&(!Number.isFinite(obj[dir].fetchedAt)||Date.now()-obj[dir].fetchedAt>age||obj[dir].fetchedAt>Date.now()+3600000))delete obj[dir];
 return obj;
}

const tpFlightMinute=60000,tpFlightHour=3600000;
function tpFlightFormatUpdate(ts,now=Date.now()){
 if(!Number.isFinite(ts))return '尚未更新';
 const d=new Date(ts),n=new Date(now),pad=v=>String(v).padStart(2,'0');
 return (d.toDateString()===n.toDateString()?'今日':(d.getFullYear()===n.getFullYear()?'':d.getFullYear()+'/')+(d.getMonth()+1)+'/'+d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());
}
function tpFlightDeparture(cfg,flight){
 for(const t of [flight?.departure?.revisedTime,flight?.departure?.scheduledTime]){
  if(!t)continue;
  for(const v of [t.utc,t.local]){
   if(!v)continue;
   let raw=String(v).replace(' ','T');
   if(v===t.utc&&!/(?:Z|[+-][0-9]{2}:?[0-9]{2})$/i.test(raw))raw+='Z';
   if(!/(?:Z|[+-][0-9]{2}:?[0-9]{2})$/i.test(raw))continue;
   const parsed=Date.parse(raw);if(Number.isFinite(parsed))return parsed;
  }
 }
 if(cfg.code===cfg.original.code&&cfg.date===cfg.original.date.replace(/\//g,'-')){
  const zone=cfg.original.from==='HKG'?'+08:00':cfg.original.from==='CTS'?'+09:00':null;
  if(zone)return Date.parse(cfg.date+'T'+cfg.original.dep+':00'+zone);
 }
 return NaN;
}
function tpFlightPlan(cfg,cache,now=Date.now()){
 const same=cache?.query===cfg.code+'|'+cfg.date,flight=same?cache.flight:null,last=same?cache.fetchedAt:0;
 const state=String(flight?.status||'').toLowerCase().replace(/[^a-z]/g,'');
 if(['departed','enroute','active','airborne','arrived','landed','cancelled','canceled','diverted'].includes(state))return {stopped:true,at:null};
 const dep=tpFlightDeparture(cfg,flight),H=tpFlightHour,M=tpFlightMinute;
 if(!Number.isFinite(dep)){
  const day=Date.parse(cfg.date+'T00:00:00');
  if(!Number.isFinite(day)||now>day+48*H)return {stopped:true,at:null};
  const start=day-24*H;
  return {at:!last||last<start?start:Math.max(day,last+H*(now<day?6:1)),unknown:true};
 }
 const start=dep-24*H,h10=dep-10*H,h2=dep-2*H,h1=dep-H;
 if(now>dep+6*H)return {stopped:true,at:null};
 if(now<start||!last||last<start)return {at:start};
 if(now<h10)return {at:h10};
 if(now<h2)return {at:last<h10?h10:Math.min(last+H,h2)};
 if(now<h1)return {at:last<h2?h2:Math.min(last+30*M,h1)};
 if(now<dep)return {at:last<h1?h1:Math.min(last+10*M,dep)};
 return {at:last<dep?dep:last+10*M};
}
function tpFlightNextLabel(dir,now=Date.now()){
 if(!tpFlightConfigured())return '尚未設定 API Key';
 if(tpFlightPending[dir])return '更新中…';
 const p=tpFlightPlan(tpFlightConfig(dir),tpFlightReadCache()[dir],now);
 if(p.stopped)return '已停止自動更新';
 const at=Math.max(p.at,tpFlightRetryAt[dir]||0);
 return at<=now?'待更新':tpFlightFormatUpdate(at,now);
}
function tpFlightSyncSettings(){
 const form=document.getElementById('tpFlightSettingsForm');if(!form)return;
 for(const dir of ['out','back']){
  const el=form.querySelector('[data-flight-next="'+dir+'"]');if(el)el.textContent=tpFlightNextLabel(dir);
 }
 const choice=form.querySelector('#tpFlightRefreshDir'),btn=form.querySelector('[data-action="tpFlightRefresh"]');
 if(btn&&choice){const pending=tpFlightPending[choice.value];btn.disabled=!!pending;btn.textContent=pending?'更新中…':'立即更新';}
 const note=form.querySelector('[data-flight-refresh-status]');
 if(note){const dir=choice?.value||'out',cfg=tpFlightConfig(dir),v=tpFlightReadCache()[dir];note.textContent=tpFlightProblem[dir]||('上次成功查詢：'+tpFlightFormatUpdate(v?.query===cfg.code+'|'+cfg.date?v.fetchedAt:undefined));}
}
function tpFlightAutoTick(){
 if(document.hidden)return;
 for(const dir of ['out','back'])void tpFlightMaybeRefresh(false,dir);
 tpFlightSyncSettings();
}

function tpFlightStatusLabel(status,quality){
 const state=String(status||'').toLowerCase().replace(/[^a-z]/g,'');
 const names={arrived:'已抵達',departed:'已起飛',enroute:'飛行中',active:'飛行中',airborne:'飛行中',boarding:'登機中',checkin:'辦理登機',delayed:'延誤',cancelled:'已取消',canceled:'已取消',diverted:'已轉降',expected:'預計起飛',scheduled:'預定航班',unknown:'待確認'};
 return names[state]||(status?String(status):quality?.includes('Live')?'已更新':'預定航班');
}

function tpFlightLocalTime(value){
 const raw=String(value?.local||'');
 return raw.match(/(?:T| )(\d{2}:\d{2})/)?.[1]||'';
}

function tpFlightCheckIn(value){
 if(!value)return '待公布';
 const parts=String(value).toUpperCase().split(/[,\s;/]+/).map(s=>s.replace(/[^A-Z]/g,'')).filter(s=>/^[A-Z]{1,2}$/.test(s));
 return [...new Set(parts)].join('、')||'待公布';
}

function tpFlightCard(){
 const dir=tpFlightDirection,cfg=tpFlightConfig(dir);
 const cache=tpFlightReadCache()[dir];
 const same=cache?.query===cfg.code+'|'+cfg.date;
 const f=same?cache.flight:null;
 const dep=f?.departure||{},arr=f?.arrival||{};
 const changed=cfg.code!==cfg.original.code||cfg.date.replace(/-/g,'/')!==cfg.original.date;
 const from=dep.airport?.iata||(changed?'--':cfg.original.from);
 const to=arr.airport?.iata||(changed?'--':cfg.original.to);
 const depTime=tpFlightLocalTime(dep.revisedTime)||tpFlightLocalTime(dep.scheduledTime)||(changed?'--:--':cfg.original.dep);
 const arrTime=tpFlightLocalTime(arr.revisedTime)||tpFlightLocalTime(arr.scheduledTime)||(changed?'--:--':cfg.original.arr);
 const gate=dir==='out'?dep.gate:arr.gate;
 const term=dir==='out'?dep.terminal:arr.terminal;
 const status=f?tpFlightStatusLabel(f.status,dep.quality||arr.quality):tpFlightPending[dir]?'查詢中':tpFlightProblem[dir]?'連線失敗':same?'暫無資料':tpFlightConfigured()?'待更新':'未連接';
 const checkIn=tpFlightCheckIn(dep.checkInDesk);
 const fields=[['ticket','預訂參考編號','EP2YRI'],['terminal',dir==='out'?'出發航廈':'抵達航廈',term||'待公布'],['gate',dir==='out'?'登機閘口':'抵達閘口',gate||'待公布'],dir==='out'?['checkin','登記行段',checkIn]:['luggage','行李轉盤',arr.baggageBelt||'待公布']];
 const carrier=cfg.code.startsWith('CX')?'國泰航空':f?.airline?.name||'航班';
 const liveNumber=String(f?.number||'').replace(/\s+/g,'').toUpperCase();
 const updateClock=tpFlightExpanded?'<button type="button" class="tp-flight-clock-btn" data-action="tpFlightLastUpdate" aria-label="查看上次更新時間" title="查看上次更新時間">'+tpFlightIcon('clock')+'</button>':'';
 const operator=f&&liveNumber&&liveNumber!==cfg.code?'<div class="tp-flight-source">實際執飛：'+escapeHtml(f.airline?.name||'')+' '+escapeHtml(f.number||'')+'</div>':'';
 const attribution=f?' <a class="tp-flight-source-link" href="https://aerodatabox.com/" target="_blank" rel="noopener noreferrer">AeroDataBox</a>':'';
 return `<section class="glass tp-flight" aria-label="航班動態"><div class="tp-flight-top"><span class="tp-flight-title tp-receipt-layout-b"><span class="tp-receipt-info-icon tp-home-title-icon" aria-hidden="true">${tpFlightIcon('plane')}</span><span class="tp-receipt-info-text tp-home-title-text"><span class="tp-receipt-compact-title">航班動態</span><span class="tp-receipt-subtitle tp-flight-title-date">${escapeHtml(cfg.date.replace(/-/g,'/'))}</span></span></span><div class="tp-flight-tabs"><button type="button" data-action="tpFlightOut" class="tp-flight-tab ${dir==='out'?'active':''}" aria-pressed="${dir==='out'}">去程</button><button type="button" data-action="tpFlightBack" class="tp-flight-tab ${dir==='back'?'active':''}" aria-pressed="${dir==='back'}">回程</button></div></div><div class="tp-flight-meta"><span class="tp-flight-meta-text">${escapeHtml(carrier)} ${escapeHtml(cfg.code)}${attribution}</span><div class="tp-flight-status-tools"><span class="tp-flight-status${status==='未連接'?' tp-flight-status-unconnected':''}">${escapeHtml(status)}</span>${updateClock}</div></div><div class="tp-flight-main"><div class="tp-flight-route"><div class="tp-flight-stop"><span class="tp-flight-airport">${escapeHtml(from)}</span><span class="tp-flight-time">${escapeHtml(depTime)}</span></div><span class="tp-flight-arrow">${tpFlightIcon('arrow')}</span><div class="tp-flight-stop"><span class="tp-flight-airport">${escapeHtml(to)}</span><span class="tp-flight-time">${escapeHtml(arrTime)}</span></div></div><div class="tp-flight-right"><div class="tp-flight-gate"><span class="tp-flight-gate-label">閘口</span><span class="tp-flight-gate-value">${escapeHtml(gate||'--')}</span></div><button type="button" class="tp-flight-expand" data-action="tpFlightExpand" aria-label="${tpFlightExpanded?'收起航班資訊':'展開航班資訊'}" aria-expanded="${tpFlightExpanded}">${tpFlightIcon(tpFlightExpanded?'up':'down')}</button></div></div>${tpFlightExpanded?'<div class="tp-flight-details">'+fields.map(([ic,label,value])=>'<div class="tp-flight-detail"><div class="tp-flight-detail-label">'+tpFlightIcon(ic)+escapeHtml(label)+'</div><div class="tp-flight-detail-value">'+escapeHtml(value)+'</div></div>').join('')+'</div>'+operator+(tpFlightProblem[dir]?'<div class="tp-flight-source">'+escapeHtml(tpFlightProblem[dir])+'</div>':''):''}</section>`;
}


function tpFlightDateLabel(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');
 return m?m[1]+'/'+Number(m[2])+'/'+Number(m[3]):'選擇日期';
}
function tpFlightCalendarRender(shell,year,month){
 const popup=shell.querySelector('.tp-flight-calendar'),input=shell.querySelector('input[name]');
 if(!popup||!input)return;
 const start=new Date(year,month,1),y=start.getFullYear(),m=start.getMonth();
 const count=new Date(y,m+1,0).getDate(),offset=start.getDay();
 const selected=input.value;
 const pad=n=>String(n).padStart(2,'0');
 const weekdays=['日','一','二','三','四','五','六'];
 let cells=weekdays.map(d=>'<span>'+d+'</span>').join('');
 cells+='<span></span>'.repeat(offset);
 for(let d=1;d<=count;d++){
  const value=y+'-'+pad(m+1)+'-'+pad(d);
  cells+='<button type="button" data-flight-pick="'+value+'" aria-pressed="'+(value===selected)+'">'+d+'</button>';
 }
 popup.dataset.year=y;popup.dataset.month=m;
 popup.innerHTML='<div class="tp-flight-calendar-head"><button type="button" data-flight-month="-1" aria-label="上個月">‹</button><strong>'+y+'年 '+(m+1)+'月</strong><button type="button" data-flight-month="1" aria-label="下個月">›</button></div><div class="tp-flight-calendar-grid">'+cells+'</div>';
}
document.addEventListener('click',event=>{
 const trigger=event.target.closest('#tpFlightSettingsForm .tp-flight-date-trigger');
 const change=event.target.closest('#tpFlightSettingsForm [data-flight-month],#tpFlightSettingsForm [data-flight-pick]');
 const all=document.querySelectorAll('#tpFlightSettingsForm .tp-flight-date-card');
 if(trigger){
  const shell=trigger.closest('.tp-flight-date-card'),popup=shell.querySelector('.tp-flight-calendar'),open=popup.hidden;
  all.forEach(el=>{el.querySelector('.tp-flight-calendar').hidden=true;el.querySelector('.tp-flight-date-trigger').setAttribute('aria-expanded','false')});
  if(open){
   const input=shell.querySelector('input[name]'),match=/^(\d{4})-(\d{2})-\d{2}$/.exec(input.value);
   const now=new Date();
   tpFlightCalendarRender(shell,match?Number(match[1]):now.getFullYear(),match?Number(match[2])-1:now.getMonth());
   popup.hidden=false;trigger.setAttribute('aria-expanded','true');
  }
 }else if(change){
  const shell=change.closest('.tp-flight-date-card'),popup=shell.querySelector('.tp-flight-calendar');
  if(change.dataset.flightMonth){
   tpFlightCalendarRender(shell,Number(popup.dataset.year),Number(popup.dataset.month)+Number(change.dataset.flightMonth));
  }else{
   const input=shell.querySelector('input[name]');
   input.value=change.dataset.flightPick;
   shell.querySelector('.tp-flight-date-label').textContent=tpFlightDateLabel(input.value);
   popup.hidden=true;shell.querySelector('.tp-flight-date-trigger').setAttribute('aria-expanded','false');
  }
 }else if(!event.target.closest('#tpFlightSettingsForm .tp-flight-calendar')){
  all.forEach(el=>{el.querySelector('.tp-flight-calendar').hidden=true;el.querySelector('.tp-flight-date-trigger').setAttribute('aria-expanded','false')});
 }
});

function tpFlightSettingsPanel(){
 const k=tpFlightApiKey(),out=tpFlightConfig('out'),back=tpFlightConfig('back');
 const next=(dir)=>'<div class="tp-flight-next-update"><span>下次更新</span><strong data-flight-next="'+dir+'">'+escapeHtml(tpFlightNextLabel(dir))+'</strong></div>';
 return `<section class="tp-flight-settings-card"><p class="muted tp-flight-intro">API Key 只儲存在本機瀏覽器，不包含於 JSON 備份。</p><form id="tpFlightSettingsForm" class="tp-settings-form">
 <label for="tpApiKey">RapidAPI API Key</label><div class="tp-settings-api-wrap"><input id="tpApiKey" name="apiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k?'已儲存 · 輸入新 Key 可更換':'貼上 RapidAPI Key'}"><button type="button" class="tp-settings-api-eye" data-action="tpToggleApiKey" aria-label="顯示 API Key" aria-pressed="false"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><p class="muted tp-flight-key-note">Key 狀態：${k?'已儲存（末 4 位 '+escapeHtml(k.slice(-4))+'）':'尚未設定'}。</p>
 <div class="tp-flight-settings-grid">
 <fieldset class="tp-flight-leg"><legend><svg class="icon tp-flight-leg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22h20"/><path d="M2 16l7.5 2 9.8-6.2a2.3 2.3 0 0 0-2.5-3.9l-4.5 2.8-5.6-4.4-2.5 1.5 4 5.1-3.5 2.2-2.7-1.3L1 15z"/></svg> 去程航班</legend><div class="tp-flight-leg-grid">
 <div><label for="tpOutCode">航班編號</label><input id="tpOutCode" name="outCode" value="${escapeHtml(out.code)}" maxlength="12" required></div>
 <div><label for="tpOutDate">航班日期</label><span class="tp-flight-date-shell tp-flight-date-card"><input id="tpOutDate" name="outDate" type="hidden" value="${escapeHtml(out.date)}"><button type="button" class="tp-flight-date-trigger" data-flight-date="tpOutDate" aria-label="選擇航班日期" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg><span class="tp-flight-date-label">${tpFlightDateLabel(out.date)}</span></button><div class="tp-flight-calendar" hidden></div></span></div>
 </div>${next('out')}</fieldset>
 <fieldset class="tp-flight-leg"><legend><svg class="icon tp-flight-leg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22h20"/><path d="M2 10l7.5 7 10.5 1.2a2.3 2.3 0 0 0 .5-4.6l-5.2-.6-3.3-6.3-2.9.2 1.3 6.4-3.8-.4L5 10z"/></svg> 回程航班</legend><div class="tp-flight-leg-grid">
 <div><label for="tpBackCode">航班編號</label><input id="tpBackCode" name="backCode" value="${escapeHtml(back.code)}" maxlength="12" required></div>
 <div><label for="tpBackDate">航班日期</label><span class="tp-flight-date-shell tp-flight-date-card"><input id="tpBackDate" name="backDate" type="hidden" value="${escapeHtml(back.date)}"><button type="button" class="tp-flight-date-trigger" data-flight-date="tpBackDate" aria-label="選擇航班日期" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg><span class="tp-flight-date-label">${tpFlightDateLabel(back.date)}</span></button><div class="tp-flight-calendar" hidden></div></span></div>
 </div>${next('back')}</fieldset>
 </div>
 <div class="tp-flight-refresh-row"><select id="tpFlightRefreshDir" aria-label="選擇立即更新的航班"><option value="out" ${tpFlightDirection==='out'?'selected':''}>去程航班</option><option value="back" ${tpFlightDirection==='back'?'selected':''}>回程航班</option></select><button type="button" class="btn" data-action="tpFlightRefresh">立即更新</button></div><p data-flight-refresh-status aria-live="polite"></p>
 <div class="actions"><button class="btn primary" type="submit">儲存航班設定</button><button class="btn" type="button" data-action="tpFlightTest">測試去程查詢</button><button class="btn" type="button" data-action="tpFlightDeleteKey">刪除 API Key</button></div></form><p class="muted">使用免費方案時須標示 <a href="https://aerodatabox.com/" target="_blank" rel="noopener noreferrer">AeroDataBox</a> 資料來源。更換網站網域後，需重新設定本機 API Key。</p></section>`;
}

document.addEventListener('change',e=>{if(e.target.id==='tpFlightRefreshDir')tpFlightSyncSettings();});
function tpFlightShowLastUpdate(){
 const dir=tpFlightDirection,cfg=tpFlightConfig(dir),cache=tpFlightReadCache()[dir];
 const stamp=cache?.query===cfg.code+'|'+cfg.date?cache.fetchedAt:undefined;
 toast('上次更新：'+tpFlightFormatUpdate(stamp),true);
}
function tpFlightDismissUpdateToast(){
 const el=$('toast');
 if(el?.querySelector('.tp-flight-toast-content')){clearTimeout(toast.timer);el.remove();}
}
function tpFlightUpdateCard(){
 if(page!=='home')return;
 const card=$('screen')?.querySelector('.tp-flight');
 if(card)card.outerHTML=tpFlightCard();
}
async function tpFlightMaybeRefresh(force=false,dir=tpFlightDirection){
 const cfg=tpFlightConfig(dir);
 if(!tpFlightConfigured()||tpFlightPending[dir]||!/^([A-Z0-9]{2,4})\d{1,5}[A-Z]?$/.test(cfg.code)||!/^\d{4}-\d\d-\d\d$/.test(cfg.date))return;
 const key=cfg.code+'|'+cfg.date,cache=tpFlightReadCache()[dir];
 const now=Date.now();
 const days=(Date.parse(cfg.date+'T00:00:00Z')-now)/86400000;
 if(days>366||days < -366){tpFlightProblem[dir]='航班日期超出 API 的前後 365 天查詢範圍';return;}
 const plan=tpFlightPlan(cfg,cache,now);
 if(!force&&(document.hidden||plan.stopped||plan.at>now))return;
 if(!force&&tpFlightRetryAt[dir]>now)return;
 if(force&&now-tpFlightManualAt[dir]<30000){toast('請至少相隔 30 秒再重新查詢');return;}
 if(force)tpFlightManualAt[dir]=now;
 const apiKey=tpFlightApiKey();
 tpFlightPending[dir]=true;tpFlightProblem[dir]='';tpFlightSyncSettings();
 try{
  const url='https://aerodatabox.p.rapidapi.com/flights/number/'+encodeURIComponent(cfg.code)+'/'+cfg.date+'?withAircraftImage=false&withLocation=false';
  const headers={'Accept':'application/json','X-RapidAPI-Host':'aerodatabox.p.rapidapi.com','X-RapidAPI-Key':apiKey};
  const response=await fetch(url,{method:'GET',headers,cache:'no-store'});
  const body=await response.text();let payload;
  try{payload=JSON.parse(body);}catch{throw Error('API 回傳非 JSON 資料（HTTP '+response.status+'）');}
  if(!response.ok)throw Error('HTTP '+response.status+'：'+String(payload.message||payload.error||'請檢查 API 額度與設定').slice(0,180));
  const list=Array.isArray(payload)?payload:Array.isArray(payload.response)?payload.response:Array.isArray(payload.flights)?payload.flights:[payload];
  const matches=list.filter(x=>x&&typeof x==='object'&&x.departure&&x.arrival);
  const chosen=matches.find(x=>x.departure?.airport?.iata===cfg.original.from&&x.arrival?.airport?.iata===cfg.original.to)||matches[0]||null;
  const current=tpFlightConfig(dir);if(current.code+'|'+current.date!==key||tpFlightApiKey()!==apiKey)return;
  const full=tpFlightReadCache();full[dir]={query:key,flight:chosen,fetchedAt:Date.now()};
  localStorage.setItem('tp-flight-cache-v1',JSON.stringify(full));
  tpFlightRetryAt[dir]=0;
  if(force)toast(chosen?'航班查詢成功':'查詢成功，但暫無此航班資料');
 }catch(err){
  tpFlightProblem[dir]=String(err?.message||err).includes('Failed to fetch')?'無法連接 API，可能是網絡或 CORS 限制':String(err?.message||err);
  tpFlightRetryAt[dir]=Date.now()+15*60000;
  if(force)toast('航班 API：'+tpFlightProblem[dir]);
 }finally{
  tpFlightPending[dir]=false;
  if(page==='home')tpFlightUpdateCard();
  tpFlightSyncSettings();
 }
}
function tpWeatherStatus(){return weather&&(navigator.onLine===false||weatherError||Date.now()-tpWeatherAt>=900000)?'<div class="weather-cache-status">'+(navigator.onLine===false?'離線資料':'快取資料')+' · 上次更新 '+escapeHtml(new Date(tpWeatherAt).toLocaleString('zh-HK',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</div>':'';}
function tpWeatherPaint(){if(page!=='home')return;const card=document.querySelector('.compact-weather');if(!card)return;const t=document.createElement('template');t.innerHTML=homePage();const next=t.content.querySelector('.compact-weather');if(next&&card.innerHTML!==next.innerHTML)card.innerHTML=next.innerHTML;}
function homePage(){
 const d=data.days[day]||data.days[0]||{date:'',name:'',stops:[]},items=Array.isArray(d.stops)?d.stops:[];
 return `<div id="tpHomeCountdown" hidden></div><button class="glass weather compact-weather" data-action="weather">
  <div class="weather-main"><div class="weather-art">${icon(weatherIcon(weather))}</div>
   <div class="weather-temp-stack"><div class="temp">${weather?Math.round(weather.current.temperature_2m)+'°':'--°'}</div><div class="weather-temp-range"><span class="weather-temp-high">${weather&&Number.isFinite(Number(weather.daily?.temperature_2m_max?.[0]))?Math.round(Number(weather.daily.temperature_2m_max[0]))+'°':'--°'}</span><span class="weather-temp-low">${weather&&Number.isFinite(Number(weather.daily?.temperature_2m_min?.[0]))?Math.round(Number(weather.daily.temperature_2m_min[0]))+'°':'--°'}</span></div></div>
   <div class="weather-info"><div class="weather-title">${icon('pin')} <span class="weather-location-label">${escapeHtml((weather?(tpNamedPlace(tpWeatherPoint)||(tpIsNamedPlace(tpWeatherName)?tpWeatherName:'未能取得地點名稱')):placeName)||(loc?'正在取得地名…':'尚未定位'))}</span></div>
   <div class="muted">${weather?'<span class="weather-stat">'+icon('rain')+' 降雨 '+(weather.rainChance??'--')+'%</span><span class="weather-stat">'+icon('wind')+' 風速 '+weather.current.wind_speed_10m+' km/h</span>':weatherError||(locationBusy?'正在定位…':loc?'正在取得天氣…':'點擊啟用定位')}</div></div>
  </div>${weatherDetails?'<div class="weather-forecast">'+(weather?weatherForecastHtml():'正在取得天氣預報…')+tpWeatherStatus()+'</div>':''}
 </button>
 <div class="home-quick quick">${[['trip','calendar','行程'],['nearby','map','附近'],['receipts','receipt','收據'],['links','layout-grid','其他']].map(([p,ic,n])=>`<button data-page="${p}">${icon(ic)}${n}</button>`).join('')}
 <button type="button" data-action="hotelNav">${icon('hotel')}酒店</button></div>
 <section class="glass home-map-card"><div class="home-map-header"><span class="heading tp-receipt-layout-b"><span class="tp-receipt-info-icon tp-home-title-icon" aria-hidden="true">${icon('map')}</span><span class="tp-receipt-info-text tp-home-title-text"><span class="tp-receipt-compact-title">附近地圖</span><span class="tp-receipt-subtitle">探索附近的商店與景點</span></span></span><div class="home-category-controls"><button class="home-category-arrow prev" type="button" data-action="cycleHomeNearbyPrev" aria-label="上一個附近地圖分類">${icon('chevron')}</button><span class="home-category">${escapeHtml(categories.find(x=>x[0]===category)?.[1]||'便利店')}</span><button class="home-category-arrow" type="button" data-action="cycleHomeNearby" aria-label="下一個附近地圖分類">${icon('chevron')}</button></div></div>
 ${loc?`<div class="tp-c4-map" style="position:relative;height:200px;border-radius:15px;overflow:hidden"><iframe class="home-map-iframe" title="Google Maps 附近預覽" loading="eager" referrerpolicy="strict-origin-when-cross-origin" data-c4-src="${escapeHtml(experimentalGoogleEmbedUrl())}"></iframe></div>`:'<div class="home-map-placeholder">定位後顯示附近地圖；可於右上角設定更新定位</div>'}
 </section>
 <a id="specialInfoLink" class="glass info-strip" href="${escapeHtml(specialInfo.url)}" target="_blank" rel="noopener noreferrer"><span class="tp-receipt-layout-b tp-home-special-icon"><span class="tp-receipt-info-icon tp-home-title-icon" aria-hidden="true">${icon('alert')}</span></span><span class="special-info-copy"><span class="special-info-title">特別資訊</span><span class="special-info-result"><span id="specialInfoRightIcons" class="special-info-right-icons">${specialInfoRightIcons(specialInfo.text)}</span><small id="specialInfoDetail" title="${escapeHtml(specialInfo.text)}">${specialInfoMarkup(specialInfo.text)}</small></span></span><span class="special-info-right">${icon('chevron')}</span></a>
 <section class="glass home-trip-section"><div class="row between home-trip-heading"><span class="heading tp-receipt-layout-b"><span class="tp-receipt-info-icon tp-home-title-icon" aria-hidden="true">${icon('calendar')}</span><span class="tp-receipt-info-text tp-home-title-text"><span class="tp-receipt-compact-title">今日行程</span><span class="tp-receipt-subtitle home-trip-date">${escapeHtml(d.date)}</span></span></span><button class="home-trip-arrow" type="button" data-page="trip" aria-label="查看全部行程"><span>查看全部</span>${icon('chevron')}</button></div>
  ${items.length?itineraryTimeline(items.slice(0,3),'today-stop',true):'<div class="empty">這一天未有行程</div>'}
 </section>${tpFlightCard()}`;
}
function tpTripClockSvg(){return '<span class="tp-hours-stack" aria-hidden="true"><span class="tp-hours-glyph">◷</span><small class="tp-hours-label">'+tpManageHourFormat+'H</small></span>';}
function tripPage(){
 const d=data.days[day]||data.days[0]||{date:'',name:'',stops:[]};
 const dateValue=new Date(String(d.date||'')+'T12:00:00Z');
 const validDate=Number.isFinite(dateValue.getTime());
 const dayLabel=validDate?(dateValue.getUTCMonth()+1)+'月'+dateValue.getUTCDate()+'日 · '+['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][dateValue.getUTCDay()]:(d.date||'每日行程');
 return `<section class="glass tp-trip-day-glass" aria-label="每日行程及日期列"><div class="tab-title tp-trip-page-title tp-in-card-title tp-receipt-layout-b"><span class="tp-receipt-info-icon" aria-hidden="true">${icon('calendar')}</span><div class="tp-receipt-info-text"><div class="tp-receipt-compact-title">每日行程</div><div class="tp-receipt-subtitle" style="font-weight:500">旅行日程與景點安排</div></div></div>
  <div class="trip-day-picker"><button type="button" class="trip-today-button" id="tripHourToggle" aria-label="切換12／24小時制" title="切換12／24小時制">${tpTripClockSvg()}</button><div class="trip-day-calendar"><div class="trip-days" id="tripDateScroller">${data.days.map((x,i)=>{const date=new Date(String(x.date||"")+"T12:00:00");const valid=!Number.isNaN(date.getTime());const weekday=valid?['SUN','MON','TUE','WED','THU','FRI','SAT'][date.getDay()]:'DAY';const weekend=valid&&(date.getDay()===0||date.getDay()===6);return `<button type="button" class="trip-date-choice ${day===i?'active':''} ${weekend?'weekend':''}" data-day="${i}" aria-label="Day ${i+1}，${escapeHtml(x.date||'')}" aria-pressed="${day===i}"><span class="trip-weekday">${weekday}</span><span class="trip-date-number">${escapeHtml(valid?String(date.getDate()).padStart(2,'0'):'--')}</span></button>`}).join('')}</div></div></div>
  <div class="tp-trip-day-heading"><strong>${escapeHtml(dayLabel)}</strong><span>${(d.stops||[]).length} 個地點</span></div>
  ${(d.stops||[]).length?itineraryTimeline(d.stops,'trip-stop',true):'<div class="tp-trip-day-empty">這一天尚未有行程，請到右上角設定新增。</div>'}
 </section>`;
}
function nearbyPage(){
 const n=categories.find(x=>x[0]===category)?.[1]||'便利店';
 return `<section class="glass tp-nearby-page-glass"><div class="tab-title tp-in-card-title tp-receipt-layout-b"><span class="tp-receipt-info-icon" aria-hidden="true">${icon('map')}</span><div class="tp-receipt-info-text"><div class="tp-receipt-compact-title">附近探索</div><div class="tp-receipt-subtitle" style="font-weight:500">探索附近的商店與景點</div></div></div>
   ${categoriesToolbar()}
   ${loc?`<div class="nearby-map-shell google-map-shell tp-near-map tp-c4-map"><iframe id="googleMapFrame" title="Google Maps ${escapeHtml(n)}預覽" data-c4-src="${escapeHtml(experimentalGoogleEmbedUrl())}" loading="eager" allow="geolocation; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`:'<div class="home-map-placeholder">取得定位後顯示 Google 地圖預覽</div>'}
   <a class="tp-single-map-action" href="${escapeHtml(nearbyGoogleUrl())}" target="_blank" rel="noopener noreferrer" aria-label="Google Maps 搜尋附近${escapeHtml(n)}">${icon('pin')} 在 Google Maps 搜尋附近${escapeHtml(n)}</a>
 </section>`;
}
function receiptPage(){return `${tpReceiptSummaryHtml()}<section class="fxv6" id="fxv6"><div class="fxv6-card"><div class="fxv6-head"><div class="fxv6-title tp-receipt-layout-b"><span class="tp-receipt-info-icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24" stroke-width="1.7"><path d="m3 3 4 5 4-5M7 8v6M3.5 9h7M3.5 12h7M14 5h6m-2-2 2 2-2 2M10 20H4m2-2-2 2 2 2M21 12c-1-2-7-2-7 1s7 2 7 5-6 3-7 1M17.5 9v13"/></svg></span><div class="tp-receipt-info-text"><div class="tp-receipt-compact-title">日圓匯率</div><span id="fxv6-rate" class="fxv6-rate tp-receipt-subtitle" style="margin-left:0;font-weight:500">匯率載入中…</span></div></div><button id="fxv6-toggle" style="margin-left:auto" class="fxv6-toggle" type="button" aria-expanded="false" aria-label="展開計算機">${icon('chevron')}</button></div><div class="fxv6-grid"><div id="fxv6-jpybox" class="fxv6-field"><label for="fxv6-jpy">日圓 JPY</label><div class="fxv6-inputrow"><input id="fxv6-jpy" value="10,000" readonly inputmode="none" autocomplete="off"><button id="fxv6-jpyclear" class="fxv6-clear" type="button" aria-label="清除日圓"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div></div><span id="fxv6-arrow" class="fxv6-arrow">→</span><div id="fxv6-hkdbox" class="fxv6-field"><label for="fxv6-hkd">港幣 HKD</label><div class="fxv6-inputrow"><input id="fxv6-hkd" value="—" inputmode="none" autocomplete="off" readonly><button id="fxv6-hkdclear" class="fxv6-clear" type="button" aria-label="清除港幣" hidden><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div></div></div><div id="fxv6-pad" class="fxv6-pad" hidden><div id="fxv6-expr" class="fxv6-expr">日圓計算機</div><div class="fxv6-keys"><button class="fxv6-key utility" data-fx-key="back" type="button">⌫</button><button class="fxv6-key utility" data-fx-key="AC" type="button">AC</button><button class="fxv6-key utility" data-fx-key="%" type="button">%</button><button class="fxv6-key op" data-fx-key="/" type="button">÷</button><button class="fxv6-key " data-fx-key="7" type="button">7</button><button class="fxv6-key " data-fx-key="8" type="button">8</button><button class="fxv6-key " data-fx-key="9" type="button">9</button><button class="fxv6-key op" data-fx-key="*" type="button">×</button><button class="fxv6-key " data-fx-key="4" type="button">4</button><button class="fxv6-key " data-fx-key="5" type="button">5</button><button class="fxv6-key " data-fx-key="6" type="button">6</button><button class="fxv6-key op" data-fx-key="-" type="button">−</button><button class="fxv6-key " data-fx-key="1" type="button">1</button><button class="fxv6-key " data-fx-key="2" type="button">2</button><button class="fxv6-key " data-fx-key="3" type="button">3</button><button class="fxv6-key op" data-fx-key="+" type="button">+</button><button class="fxv6-key switch" data-fx-key="switch" type="button" aria-label="切換貨幣"><svg viewBox="0 0 24 24"><path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/></svg></button><button class="fxv6-key " data-fx-key="0" type="button">0</button><button class="fxv6-key " data-fx-key="." type="button">.</button><button class="fxv6-key equals" data-fx-key="=" type="button">=</button></div><div class="fxv6-note">雙向箭嘴切換日圓／港幣 · 計算結果自動換算</div></div><div class="fxv6-foot"><span id="fxv6-status">正在取得參考匯率…</span><span id="fxv6-direction">JPY → HKD</span></div></div></section><div class="glass receipt-upload-card tp-receipt-compact tp-receipt-layout-b"><div class="tp-receipt-compact-intro"><div class="tp-receipt-info"><div class="tp-receipt-info-icon"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 21l-2-2-3 2-3-2-3 2V3l3 2 3-2 3 2 3-2 3 2v6M7 9h7M7 13h4M18 13v8M14 17h8"/></svg></div><div class="tp-receipt-info-text"><div class="tp-receipt-compact-title">新增收據</div><div class="tp-receipt-subtitle">拍攝或上傳購物單據</div></div></div><div class="tp-receipt-compact-count"><strong id="tp-receipt-count">—</strong> 張已儲存</div></div><div class="actions receipt-upload-actions">${button(icon('camera')+'<span>直接拍照</span>','capture','primary')}${button(icon('image')+'<span>從相簿選擇</span>','gallery')}</div></div><div id="receiptList" class="glass tp-receipt-layout-b"><div class="heading tp-receipt-list-heading"><div class="tp-receipt-info-icon"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h14v15l-3-2-3 2-3-2-3 2-2-2zM3 7v15l3-2M10 8h6M10 11h6M10 14h3"/></svg></div><div class="tp-receipt-info-text"><div class="tp-receipt-compact-title">我的收據</div><div class="tp-receipt-subtitle" style="font-weight:500">旅行消費紀錄</div></div></div><div id="receiptListItems"><div class="empty">載入中…</div></div></div>`;}

const tpFx={source:'JPY',raw:'10000',rate:null,date:'',status:'loading',acc:null,op:null,waiting:false,finished:false,history:'',error:'',percentLabel:'',firstEntry:true,selectionMade:false};
const tpFxMoney=new Intl.NumberFormat('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2}),tpFxNum=new Intl.NumberFormat('en-HK',{maximumFractionDigits:8});
function tpFxFormat(s){if(!s)return '';const neg=s.startsWith('-'),p=(neg?s.slice(1):s).split('.');return (neg?'-':'')+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',')+(p.length>1?'.'+p.slice(1).join(''):'');}
function tpFxClean(s){s=String(s).replace(/[,\s¥]/g,'').replace(/[^0-9.\-]/g,'');const neg=s.startsWith('-'),p=s.replace(/-/g,'').split('.');return (neg?'-':'')+p[0].slice(0,13)+(p.length>1?'.'+p.slice(1).join('').slice(0,8):'');}
function tpFxReset(){Object.assign(tpFx,{acc:null,op:null,waiting:false,finished:false,history:'',error:'',percentLabel:''});}
function tpFxConvert(n,from){return tpFx.rate===null?null:(from==='JPY'?n*tpFx.rate:n/tpFx.rate);}
function tpFxDisplay(){const s=tpFx;if(s.op&&!s.waiting&&s.raw!==''&&s.raw!=='-'){const n=tpFxCalc(s.acc,s.op,Number(s.raw));return n===null?null:String(n);}return s.raw;}
function tpFxRender(write=true){
 if(!$('fxv6'))return;
 tpReceiptSummaryPaint();
 const s=tpFx,other=s.source==='JPY'?'HKD':'JPY',inputs={JPY:$('fxv6-jpy'),HKD:$('fxv6-hkd')};
 const display=tpFxDisplay();
 if(write)inputs[s.source].value=display===null?'—':tpFxFormat(display);
 const valid=display!==null&&display!==''&&display!=='-'&&Number.isFinite(Number(display)),converted=valid?tpFxConvert(Number(display),s.source):null;
 inputs[other].value=converted===null?'—':tpFxMoney.format(converted);
 for(const cur of ['JPY','HKD']){const active=cur===s.source;inputs[cur].readOnly=true;$('fxv6-'+cur.toLowerCase()+'box').classList.toggle('active',active&&s.selectionMade);$('fxv6-'+cur.toLowerCase()+'clear').hidden=!active||s.raw==='';}
 $('fxv6-arrow').textContent=s.source==='JPY'?'→':'←';
 $('fxv6-rate').textContent=s.rate===null?'匯率暫不可用':s.source==='JPY'?'¥100 ≈ HK$'+tpFxMoney.format(s.rate*100):'HK$1 ≈ ¥'+tpFxMoney.format(1/s.rate);
 $('fxv6-direction').textContent=s.source+' → '+other;
 $('fxv6-status').textContent=s.status==='live'?'參考匯率 · '+s.date:s.status==='cached'?'上次匯率 · '+s.date:s.status==='loading'?'正在取得參考匯率…':'匯率暫不可用 · 請連線重試';
 const signs={'+':'+','-':'−','*':'×','/':'÷'};
 $('fxv6-expr').textContent=s.error||s.history||(s.op?tpFxNum.format(s.acc)+' '+signs[s.op]+(s.waiting?'':' '+(s.percentLabel||tpFxFormat(s.raw))):(s.source==='JPY'?'日圓計算機':'港幣計算機'));
 $('fxv6').querySelectorAll('.fxv6-key.op').forEach(b=>b.classList.toggle('selected',b.dataset.fxKey===s.op&&s.waiting));
}
function tpFxSwitch(){
 tpFx.selectionMade=true;
 const display=tpFxDisplay(),n=display!==null&&display!==''&&display!=='-'?tpFxConvert(Number(display),tpFx.source):null;
 tpFx.raw=n!==null&&Number.isFinite(n)?String(Number(n.toFixed(2))):'';
 tpFx.source=tpFx.source==='JPY'?'HKD':'JPY';tpFxReset();tpFx.finished=true;tpFxRender();
}
function tpFxCalc(a,o,b){if(o==='/'&&b===0)return null;const n=o==='+'?a+b:o==='-'?a-b:o==='*'?a*b:a/b;return Number.isFinite(n)&&Math.abs(n)<1e14?Number(n.toPrecision(12)):null;}
function tpFxPress(k){
 if(k==='switch'){tpFxSwitch();return;}
 const s=tpFx;s.selectionMade=true;s.error='';
 if(k==='AC'){s.raw='0';tpFxReset();s.firstEntry=false;}
 else if(k==='back'){if(s.waiting){s.op=null;s.acc=null;s.waiting=false;}else{s.raw=s.raw.length>1?s.raw.slice(0,-1):'0';if(s.raw==='-')s.raw='0';s.finished=false;s.history='';s.percentLabel='';s.firstEntry=false;}}
 else if(/^\d$/.test(k)){if(s.firstEntry||s.waiting||s.finished){s.raw=k;s.waiting=false;s.finished=false;s.history='';}else if(s.raw.replace(/\D/g,'').length<13)s.raw=s.raw==='0'?k:s.raw+k;s.firstEntry=false;s.percentLabel='';}
 else if(k==='.'){if(s.firstEntry||s.waiting||s.finished){s.raw='0.';s.waiting=false;s.finished=false;s.history='';}else if(!s.raw.includes('.'))s.raw=(s.raw||'0')+'.';s.firstEntry=false;s.percentLabel='';}
 else if(k==='%'){if(!s.waiting&&!s.percentLabel&&s.raw!==''&&s.raw!=='-'&&Number.isFinite(Number(s.raw))){const value=Number(s.raw),percent=(s.op==='+'||s.op==='-')&&s.acc!==null?s.acc*value/100:value/100;s.percentLabel=tpFxFormat(s.raw)+'%';s.raw=String(Number(percent.toPrecision(12)));s.finished=false;s.history='';s.firstEntry=false;}}
 else if(['+','-','*','/'].includes(k)){if(s.raw===''||s.raw==='-')return;if(s.op&&!s.waiting){const v=tpFxCalc(s.acc,s.op,Number(s.raw));if(v===null){s.raw='';tpFxReset();s.error='無法完成計算';tpFxRender();return;}s.raw=String(v);s.acc=v;}else s.acc=Number(s.raw);s.op=k;s.waiting=true;s.finished=false;s.history='';s.percentLabel='';s.firstEntry=false;}
 else if(k==='='){if(!s.op||s.waiting)return;const a=s.acc,b=Number(s.raw),o=s.op,v=tpFxCalc(a,o,b);if(v===null){s.raw='';tpFxReset();s.error='無法除以 0 或計算錯誤';}else{s.history=tpFxNum.format(a)+' '+({'+':'+','-':'−','*':'×','/':'÷'}[o])+' '+(s.percentLabel||tpFxNum.format(b))+' =';s.percentLabel='';s.raw=String(v);s.op=null;s.acc=null;s.waiting=false;s.finished=true;}}
 tpFxRender();
}
function tpFxExpand(open){
 const pad=$('fxv6-pad');if(!pad)return;
 pad.hidden=!open;$('fxv6-toggle').setAttribute('aria-expanded',String(open));$('fxv6-toggle').setAttribute('aria-label',open?'收起計算機':'展開計算機');
 tpFx.selectionMade=open;tpFxRender();
}
document.addEventListener('click',e=>{
 const card=$('fxv6'),pad=$('fxv6-pad');
 if(card&&pad&&!card.contains(e.target)&&(!pad.hidden||tpFx.selectionMade))tpFxExpand(false);
},true);
function tpFxInit(){
 if(!$('fxv6'))return;
 tpFx.selectionMade=!$('fxv6-pad').hidden;
 for(const cur of ['JPY','HKD']){
  const id=cur.toLowerCase(),box=$('fxv6-'+id+'box'),input=$('fxv6-'+id),clear=$('fxv6-'+id+'clear');
  const select=()=>{if(tpFx.source!==cur)tpFxSwitch();tpFxExpand(true);};
  box.addEventListener('click',e=>{if(e.target.closest('.fxv6-clear'))return;select();});
  input.addEventListener('pointerdown',e=>{e.preventDefault();});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
  clear.addEventListener('click',e=>{e.stopPropagation();if(tpFx.source!==cur)return;tpFx.raw='';tpFxReset();tpFx.firstEntry=false;tpFxExpand(true);});
 }
 $('fxv6-toggle').addEventListener('click',()=>tpFxExpand($('fxv6-pad').hidden));
 $('fxv6-pad').addEventListener('click',e=>{const b=e.target.closest('button[data-fx-key]');if(b)tpFxPress(b.dataset.fxKey);});
 tpFxRender();void tpFxRate();
}
async function tpFxRate(){
 const s=tpFx,key='travelPocketJpyHkdRateV1';
 try{const cache=JSON.parse(localStorage.getItem(key)||'null');if(cache&&Number.isFinite(cache.rate)&&cache.rate>0&&cache.date){s.rate=cache.rate;s.date=cache.date;s.status='cached';tpFxRender();}}catch{}
 const sources=[
  {url:'https://open.er-api.com/v6/latest/JPY',parse:j=>({rate:Number(j?.rates?.HKD),date:j?.time_last_update_utc?new Date(j.time_last_update_utc).toISOString().slice(0,10):new Date().toISOString().slice(0,10)})},
  {url:'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/jpy.json',parse:j=>({rate:Number(j?.jpy?.hkd),date:j?.date})},
  {url:'https://api.frankfurter.app/latest?from=JPY&to=HKD',parse:j=>({rate:Number(j?.rates?.HKD),date:j?.date})}
 ];
 for(const source of sources){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
  try{
   const response=await fetch(source.url,{signal:controller.signal,cache:'no-store'});
   if(!response.ok)throw Error('rate HTTP '+response.status);
   const result=source.parse(await response.json());
   if(!Number.isFinite(result.rate)||result.rate<=0||typeof result.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(result.date))throw Error('invalid rate');
   s.rate=result.rate;s.date=result.date;s.status='live';
   try{localStorage.setItem(key,JSON.stringify({rate:s.rate,date:s.date}));}catch{}
   tpFxRender();return;
  }catch(err){/* Try the next public reference-rate provider. */}
  finally{clearTimeout(timer);}
 }
 s.status=s.rate===null?'unavailable':'cached';tpFxRender();
}

function siteFavicon(url){
  // The icon is loaded from the linked site's own /favicon.ico first.
  // On failure use Google's favicon service, then fall back to the original link icon.
  try{return new URL('/favicon.ico',url).href;}catch{return '';}
}
const tpLinkIconCache=new Map();
function tpLinkIconKey(url,source){return JSON.stringify([url,source]);}
function tpLinkIconGet(url,source,custom){
 const key=tpLinkIconKey(url,source);let img=tpLinkIconCache.get(key);if(img)return img;
 img=new Image();img.className='site-favicon';img.alt='';img.referrerPolicy='no-referrer';img.loading='eager';img.dataset.siteUrl=url;img.dataset.customIcon=custom?'1':'0';img.onerror=()=>linkFaviconError(img);tpLinkIconCache.set(key,img);img.src=source;return img;
}
function tpLinkIconPreload(){
 const keys=new Set();
 for(const item of (Array.isArray(data.favs)?data.favs:[])){
  const url=normalizeLinkUrl(item?.url);if(!url||!String(item.name||'').trim())continue;
  const source=item.iconData||item.iconUrl||siteFavicon(url);keys.add(tpLinkIconKey(url,source));tpLinkIconGet(url,source,!!(item.iconData||item.iconUrl));
 }
 for(const key of tpLinkIconCache.keys())if(!keys.has(key))tpLinkIconCache.delete(key);
}
function tpLinkIconMount(root){
 for(const slot of root.querySelectorAll('[data-tp-link-icon]')){
  const img=tpLinkIconGet(slot.dataset.siteUrl,slot.dataset.tpLinkIcon,slot.dataset.customIcon==='1');
  if(root.contains(img)){const copy=img.cloneNode(false);copy.onerror=()=>linkFaviconError(copy);slot.prepend(copy);}else slot.prepend(img);
 }
}

function linkFaviconError(img){
  if(img.dataset.customIcon==='1'&&img.dataset.fallback!=='custom'){
    img.dataset.fallback='custom';img.dataset.customIcon='0';img.src=siteFavicon(img.dataset.siteUrl);return;
  }
  if(img.dataset.fallback!=='1'){
    img.dataset.fallback='1';
    try{const domain=new URL(img.dataset.siteUrl).hostname;img.src='https://www.google.com/s2/favicons?domain='+encodeURIComponent(domain)+'&sz=64';return;}catch{}
  }
  img.hidden=true;
  // Keep the icon area clean: do not overlay or display a link symbol.
}

/* Other page widgets: local-only state, existing persist()/JSON export/import, scoped events. */
const tpOtherInitialChecklist=()=>({
  categories:['行李','出發前','購物','交通','住宿','其他'],
  tasks:[
    {id:'ot-1',category:'行李',text:'護照',done:true},
    {id:'ot-2',category:'行李',text:'充電器及日本轉插',done:false},
    {id:'ot-3',category:'行李',text:'保暖外套及手套',done:false},
    {id:'ot-4',category:'出發前',text:'確認旅遊保險',done:true},
    {id:'ot-5',category:'出發前',text:'下載電子票券',done:false},
    {id:'ot-6',category:'購物',text:'藥妝購物清單',done:false},
    {id:'ot-7',category:'交通',text:'確認機場交通',done:false},
    {id:'ot-8',category:'住宿',text:'檢查酒店入住資訊',done:false}
  ]
});
let tpOtherOpen=null,tpOtherSelectedCategory='行李',tpOtherEditingCategories=false;
let tpOtherAddingCategory=false,tpOtherDeletingCategory=null,tpOtherCategoryScroll=0;
let tpOtherSelectedTicket=null,tpOtherTicketFormOpen=false,tpOtherEditingTicket=null,tpOtherTicketEditMode=false,tpOtherPdfDraft=null;
let tpOtherTicketPage=1,tpOtherRangeDraft=null;
const tpTicketDb=(()=>{let p;return()=>p||(p=new Promise((resolve,reject)=>{const q=indexedDB.open('travel-pocket-ticket-files',1);q.onupgradeneeded=()=>q.result.createObjectStore('pdf');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);}));})();
async function tpTicketFile(method,key,blob){const db=await tpTicketDb();return new Promise((resolve,reject)=>{const tx=db.transaction('pdf',method==='get'?'readonly':'readwrite'),store=tx.objectStore('pdf'),q=method==='put'?store.put(blob,key):store[method](key);tx.oncomplete=()=>resolve(q.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
const TP_TICKET_PDF_BASE='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
const tpTicketCropIcon=()=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg>';
const tpTicketOriginalIcon=()=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9m7-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5"/></svg>';
const tpTicketClamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const tpTicketFullRange=()=>({x:.5,y:.5,zoom:1,shape:'source'});
let tpTicketPdfLibrary;

function tpTicketRanges(ranges){
 const result={};
 if(!ranges||typeof ranges!=='object')return result;
 for(const [page,range] of Object.entries(ranges)){
  if(!/^[1-9]\d*$/.test(page)||!range||![range.x,range.y,range.zoom].every(Number.isFinite))continue;
  const shape=range.shape==='square'?'square':'source',zoom=tpTicketClamp(range.zoom,1,5);
  if(shape==='source'&&zoom===1)continue;
  result[page]={x:tpTicketClamp(range.x,0,1),y:tpTicketClamp(range.y,0,1),zoom,shape};
 }
 return result;
}

function tpTicketRangeBox(width,height,range){
 const side=Math.min(width,height);
 const w=(range.shape==='square'?side:width)/range.zoom;
 const h=(range.shape==='square'?side:height)/range.zoom;
 return {x:tpTicketClamp(range.x*width-w/2,0,width-w),y:tpTicketClamp(range.y*height-h/2,0,height-h),w,h};
}

function tpTicketPaint(canvas,frame,area,limit=2200){
 const scale=Math.min(1,limit/Math.max(area.w,area.h));
 const width=Math.max(1,Math.round(area.w*scale)),height=Math.max(1,Math.round(area.h*scale));
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 canvas.getContext('2d').drawImage(frame.source,area.x,area.y,area.w,area.h,0,0,canvas.width,canvas.height);
}

async function tpTicketPdfBlob(attachment){
 const blob=attachment.pdf||await tpTicketFile('get',attachment.pdfKey);
 if(!blob)throw Error('找不到 PDF');
 return blob;
}

async function tpTicketOpenSource(attachment){
 if(attachment.image){
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=attachment.image;});
  const frame={source:image,width:image.naturalWidth,height:image.naturalHeight};
  return {pages:1,read:async()=>frame,close(){}};
 }
 const blob=await tpTicketPdfBlob(attachment);
 const library=await (tpTicketPdfLibrary||(tpTicketPdfLibrary=import(TP_TICKET_PDF_BASE+'build/pdf.mjs').catch(error=>{
  tpTicketPdfLibrary=null;throw error;
 })));
 library.GlobalWorkerOptions.workerSrc=TP_TICKET_PDF_BASE+'build/pdf.worker.mjs';
 const task=library.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false,
  cMapUrl:TP_TICKET_PDF_BASE+'cmaps/',cMapPacked:true,standardFontDataUrl:TP_TICKET_PDF_BASE+'standard_fonts/'});
 let document;
 try{document=await task.promise;}catch(error){await task.destroy().catch(()=>{});throw error;}
 return {
  pages:document.numPages,
  async read(number){
   const page=await document.getPage(number);
   const size=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:2200/Math.max(size.width,size.height)});
   const canvas=window.document.createElement('canvas');
   canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
   try{await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;}
   finally{page.cleanup();}
   return {source:canvas,width:canvas.width,height:canvas.height};
  },
  close(){task.destroy().catch(()=>{});}
 };
}

function tpTicketPages(go){
 const node=document.createElement('div');
 node.className='tp-ticket-pdf-nav';
 node.innerHTML='<button type="button" aria-label="上一頁"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><span aria-live="polite"></span><button type="button" aria-label="下一頁"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>';
 const [previous,count,next]=node.children;
 previous.onclick=()=>go(-1);next.onclick=()=>go(1);
 return {node,update(page,total,busy){node.hidden=total<2;count.textContent=page+' / '+total;
  previous.disabled=busy||page<=1;next.disabled=busy||page>=total;}};
}

async function tpTicketMountPreview(ticket){
 const el=$('tpTicketPdfPreview');
 if(!el||el.dataset.ticketId!==ticket.id)return;
 const original=$('tpTicketOpenOriginal');
 const ranges=tpTicketRanges(ticket.attachmentRanges);
 let source,url,open=true,pdf;
 const observer=new MutationObserver(()=>{
  if(el.isConnected)return;
  open=false;observer.disconnect();source?.close();if(url)URL.revokeObjectURL(url);
 });
 observer.observe(el.closest('#screen'),{childList:true,subtree:true});
 try{
  if(ticket.pdfKey){
   pdf=await tpTicketPdfBlob(ticket);
   if(!open)return;
   url=URL.createObjectURL(pdf);original.href=url;original.hidden=false;
  }
  const loaded=await tpTicketOpenSource({pdf,image:pdf?'':tpOtherAllowedImage(ticket.image)});
  if(!open){loaded.close();return;}
  source=loaded;
  const button=document.createElement('button'),canvas=document.createElement('canvas'),status=document.createElement('p');
  button.type='button';button.className='tp-ticket-image-full';button.setAttribute('aria-label','放大附件');button.hidden=true;button.append(canvas);
  status.className='tp-ticket-status';status.setAttribute('role','status');status.textContent='載入附件…';
  let page=tpTicketClamp(tpOtherTicketPage,1,source.pages),busy=false;
  const pager=tpTicketPages(delta=>show(page+delta));
  el.replaceChildren(button,pager.node,status);
  button.onclick=()=>tpTicketAttachmentDialog({attachment:{pdf,image:pdf?'':tpOtherAllowedImage(ticket.image)},title:ticket.name,ranges,page});
  if(pdf)original.onclick=event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   tpTicketAttachmentDialog({attachment:{pdf},title:ticket.name,fullPdf:true});
  };
  async function show(number){
   if(busy||number<1||number>source.pages)return;
   busy=true;button.disabled=true;pager.update(page,source.pages,true);
   try{
    const frame=await source.read(number);
    if(!open)return;
    tpTicketPaint(canvas,frame,tpTicketRangeBox(frame.width,frame.height,ranges[number]||tpTicketFullRange()));
    canvas.dataset.range=ranges[number]?'saved':'original';button.hidden=false;
    page=number;tpOtherTicketPage=page;status.hidden=true;
   }catch{
    if(open){status.hidden=false;status.textContent='無法顯示此頁附件。';}
   }finally{
    busy=false;button.disabled=!canvas.dataset.range;pager.update(page,source.pages,false);
   }
  }
  await show(page);
 }catch{
  if(!open)return;
  el.textContent=url?'PDF 分頁載入失敗，可開啟完整 PDF。':'無法讀取票券附件，請重新加入附件。';
  if(url){const frame=document.createElement('iframe');frame.src=url;frame.title='PDF 票券';el.append(frame);}
 }
}

function tpTicketCameraMove(width,height,range,zoom,shape,fromX=.5,fromY=.5,toX=fromX,toY=fromY){
 const before=tpTicketRangeBox(width,height,range),next={...range,zoom:tpTicketClamp(zoom,1,5),shape};
 const after=tpTicketRangeBox(width,height,next);
 const x=tpTicketClamp(before.x+fromX*before.w-toX*after.w,0,width-after.w);
 const y=tpTicketClamp(before.y+fromY*before.h-toY*after.h,0,height-after.h);
 return {...next,x:(x+after.w/2)/width,y:(y+after.h/2)/height};
}

function tpTicketGestures(canvas,read,apply){
 const pointers=new Map();
 function position(){
  const [a,b]=pointers.values();
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,distance:0};
 }
 function move(from,to,factor){
  const state=read(),bounds=canvas.getBoundingClientRect();
  if(!state||!bounds.width||!bounds.height)return;
  const x=tpTicketClamp((from.x-bounds.left)/bounds.width,0,1),y=tpTicketClamp((from.y-bounds.top)/bounds.height,0,1);
  apply(tpTicketCameraMove(state.width,state.height,state.range,state.range.zoom*factor,state.range.shape,
   x,y,x+(to.x-from.x)/bounds.width,y+(to.y-from.y)/bounds.height));
 }
 canvas.onpointerdown=event=>{
  if(event.button!==0||pointers.size>=2||!read())return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  canvas.setPointerCapture(event.pointerId);
 };
 canvas.onpointermove=event=>{
  if(!pointers.has(event.pointerId))return;
  const from=position();pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  const to=position();move(from,to,from.distance?to.distance/from.distance:1);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=event=>pointers.delete(event.pointerId);
 canvas.addEventListener('wheel',event=>{
  if(!event.ctrlKey&&!event.metaKey)return;
  event.preventDefault();const point={x:event.clientX,y:event.clientY};
  move(point,point,Math.exp(-event.deltaY*.008));
 },{passive:false});
}

function tpTicketAttachmentDialog({attachment,title,ranges:stored,page=1,save,fullPdf=false}){
 if($('tpTicketAttachmentDialog'))return;
 const editing=typeof save==='function',ranges=tpTicketRanges(stored),dialog=document.createElement('dialog');
 const pdfViewer=!editing&&Boolean(attachment.pdf);
 const nativeUrl=pdfViewer?URL.createObjectURL(attachment.pdf):'';
 dialog.id='tpTicketAttachmentDialog';dialog.className='tp-ticket-attachment-dialog';
 dialog.toggleAttribute('data-square-pdf-preview',pdfViewer&&!fullPdf);
 dialog.setAttribute('aria-labelledby','tpTicketAttachmentTitle');dialog.setAttribute('aria-describedby','tpTicketGestureHint');
 dialog.innerHTML='<div class="tp-ticket-dialog-head"><h2 id="tpTicketAttachmentTitle">'+escapeHtml(editing?'調整顯示範圍':title)+'</h2><div class="tp-ticket-dialog-tools">'+
  (nativeUrl?'<a class="tp-ticket-dialog-original" href="'+escapeHtml(nativeUrl)+'" target="_blank" rel="noopener" aria-label="在瀏覽器開啟原始 PDF" title="在瀏覽器開啟原始 PDF">'+tpTicketOriginalIcon()+'</a>':'')+
  '<button type="button" class="tp-ticket-dialog-close" aria-label="關閉" autofocus><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></div>'+
  '<p class="tp-ticket-status" role="status">載入附件…</p><div class="tp-ticket-dialog-content" hidden><div class="tp-ticket-canvas-frame"'+(editing?' data-square-editor':'')+'><canvas aria-label="附件即時預覽"></canvas></div><div class="tp-ticket-dialog-pages"></div>'+
  (editing?'<div class="tp-ticket-range-position"><button type="button" class="tp-ticket-range-map" aria-label="在原件縮圖定位顯示範圍"><canvas aria-hidden="true"></canvas></button><p id="tpTicketGestureHint">雙指縮放，拖曳或點選原件縮圖定位。<span class="tp-ticket-sr">鍵盤可按加減號縮放，方向鍵移動。</span></p></div><div class="tp-ticket-range-actions"><button type="button" data-reset-range>還原原始範圍</button><button type="button" data-save-range>儲存顯示範圍</button></div>'
   :'<div class="tp-ticket-range-options" data-view-options hidden><button type="button" data-original="false">已設定範圍</button><button type="button" data-original="true">原始附件</button></div><p id="tpTicketGestureHint">雙指縮放，拖曳移動。<span class="tp-ticket-sr">鍵盤可按加減號縮放，方向鍵移動。</span></p>')+'</div>';
 const find=selector=>dialog.querySelector(selector);
 const content=find('.tp-ticket-dialog-content'),canvas=find('.tp-ticket-canvas-frame canvas'),status=find('.tp-ticket-status');
 const pager=tpTicketPages(delta=>loadPage(page+delta));
 find('.tp-ticket-dialog-pages').append(pager.node);
 const trigger=document.activeElement;
 let source,frame,original=fullPdf,closed=false,busy=false,camera=tpTicketFullRange();
 function current(){
  const range=ranges[page];
  // Restore keeps the original visible within the square until the next adjustment.
  if(editing&&!(range?.shape==='source'&&range.zoom===1))return {...(range||tpTicketFullRange()),shape:'square'};
  return range||tpTicketFullRange();
 }
 const baseArea=()=>tpTicketRangeBox(frame.width,frame.height,original?tpTicketFullRange():current());
 function motion(){
  if(!frame||busy)return null;
  if(editing)return {width:frame.width,height:frame.height,range:{...current(),shape:'square'}};
  const base=baseArea();return {width:base.w,height:base.h,range:camera};
 }
 function apply(range){if(editing)ranges[page]=range;else camera=range;paint();}
 function paint(){
  const base=baseArea();
  const area=editing?base:tpTicketRangeBox(base.w,base.h,camera);
  if(!editing){area.x+=base.x;area.y+=base.y;}
  dialog.toggleAttribute('data-tall-pdf',pdfViewer&&fullPdf&&(original||!ranges[page])&&frame.height>frame.width);
  tpTicketPaint(canvas,frame,area,Math.max(768,Math.ceil(dialog.clientWidth*Math.min(devicePixelRatio||1,2))));
  canvas.dataset.square=String((editing?current().shape:!original&&ranges[page]?.shape)==='square');
  if(editing){
   const map=find('.tp-ticket-range-map canvas');
   const scale=Math.min(270/frame.width,180/frame.height);
   map.width=Math.max(1,Math.round(frame.width*scale));map.height=Math.max(1,Math.round(frame.height*scale));
   const context=map.getContext('2d'),sx=map.width/frame.width,sy=map.height/frame.height;
   context.drawImage(frame.source,0,0,map.width,map.height);
   context.strokeStyle=getComputedStyle(dialog).color;context.lineWidth=5;
   context.strokeRect(base.x*sx,base.y*sy,base.w*sx,base.h*sy);
   find('[data-reset-range]').setAttribute('aria-pressed',String(current().shape==='source'));
  }else{
   find('[data-view-options]').hidden=fullPdf||!ranges[page];
   dialog.querySelectorAll('[data-original]').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.original==='true')===original)));
  }
 }
 async function loadPage(number){
  if(busy||number<1||number>source.pages)return;
  busy=true;pager.update(page,source.pages,true);
  try{
   const next=await source.read(number);
   if(closed)return;
   frame=next;page=number;camera=tpTicketFullRange();content.hidden=false;
   status.hidden=true;paint();
  }catch{if(!closed){status.textContent='無法讀取此頁附件。';status.hidden=false;}}
  finally{busy=false;pager.update(page,source.pages,false);}
 }
 find('.tp-ticket-dialog-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  closed=true;source?.close();if(nativeUrl)URL.revokeObjectURL(nativeUrl);dialog.remove();
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
 });
 dialog.addEventListener('click',event=>{
  if(event.target===dialog){
   const bounds=dialog.getBoundingClientRect();
   if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();
  }
  const state=motion();if(!state)return;
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-reset-range')){ranges[page]=tpTicketFullRange();paint();return;}
  if(button.hasAttribute('data-save-range')){if(save(tpTicketRanges({...ranges,[page]:current()}),page)!==false)dialog.close();return;}
  if(button.dataset.original!==undefined){original=button.dataset.original==='true';camera=tpTicketFullRange();paint();return;}
  if(button.classList.contains('tp-ticket-range-map')){
   const bounds=button.firstElementChild.getBoundingClientRect();
   apply({...state.range,x:event.detail?tpTicketClamp((event.clientX-bounds.left)/bounds.width,0,1):.5,
    y:event.detail?tpTicketClamp((event.clientY-bounds.top)/bounds.height,0,1):.5});
  }
 });
 dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.stopPropagation();return;}
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  const state=motion();if(!state)return;
  const {width,height,range}=state;
  if(['+','=','-'].includes(event.key)){
   event.preventDefault();apply(tpTicketCameraMove(width,height,range,range.zoom+(event.key==='-'?-.25:.25),range.shape));return;
  }
  const direction={ArrowLeft:[.08,0],ArrowRight:[-.08,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[event.key];
  if(direction){event.preventDefault();apply(tpTicketCameraMove(width,height,range,range.zoom,range.shape,.5,.5,.5+direction[0],.5+direction[1]));}
 });
 tpTicketGestures(canvas,motion,apply);
 document.body.append(dialog);dialog.showModal();
 tpTicketOpenSource(attachment).then(loaded=>{
  if(closed){loaded.close();return;}
  source=loaded;page=tpTicketClamp(page,1,source.pages);loadPage(page);
 }).catch(()=>{
  if(!closed)status.textContent=attachment.image?'無法讀取圖片。':'無法載入 PDF 分頁。首次使用需要連線。';
 });
}

function tpTicketOpenForm(id){tpOtherEditingTicket=id||null;tpOtherResetImageDraft();openModal('<div class="tp-other-root tp-ticket-modal">'+tpOtherTicketForm()+'</div>');}

let tpOtherImageData='',tpOtherImageProcessing=false,tpOtherGesture=null,tpOtherSnapTimer=null,tpOtherBlockedClickUntil=0;
let tpOtherImageFilename='',tpOtherImageRemoved=false,tpOtherImageRequest=0;
function tpOtherChecklist(){
 if(!data.travelChecklist||!Array.isArray(data.travelChecklist.categories)||!Array.isArray(data.travelChecklist.tasks)){
  data.travelChecklist=tpOtherInitialChecklist();persist();
 }
 const cl=data.travelChecklist;
 cl.categories=cl.categories.filter(x=>typeof x==='string'&&x.trim()).slice(0,40);
 if(!cl.categories.length)cl.categories=['行李'];
 cl.tasks=cl.tasks.filter(x=>x&&typeof x.text==='string'&&typeof x.category==='string').slice(0,500);
 if(!cl.categories.includes(tpOtherSelectedCategory))tpOtherSelectedCategory=cl.categories[0];
 return cl;
}
function tpOtherTickets(){
 if(!Array.isArray(data.travelTickets))data.travelTickets=[];
 return data.travelTickets;
}
function tpOtherId(){return 'tp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);}
function tpOtherPending(){const x=tpOtherChecklist();return x.categories.flatMap(c=>x.tasks.filter(t=>t.category===c&&!t.done));}
function tpOtherAllowedImage(src){return /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(String(src||''))?src:'';}
function tpOtherCardHeader(kind,iconId,name,sub,tag){
 const show=tpOtherOpen===kind;
 return '<button type="button" class="tp-other-fold" data-tp-other-action="fold-'+kind+'" aria-expanded="'+show+'">'+
   '<span class="tp-other-fold-icon">'+(kind==='list'?'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/><rect x="8" y="2" width="8" height="5" rx="2"/><path d="m6.5 12 1.5 1.5 3-3M13 12h4m-10.5 6L8 19.5l3-3M13 18h4"/></svg>':icon(iconId))+'</span>'+
   '<span class="tp-other-fold-copy"><b>'+name+'</b><small>'+escapeHtml(sub)+'</small></span>'+
   (tag&&!show?'<span class="tp-other-headtag">'+escapeHtml(tag)+'</span>':'')+
   '<span class="tp-other-chevron">'+icon('chevron')+'</span></button>';
}
function tpOtherToolbar(){
 const cl=tpOtherChecklist();
 const tabs=cl.categories.map(c=>tpOtherEditingCategories?
   '<div class="tp-other-editcat'+(c===tpOtherSelectedCategory?' active':'')+'" data-tp-other-drag="'+escapeHtml(c)+'"><button type="button" class="name" data-tp-other-action="select-category" data-tp-other-cat="'+escapeHtml(c)+'" aria-pressed="'+(c===tpOtherSelectedCategory)+'">'+escapeHtml(c)+'</button><button type="button" class="tp-other-cat-delete" data-tp-other-action="delete-category" data-tp-other-cat="'+escapeHtml(c)+'" aria-label="刪除'+escapeHtml(c)+'"><svg class="tp-other-cat-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div>':
   '<button type="button" class="tp-other-cat'+(c===tpOtherSelectedCategory?' active':'')+'" data-tp-other-action="select-category" data-tp-other-cat="'+escapeHtml(c)+'">'+escapeHtml(c)+'</button>').join('');
 return '<div class="tp-other-toolbar"><div id="tpOtherCatViewport" class="tp-other-viewport'+(tpOtherEditingCategories?' editing':'')+'"><div class="tp-other-track">'+tabs+(tpOtherEditingCategories&&tpOtherAddingCategory?'<form id="tpOtherCategoryForm" class="tp-other-inline-category"><input name="name" required maxlength="20" placeholder="分類名稱" aria-label="分類名稱" autocomplete="off" enterkeyhint="done"><button type="submit" aria-label="確認新增"><svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12L10 17L19 7"/></svg></button></form>':'')+'</div></div>'+
 '<div class="tp-other-tools">'+(tpOtherEditingCategories&&!tpOtherAddingCategory?'<button type="button" class="tp-other-tool" data-tp-other-action="add-category" aria-label="新增分類">'+icon('plus')+'</button>':'')+
 '<button type="button" class="tp-other-tool'+(tpOtherEditingCategories?' active':'')+'" data-tp-other-action="toggle-categories-edit" aria-label="'+(tpOtherEditingCategories?'完成編輯':'編輯分類')+'">'+(tpOtherEditingCategories?'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12L10 17L19 7"/></svg>':icon('edit'))+'</button></div></div>';
}
function tpOtherChecklistBody(){
 const cl=tpOtherChecklist(),current=tpOtherSelectedCategory;
 const items=cl.tasks.filter(t=>t.category===current).map(t=>{
  const id=escapeHtml(t.id),text=escapeHtml(t.text);
  const check='<input type="checkbox" class="tp-other-check" data-tp-other-task="'+id+'"'+(t.done?' checked':'')+(tpOtherEditingCategories?' aria-label="完成：'+text+'"':'')+'>';
  return '<div class="tp-other-task'+(t.done?' done':'')+'">'+(tpOtherEditingCategories?
   check+'<input type="text" class="tp-other-task-text" data-tp-other-edit-task="'+id+'" value="'+text+'" maxlength="90" enterkeyhint="done" autocomplete="off" aria-label="編輯事項">'+
   '<button type="button" class="tp-other-trash" data-tp-other-action="delete-task" data-tp-other-id="'+id+'" aria-label="刪除事項">'+icon('trash')+'</button>':
   '<label>'+check+'<span>'+text+'</span></label>')+'</div>';
 }).join('');
 return tpOtherToolbar()+(tpOtherEditingCategories?'<p class="tp-other-help">輕掃瀏覽分類，點選切換，長按約 0.25 秒可拖曳排序。</p>':'')+
 items+(!tpOtherEditingCategories?'':
 '<div class="tp-other-blank" id="tpOtherBlankRow"><span class="tp-other-blank-square" aria-hidden="true"></span><input type="text" id="tpOtherNewTask" enterkeyhint="done" maxlength="90" autocomplete="off" placeholder="輸入新事項…" aria-label="輸入新事項"></div>');
}
function tpOtherTicketAttachment(old,form=false){
 if(form){
  if(tpOtherImageRemoved)return {};
  if(tpOtherPdfDraft)return {pdf:tpOtherPdfDraft};
  if(tpOtherImageData)return {image:tpOtherAllowedImage(tpOtherImageData)};
 }
 return old?.pdfKey?{pdfKey:old.pdfKey}:{image:tpOtherAllowedImage(old?.image)};
}
function tpOtherSaveTickets(tickets){
 localStorage.setItem('tp-data-v1',JSON.stringify({...data,travelTickets:tickets}));
 data.travelTickets=tickets;
}
function tpOtherTicketRangeEditor(id,form){
 const ticket=tpOtherTickets().find(item=>item.id===(form?tpOtherEditingTicket:id));
 const attachment=tpOtherTicketAttachment(ticket,form);
 if(!attachment.image&&!attachment.pdf&&!attachment.pdfKey)return;
 const ranges=form?(tpOtherRangeDraft??ticket?.attachmentRanges):ticket.attachmentRanges;
 const page=!form&&id===tpOtherSelectedTicket?tpOtherTicketPage:1;
 tpTicketAttachmentDialog({attachment,ranges,page,save:(next,selectedPage)=>{
  if(form){tpOtherRangeDraft=next;tpOtherSyncTicketImagePicker();return;}
  const item={...ticket};
  if(Object.keys(next).length)item.attachmentRanges=next;else delete item.attachmentRanges;
  try{tpOtherSaveTickets(tpOtherTickets().map(record=>record.id===id?item:record));}
  catch{toast('顯示範圍儲存失敗，請重試');return false;}
  tpOtherSelectedTicket=id;tpOtherTicketPage=selectedPage;tpOtherRefresh();toast('已儲存顯示範圍');
 }});
}
function tpOtherTicketImagePicker(){
 const old=tpOtherTickets().find(item=>item.id===tpOtherEditingTicket);
 const attachment=tpOtherTicketAttachment(old,true);
 const src=attachment.image,pdf=attachment.pdf||attachment.pdfKey;
 const title=tpOtherImageProcessing?'附件處理中…':pdf?'已選擇 PDF':src?'已選擇圖片':'選擇 PDF 或圖片';
 const subtitle=tpOtherImageProcessing?'正在讀取附件':pdf?(attachment.pdf?.name||old?.pdfName||'PDF'):src?(tpOtherImageFilename||'已有圖片，可選擇更換'):'票券截圖、QR Code 或確認書';
 const adjusted=Object.keys(tpTicketRanges(tpOtherRangeDraft??old?.attachmentRanges)).length>0;
 return '<button type="button" class="tp-other-ticket-upload" data-tp-other-action="pick-ticket-image" aria-label="選擇或更換票券附件">'+
 '<span class="tp-other-ticket-upload-tile">'+(src?'<img src="'+escapeHtml(src)+'" alt="票券圖片預覽">':icon('image'))+'</span>'+
 '<span class="tp-other-ticket-upload-copy" aria-live="polite"><b>'+title+'</b><small>'+escapeHtml(subtitle)+'</small></span>'+icon('chevron')+'</button>'+
 (src||pdf||tpOtherImageProcessing?'<div class="tp-other-ticket-upload-actions"><button type="button" class="tp-other-ticket-upload-remove" data-tp-other-action="remove-ticket-image">移除附件</button><button type="button" class="tp-ticket-crop" data-tp-other-action="range-ticket-form"'+(tpOtherImageProcessing?' disabled':'')+'>'+tpTicketCropIcon()+' 調整顯示範圍</button>'+(adjusted?'<span class="tp-ticket-range-mark">已設定</span>':'')+'</div>':'');
}
function tpOtherSyncTicketImagePicker(){
 const picker=$('tpOtherTicketImagePicker');
 if(!picker)return;
 const focused=picker.contains(document.activeElement);
 picker.innerHTML=tpOtherTicketImagePicker();
 if(focused)picker.querySelector('.tp-other-ticket-upload')?.focus({preventScroll:true});
}
function tpOtherResetImageDraft(removed=false){
 tpOtherImageRequest++;tpOtherPdfDraft=null;tpOtherRangeDraft=removed?{}:null;
 tpOtherImageData='';tpOtherImageFilename='';tpOtherImageRemoved=removed;tpOtherImageProcessing=false;
}
function tpOtherTicketForm(){
 const t=tpOtherTickets().find(x=>x.id===tpOtherEditingTicket);
 const formTitle=t?'編輯票券':'新增電子票券／預約';
 const options=['酒店','交通','景點門票','航班','其他'].map(v=>'<option'+(v===(t?.type||'酒店')?' selected':'')+'>'+v+'</option>').join('');
 return '<form id="tpOtherTicketForm" class="tp-other-ticket-form"><b>'+formTitle+'</b>'+
 '<label>名稱</label><input name="name" required maxlength="90" placeholder="例如：酒店確認書" value="'+escapeHtml(t?.name||'')+'">'+
 '<label>類型</label><select name="type">'+options+'</select>'+
 '<label>備註（選填）</label><textarea name="note" maxlength="500">'+escapeHtml(t?.note||'')+'</textarea>'+
 '<label for="tpOtherTicketImage">票券附件（選填）</label><input id="tpOtherTicketImage" type="file" accept="image/*,application/pdf,.pdf" hidden>'+
 '<div id="tpOtherTicketImagePicker">'+tpOtherTicketImagePicker()+'</div>'+
 '<div class="tp-other-actions"><button class="tp-other-secondary" type="button" data-tp-other-action="cancel-ticket">取消</button><button class="tp-other-primary" type="submit">儲存</button></div></form>';
}
function tpOtherTicketBody(){
 const list=tpOtherTickets(),selected=tpOtherTicketEditMode?null:list.find(ticket=>ticket.id===tpOtherSelectedTicket);
 const rows=list.map(ticket=>{
  const id=escapeHtml(ticket.id),label=ticket.pdfKey?'PDF':tpOtherAllowedImage(ticket.image)?'圖片':'';
  const type=ticket.type||'其他';
  const info=[type,ticket.note,tpOtherTicketEditMode&&label].filter(Boolean).join(' · ');
  const row='<button type="button" class="tp-other-ticket-row'+(ticket.id===tpOtherSelectedTicket?' selected':'')+'" data-tp-other-action="select-ticket" data-tp-other-id="'+id+'"><span class="tp-other-ticket-icon">'+icon(type==='酒店'?'hotel':type==='交通'?'train':'ticket')+'</span><span class="tp-other-ticket-text"><b>'+escapeHtml(ticket.name)+'</b><small>'+escapeHtml(info)+'</small></span>'+(!tpOtherTicketEditMode?'<small class="tp-ticket-tag">'+label+'</small>'+icon('chevron'):'')+'</button>';
  const actions=tpOtherTicketEditMode?((label?'<button type="button" class="tp-ticket-mini tp-ticket-crop" data-tp-other-action="range-ticket" data-tp-other-id="'+id+'" aria-label="調整顯示範圍">'+tpTicketCropIcon()+'</button>':'')+
   '<button type="button" class="tp-ticket-mini" data-tp-other-action="edit-ticket" data-tp-other-id="'+id+'" aria-label="編輯票券">'+icon('edit')+'</button><button type="button" class="tp-ticket-mini tp-ticket-delete" data-tp-other-action="delete-ticket" data-tp-other-id="'+id+'" aria-label="刪除">'+icon('trash')+'</button>'):'';
  return '<div class="tp-ticket-row-wrap">'+row+actions+'</div>';
 }).join('');
 const check='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
 const toolbar='<div class="tp-other-tickets-head"><b>'+(tpOtherTicketEditMode?'編輯票券':'我的票券')+'</b><button class="tp-other-primary" type="button" data-tp-other-action="new-ticket" aria-label="新增票券">'+icon('plus')+'</button><button type="button" class="tp-other-secondary'+(tpOtherTicketEditMode?' active':'')+'" data-tp-other-action="toggle-ticket-edit" aria-label="'+(tpOtherTicketEditMode?'完成編輯':'編輯票券')+'">'+(tpOtherTicketEditMode?check:icon('edit'))+'</button></div>';
 const empty='<div class="tp-other-empty">尚未新增票券或預約資料。</div>';
 if(!selected)return toolbar+(rows||empty);
 const pdf=selected.pdfKey,image=tpOtherAllowedImage(selected.image);
 const info=[selected.type||'其他',selected.note].filter(Boolean).join(' · ');
 const original=pdf?'<a id="tpTicketOpenOriginal" class="tp-other-secondary" target="_blank" rel="noopener" aria-label="開啟完整 PDF" title="開啟完整 PDF" hidden>'+tpTicketOriginalIcon()+'</a>':'';
 if(pdf||image)queueMicrotask(()=>tpTicketMountPreview(selected));
 return toolbar+rows+'<div class="tp-other-ticket-detail"'+(pdf?' data-pdf-preview':'')+'><div class="tp-ticket-detail-head"><div><b>'+escapeHtml(selected.name)+'</b>'+(pdf?'<span class="tp-ticket-inline-type"> · '+escapeHtml(selected.type||'其他')+'</span>'+(selected.note?'<p>'+escapeHtml(selected.note)+'</p>':''):'<p>'+escapeHtml(info)+'</p>')+'</div>'+original+'</div>'+
  (pdf||image?'<div id="tpTicketPdfPreview" data-ticket-id="'+escapeHtml(selected.id)+'" data-key="'+escapeHtml(pdf||'')+'">讀取附件…</div>':'<div class="tp-other-empty">尚未加入附件</div>')+'</div>';
}
function tpOtherCollapsedItems(){
 const cl=tpOtherChecklist();
 const category=tpOtherSelectedCategory;
 const tasks=cl.tasks.filter(t=>t.category===category);
 const pending=tasks.filter(t=>!t.done);
 if(!pending.length)return {category,items:tasks.slice(-3)};
 if(pending.length>=3)return {category,items:pending.slice(0,3)};
 const index=tasks.indexOf(pending[0]);
 const companions=[...tasks.slice(0,index).filter(t=>t.done).reverse(),...tasks.slice(index+1).filter(t=>t.done)].slice(0,3-pending.length);
 const chosen=new Set([...pending,...companions]);
 return {category,items:tasks.filter(t=>chosen.has(t))};
}
function tpOtherSummary(){
 const {items}=tpOtherCollapsedItems();
 return items.length?items.map(t=>
 '<label class="tp-other-quick'+(t.done?' done':'')+'"><input class="tp-other-check" type="checkbox" data-tp-other-task="'+escapeHtml(t.id)+'"'+(t.done?' checked':'')+'><span>'+escapeHtml(t.text)+'</span><small>'+(t.done?'已完成':'待完成')+'</small></label>').join(''):'<div class="tp-other-quick"><span>此分類尚未新增事項</span></div>';
}
function tpOtherWidgets(){
 const todo=tpOtherPending().filter(t=>t.category===tpOtherSelectedCategory),tickets=tpOtherTickets();
 const ticketOpen=tpOtherOpen==='ticket',checkOpen=tpOtherOpen==='list';
 return '<section class="tp-other-card'+(ticketOpen?' tp-other-open':'')+'" id="tpOtherTickets">'+
 tpOtherCardHeader('ticket','ticket','電子票券與預約資料',tickets.length+' 項預約資料','')+
 (ticketOpen?'<div class="tp-other-content">'+tpOtherTicketBody()+'</div>':'')+'</section>'+
 '<section class="tp-other-card'+(checkOpen?' tp-other-open':'')+'" id="tpOtherChecklist">'+
 tpOtherCardHeader('list','check','旅行清單',todo.length+' 項待完成',tpOtherCollapsedItems().category)+
 (checkOpen?'<div class="tp-other-content">'+tpOtherChecklistBody()+'</div>':'<div class="tp-other-summary">'+tpOtherSummary()+'</div>')+'</section>';
}
function tpOtherSaveTaskText(input){
 if(!input||input.dataset.tpOtherComposing==='1')return;
 const task=tpOtherChecklist().tasks.find(t=>String(t.id)===input.dataset.tpOtherEditTask);
 if(!task)return;
 const text=input.value.trim();
 if(!text){input.value=task.text;return;}
 if(text!==task.text){task.text=text;persist();}
 input.value=task.text;
}
function tpOtherCommitTaskEdits(){
 tpOtherSaveNewTask($('tpOtherNewTask'),false,false);
 document.querySelectorAll('#tpOtherChecklist input[data-tp-other-edit-task]').forEach(tpOtherSaveTaskText);
}
function tpOtherRefresh(){
 if(page!=='links')return;
 tpOtherCommitTaskEdits();
 const panel=$('screen')?.querySelector('[data-tp-view="other"]');
 if(!panel)return;
 tpLinkIconPreload();panel.innerHTML=linksPage();tpLinkIconMount(panel);
 const view=$('tpOtherCatViewport');
 if(view){view.scrollLeft=tpOtherCategoryScroll;tpOtherBindCategory(view);}
}
function tpOtherBindCategory(view){
 view.addEventListener('scroll',()=>{
  tpOtherCategoryScroll=view.scrollLeft;
  if(tpOtherGesture)return;
  clearTimeout(tpOtherSnapTimer);
  tpOtherSnapTimer=setTimeout(()=>tpOtherSnapCategory(view),180);
 },{passive:true});
 for(const kind of ['contextmenu','selectstart','dragstart'])view.addEventListener(kind,e=>{if(tpOtherEditingCategories&&!e.target.closest('.tp-other-inline-category'))e.preventDefault();});
}
function tpOtherSnapCategory(view){
 if(!view.isConnected||tpOtherGesture||tpOtherAddingCategory)return;
 const unit=view.clientWidth/4;if(!unit)return;
 const max=Math.max(0,view.scrollWidth-view.clientWidth);
 const target=Math.max(0,Math.min(max,Math.round(view.scrollLeft/unit)*unit));
 if(Math.abs(target-view.scrollLeft)>1)view.scrollTo({left:target,behavior:'smooth'});
}
function tpOtherSaveNewTask(input,refocus,refresh=true){
 if(!input||!input.isConnected||input.dataset.saved||input.dataset.tpOtherComposing==='1')return;
 const text=input.value.trim();if(!text)return;
 const cl=tpOtherChecklist();
 if(cl.tasks.length>=500){toast('已達待辦事項上限');return;}
 input.dataset.saved='yes';
 cl.tasks.push({id:tpOtherId(),category:tpOtherSelectedCategory,text,done:false});
 persist();
 if(refresh)tpOtherRefresh();
 if(refocus)$('tpOtherNewTask')?.focus();
}
function tpOtherReadPhoto(file){
 if(!file)return;
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){const request=++tpOtherImageRequest;tpOtherImageProcessing=true;tpOtherSyncTicketImagePicker();file.slice(0,5).text().then(header=>{if(request!==tpOtherImageRequest)return;if(header!=='%PDF-')throw Error('無效的 PDF 文件');tpOtherPdfDraft=file;tpOtherImageData='';tpOtherImageRemoved=false;tpOtherRangeDraft={};}).catch(e=>{if(request===tpOtherImageRequest)toast(e.message);}).finally(()=>{if(request===tpOtherImageRequest){tpOtherImageProcessing=false;tpOtherSyncTicketImagePicker();}});return;}
 if(!file.type.startsWith('image/')){toast('請選擇 PDF 或圖片');return;}
 if(file.size>20*1024*1024){toast('圖片需要小於 20 MB');return;}
 const request=++tpOtherImageRequest;
 tpOtherImageProcessing=true;tpOtherSyncTicketImagePicker();
 const done=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('圖片讀取失敗'));reader.readAsDataURL(blob);});
 Promise.resolve().then(async()=>{
  let blob=file;
  try{
   const bmp=await createImageBitmap(file),ratio=Math.min(1,1200/Math.max(bmp.width,bmp.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio));
   canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
   blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('圖片壓縮失敗')),'image/jpeg',.72));
  }catch{/* Preserve compatible image files when canvas is unavailable. */}
  const value=String(await done(blob));
  if(!tpOtherAllowedImage(value)||value.length>2000000)throw Error('圖片儲存容量不足，請換較小的圖片');
  if(request!==tpOtherImageRequest)return;
  tpOtherPdfDraft=null;tpOtherImageData=value;tpOtherImageFilename=file.name||'票券圖片';tpOtherImageRemoved=false;tpOtherRangeDraft={};
 }).catch(err=>{if(request===tpOtherImageRequest)toast(err.message||'圖片讀取失敗');}).finally(()=>{if(request===tpOtherImageRequest){tpOtherImageProcessing=false;tpOtherSyncTicketImagePicker();}});
}
function tpOtherSelectedImageRemove(){return tpOtherImageRemoved;}
function tpOtherCategoryModal(name){
 const cl=tpOtherChecklist();

 if(!cl.categories.includes(name))return;
 if(cl.categories.length<2){openModal('<h2>無法刪除分類</h2><p>至少保留一個分類。</p><div class="actions"><button type="button" class="btn" data-action="close">確定</button></div>');return;}
 const to=cl.categories.find(c=>c!==name);
 openModal('<div class="tp-category-delete-confirm" role="alertdialog" aria-modal="true" aria-labelledby="tpCategoryDeleteTitle" aria-describedby="tpCategoryDeleteMessage"><div class="tp-category-delete-icon">'+icon('trash')+'</div><h2 id="tpCategoryDeleteTitle">刪除分類</h2><p id="tpCategoryDeleteMessage">確定刪除「'+escapeHtml(name)+'」？</p><p class="muted">此分類的事項將保留並轉移至「'+escapeHtml(to)+'」。</p><div class="actions"><button type="button" class="btn" data-action="close">取消</button><button type="button" id="tpOtherConfirmCategoryDelete" class="btn danger">刪除</button></div></div>');
 $('tpOtherConfirmCategoryDelete').addEventListener('click',()=>{
  const current=tpOtherChecklist(),target=current.categories.find(c=>c!==name);
  if(!current.categories.includes(name)||!target){closeModal();return;}
  current.tasks.forEach(t=>{if(t.category===name)t.category=target;});
  current.categories=current.categories.filter(c=>c!==name);
  if(tpOtherSelectedCategory===name)tpOtherSelectedCategory=target;
  tpOtherCategoryScroll=0;persist();closeModal();tpOtherRefresh();
 });
}
function tpOtherHandleClick(ev){
 const btn=ev.target.closest('[data-tp-other-action]');if(!btn||!btn.closest('.tp-other-root'))return;
 ev.preventDefault();ev.stopImmediatePropagation();
 const action=btn.dataset.tpOtherAction,cl=tpOtherChecklist(),id=btn.dataset.tpOtherId,name=btn.dataset.tpOtherCat;
 if(action==='select-category'&&Date.now()<tpOtherBlockedClickUntil)return;
 tpOtherCommitTaskEdits();
 switch(action){
 case 'fold-ticket':tpOtherOpen=tpOtherOpen==='ticket'?null:'ticket';tpOtherTicketEditMode=false;break;
 case 'fold-list':tpOtherTicketEditMode=false;tpOtherOpen=tpOtherOpen==='list'?null:'list';break;
 case 'select-category':if(!cl.categories.includes(name))return;tpOtherSelectedCategory=name;break;
 case 'toggle-categories-edit':tpOtherEditingCategories=!tpOtherEditingCategories;tpOtherAddingCategory=false;tpOtherDeletingCategory=null;tpOtherCategoryScroll=0;break;
 case 'add-category':if(cl.categories.length>=40){toast('最多可新增 40 個分類');return;}tpOtherAddingCategory=true;break;
 case 'cancel-add-category':tpOtherAddingCategory=false;break;
 case 'delete-category':tpOtherCategoryModal(name);return;
 case 'cancel-delete-category':tpOtherDeletingCategory=null;break;
 case 'confirm-delete-category':{
  if(cl.categories.length<2){toast('至少保留一個分類');return;}
  const old=tpOtherDeletingCategory,to=cl.categories.find(c=>c!==old);
  if(!old||!to)return;
  cl.tasks.forEach(t=>{if(t.category===old)t.category=to;});
  cl.categories=cl.categories.filter(c=>c!==old);
  if(tpOtherSelectedCategory===old)tpOtherSelectedCategory=to;
  tpOtherDeletingCategory=null;tpOtherCategoryScroll=0;persist();break;
 }
 case 'delete-task':if(!tpOtherEditingCategories||tpOtherOpen!=='list')return;cl.tasks=cl.tasks.filter(t=>String(t.id)!==id);persist();break;
 case 'pick-ticket-image':$('tpOtherTicketImage')?.click();return;
 case 'remove-ticket-image':{
  tpOtherResetImageDraft(true);const input=$('tpOtherTicketImage');if(input)input.value='';
  tpOtherSyncTicketImagePicker();return;
 }
 case 'range-ticket-form':if(!tpOtherImageProcessing)tpOtherTicketRangeEditor(null,true);return;
 case 'range-ticket':if(tpOtherTicketEditMode)tpOtherTicketRangeEditor(id,false);return;
 case 'toggle-ticket-edit':tpOtherTicketEditMode=!tpOtherTicketEditMode;break;
 case 'new-ticket':tpTicketOpenForm(null);return;
 case 'cancel-ticket':tpOtherEditingTicket=null;tpOtherResetImageDraft();closeModal();return;
 case 'select-ticket':if(tpOtherTicketEditMode){tpTicketOpenForm(id);return;}tpOtherSelectedTicket=tpOtherSelectedTicket===id?null:id;tpOtherTicketPage=1;tpOtherTicketFormOpen=false;tpOtherResetImageDraft();break;
 case 'edit-ticket':if(tpOtherTicketEditMode)tpTicketOpenForm(id);return;
 case 'delete-ticket':{if(!tpOtherTicketEditMode)return;const t=tpOtherTickets().find(x=>x.id===id);if(!t)return;openModal('<div class="tp-ticket-delete-confirm"><div class="tp-ticket-delete-heading"><span class="tp-ticket-delete-symbol">'+icon('trash')+'</span><h2>刪除票券</h2></div><p>確定刪除「<b>'+escapeHtml(t.name)+'</b>」？</p><p class="tp-ticket-delete-note">刪除後將無法復原。</p><div class="actions"><button type="button" class="btn" data-action="close">取消</button><button type="button" class="btn danger" id="tpTicketDeleteConfirm">刪除</button></div></div>');$('tpTicketDeleteConfirm').onclick=()=>{data.travelTickets=tpOtherTickets().filter(x=>x.id!==id);if(tpOtherSelectedTicket===id)tpOtherSelectedTicket=null;persist();closeModal();tpOtherRefresh();};return;}
 default:return;
 }
 tpOtherRefresh();
 if(action==='add-category'){const view=$('tpOtherCatViewport'),input=$('tpOtherCategoryForm')?.querySelector('input');if(view)view.scrollLeft=view.scrollWidth;input?.focus({preventScroll:true});}
}
document.addEventListener('click',tpOtherHandleClick,true);
document.addEventListener('click',ev=>{
 const row=ev.target.closest('#tpOtherBlankRow');
 if(row&& !ev.target.closest('input'))$('tpOtherNewTask')?.focus();
});
document.addEventListener('compositionstart',ev=>{
 if(ev.target.matches('input[data-tp-other-edit-task],#tpOtherNewTask'))ev.target.dataset.tpOtherComposing='1';
});
document.addEventListener('compositionend',ev=>{
 if(!ev.target.matches('input[data-tp-other-edit-task],#tpOtherNewTask'))return;
 delete ev.target.dataset.tpOtherComposing;
 if(ev.target.id==='tpOtherNewTask'){
  if(document.activeElement!==ev.target)tpOtherSaveNewTask(ev.target,false);
  return;
 }
 if(document.activeElement!==ev.target)tpOtherSaveTaskText(ev.target);
});
document.addEventListener('keydown',ev=>{
 if(ev.isComposing||ev.keyCode===229||ev.target.dataset?.tpOtherComposing==='1')return;
 if(ev.target.matches('input[data-tp-other-edit-task]')){
  if(ev.key==='Enter'){ev.preventDefault();tpOtherSaveTaskText(ev.target);ev.target.blur();}
  if(ev.key==='Escape'){ev.preventDefault();const task=tpOtherChecklist().tasks.find(t=>String(t.id)===ev.target.dataset.tpOtherEditTask);if(task)ev.target.value=task.text;ev.target.blur();}
  return;
 }
 if(ev.target.id!=='tpOtherNewTask')return;
 if(ev.key==='Enter'){ev.preventDefault();tpOtherSaveNewTask(ev.target,true);}
 if(ev.key==='Escape'){ev.target.value='';ev.target.blur();}
});
document.addEventListener('focusout',ev=>{
 if(ev.target.matches('input[data-tp-other-edit-task]')){tpOtherSaveTaskText(ev.target);return;}
 if(ev.target.id==='tpOtherNewTask'&&ev.target.value.trim()){
  const input=ev.target;setTimeout(()=>tpOtherSaveNewTask(input,false),0);
 }
});
// iOS may dismiss the keyboard without blurring the input.
let tpOtherKeyboardSession=null;
document.addEventListener('focusin',ev=>{
 if(ev.target.id!=='tpOtherNewTask')return;
 const v=window.visualViewport;
 tpOtherKeyboardSession={input:ev.target,base:Math.max(v?.height||0,document.documentElement.clientHeight,window.innerHeight),opened:false,width:window.innerWidth};
});
function tpOtherWatchKeyboard(){
 const s=tpOtherKeyboardSession,v=window.visualViewport;
 if(!s||!v||!s.input.isConnected||document.activeElement!==s.input||window.innerWidth!==s.width){tpOtherKeyboardSession=null;return;}
 if(v.scale!==1)return;
 if(s.base-v.height>150)s.opened=true;
 if(s.opened&&s.base-v.height<70){
  tpOtherKeyboardSession=null;
  s.input.blur();
  tpOtherSaveNewTask(s.input,false);
 }
}
window.visualViewport?.addEventListener('resize',tpOtherWatchKeyboard);
window.addEventListener('pagehide',tpOtherCommitTaskEdits);
document.addEventListener('visibilitychange',()=>{if(document.hidden)tpOtherCommitTaskEdits();});
document.addEventListener('change',ev=>{
 if(ev.target.matches('input[data-tp-other-edit-task]')){tpOtherSaveTaskText(ev.target);return;}
 const task=ev.target.closest('input[data-tp-other-task]');
 if(task&&task.closest('.tp-other-root')){
  const t=tpOtherChecklist().tasks.find(x=>x.id===task.dataset.tpOtherTask);
  if(t){t.done=task.checked;persist();tpOtherRefresh();}
  return;
 }
 if(ev.target.id==='tpOtherTicketImage'){const file=ev.target.files?.[0];ev.target.value='';tpOtherReadPhoto(file);}
});
document.addEventListener('submit',ev=>{
 if(ev.target.id==='tpOtherCategoryForm'){
  ev.preventDefault();ev.stopImmediatePropagation();
  const cl=tpOtherChecklist(),name=String(new FormData(ev.target).get('name')||'').trim();
  if(!name)return;
  if(cl.categories.length>=40){toast('最多可新增 40 個分類');return;}
  if(cl.categories.some(c=>c.toLowerCase()===name.toLowerCase())){toast('分類名稱已存在');return;}
  cl.categories.push(name);tpOtherSelectedCategory=name;tpOtherAddingCategory=false;
  tpOtherCategoryScroll=Math.max(0,(cl.categories.length-4)*(($('tpOtherCatViewport')?.clientWidth||300)/4));
  persist();tpOtherRefresh();const view=$('tpOtherCatViewport');if(view)view.scrollLeft=view.scrollWidth;return;
 }
 if(ev.target.id==='tpOtherTicketForm'){
  ev.preventDefault();ev.stopImmediatePropagation();
  if(tpOtherImageProcessing)return;
  const form=ev.target,submit=form.querySelector('[type=submit]');
  if(submit.disabled)return;
  const fields=new FormData(form),name=String(fields.get('name')||'').trim();if(!name)return;
  const list=tpOtherTickets(),old=list.find(ticket=>ticket.id===tpOtherEditingTicket);
  if(!old&&list.length>=100){toast('已達票券上限');return;}
  const item={...(old||{id:tpOtherId(),image:''}),name,type:String(fields.get('type')||'酒店'),note:String(fields.get('note')||'').trim()};
  const pdf=tpOtherPdfDraft,image=tpOtherImageData,removed=tpOtherImageRemoved,ranges=tpOtherRangeDraft;
  if(pdf||image||removed){delete item.pdfKey;delete item.pdfName;item.image=image||'';delete item.attachmentRanges;}
  if(ranges){
   if(!removed&&Object.keys(ranges).length)item.attachmentRanges=ranges;
   else delete item.attachmentRanges;
  }
  submit.disabled=true;
  (async()=>{
   let newPdfKey,committed=false;
   try{
    if(pdf){
     const blob=new Blob([await pdf.arrayBuffer()],{type:'application/pdf'});
     if(!form.isConnected)return;
     newPdfKey=tpOtherId();await tpTicketFile('put',newPdfKey,blob);item.pdfKey=newPdfKey;item.pdfName=pdf.name;
    }
    if(!form.isConnected)return;
    const latest=tpOtherTickets();
    tpOtherSaveTickets(old?latest.map(ticket=>ticket.id===old.id?item:ticket):[item,...latest]);
    committed=true;
    tpOtherSelectedTicket=item.id;if(item.id!==old?.id||pdf||image||removed)tpOtherTicketPage=1;
    tpOtherEditingTicket=null;tpOtherTicketEditMode=false;tpOtherResetImageDraft();closeModal();tpOtherRefresh();toast('票券已儲存');
   }catch{
    if(form.isConnected){toast('附件或票券儲存失敗，請重試');submit.disabled=false;}
   }finally{
    if(newPdfKey&&!committed)tpTicketFile('delete',newPdfKey).catch(()=>{});
   }
  })();

 }
},true);
function tpOtherNearestCategory(view,x){
 const b=view.getBoundingClientRect();let selected=-1,best=Infinity;
 view.querySelectorAll('.tp-other-editcat').forEach((el,i)=>{
  const r=el.getBoundingClientRect();if(r.right<=b.left||r.left>=b.right)return;
  const mid=(Math.max(r.left,b.left)+Math.min(r.right,b.right))/2,dist=Math.abs(mid-x);
  if(dist<best){selected=i;best=dist;}
 });
 return selected;
}
function tpOtherDragPreview(g,x){
 const r=g.view.getBoundingClientRect(),xx=Math.max(r.left+23,Math.min(r.right-23,x));
 const ghost=$('tpOtherDragGhost');if(!ghost)return;
 ghost.style.left=xx+'px';ghost.style.top=(r.top+r.height/2)+'px';
 g.to=tpOtherNearestCategory(g.view,xx);
 g.view.querySelectorAll('.tp-other-editcat').forEach((el,i)=>{
  el.classList.toggle('source',i===g.from);
  el.classList.toggle('target',i===g.to&&i!==g.from);
 });
}
document.addEventListener('pointerdown',ev=>{
 if(!tpOtherEditingCategories||tpOtherOpen!=='list'||ev.target.closest('.tp-other-cat-delete'))return;
 const el=ev.target.closest('[data-tp-other-drag]'),view=ev.target.closest('#tpOtherCatViewport');
 if(!el||!view)return;
 clearTimeout(tpOtherSnapTimer);
 const g={id:ev.pointerId,x:ev.clientX,y:ev.clientY,view,start:view.scrollLeft,from:tpOtherChecklist().categories.indexOf(el.dataset.tpOtherDrag),to:-1,mode:'pending',timer:null};
 if(g.from<0)return;tpOtherGesture=g;
 g.timer=setTimeout(()=>{
  if(tpOtherGesture!==g||g.mode!=='pending')return;
  g.mode='drag';g.to=g.from;g.lock=view.scrollLeft;
  const ghost=$('tpOtherDragGhost');if(ghost){ghost.textContent=tpOtherChecklist().categories[g.from];ghost.hidden=false;}
  try{view.setPointerCapture(g.id);}catch{}
  tpOtherDragPreview(g,g.x);
 },250);
},true);
document.addEventListener('pointermove',ev=>{
 const g=tpOtherGesture;if(!g||ev.pointerId!==g.id)return;
 const dx=ev.clientX-g.x,dy=ev.clientY-g.y;
 if(g.mode==='pending'&&(Math.abs(dx)>8||Math.abs(dy)>9)){clearTimeout(g.timer);g.mode='scroll';}
 if(g.mode==='scroll'){ev.preventDefault();g.view.scrollLeft=g.start-dx;tpOtherCategoryScroll=g.view.scrollLeft;}
 if(g.mode==='drag'){ev.preventDefault();g.view.scrollLeft=g.lock;tpOtherDragPreview(g,ev.clientX);}
},{passive:false});
document.addEventListener('pointerup',ev=>{
 const g=tpOtherGesture;if(!g||ev.pointerId!==g.id)return;
 clearTimeout(g.timer);tpOtherGesture=null;
 const ghost=$('tpOtherDragGhost');if(ghost)ghost.hidden=true;
 if(g.mode==='drag'){
  tpOtherBlockedClickUntil=Date.now()+450;
  if(g.to>=0&&g.to!==g.from){
   const cl=tpOtherChecklist(),cat=cl.categories.splice(g.from,1)[0];
   cl.categories.splice(g.to,0,cat);persist();
  }
  tpOtherCategoryScroll=g.view.scrollLeft;tpOtherRefresh();
 }else if(g.mode==='scroll'){tpOtherBlockedClickUntil=Date.now()+300;tpOtherSnapCategory(g.view);}
},true);
document.addEventListener('pointercancel',ev=>{
 if(tpOtherGesture?.id!==ev.pointerId)return;
 clearTimeout(tpOtherGesture.timer);tpOtherGesture=null;
 const ghost=$('tpOtherDragGhost');if(ghost)ghost.hidden=true;
 tpOtherRefresh();
},true);

function linksPage(){
  const valid=(Array.isArray(data.favs)?data.favs:[]).map((item,index)=>({item,index,url:normalizeLinkUrl(item?.url)})).filter(({item,url})=>item&&url&&String(item.name||'').trim());
  const links=valid.map(({item,url})=>
    '<a class="tp-other-link-row" href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer" aria-label="開啟 '+escapeHtml(item.name)+'">'+
      '<span class="tp-other-link-favicon" data-tp-link-icon="'+escapeHtml(item.iconData||item.iconUrl||siteFavicon(url))+'" data-site-url="'+escapeHtml(url)+'" data-custom-icon="'+(item.iconData||item.iconUrl?'1':'0')+'">'+icon('link')+'</span>'+
      '<span class="tp-other-link-copy"><b>'+escapeHtml(item.name)+'</b><small>'+escapeHtml(item.note||new URL(url).hostname.replace(/^www\./,''))+'</small></span>'+
      icon('chevron')+'</a>').join('');
  return '<div class="tp-other-root">'+
    tpOtherWidgets()+
    '<section class="tp-other-card tp-other-links">'+
      '<div class="tp-other-links-heading"><span class="tp-other-fold-icon">'+icon('link')+'</span>'+
        '<span class="tp-other-fold-copy"><b>我的常用連結</b><small>'+valid.length+' 個已儲存連結</small></span></div>'+
      '<div class="tp-other-links-list">'+(links||'<div class="tp-other-links-empty">目前沒有已儲存連結。請到右上角設定新增。</div>')+'</div>'+
    '</section>'+
    '<div id="tpOtherDragGhost" class="tp-other-ghost" hidden></div></div>';
}
/* Live link icon preview: custom upload > custom URL > website favicon > globe. */
function tpUpdateLinkIconPreview(form){
 if(!form||!form.isConnected)return;
 const box=form.querySelector('#linkIconPreview'),status=form.querySelector('#linkIconStatus');
 if(!box||!status)return;
 const raw=form.querySelector('#linkIconUrl')?.value.trim()||'';
 const uploaded=form.querySelector('#linkIconData')?.value||'';
 const site=form.querySelector('#linkUrl')?.value.trim()||'';
 const globe='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/></svg>';
 const validUrl=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}};
 const custom=validUrl(raw);
 const fallback=validUrl(/^https?:\/\//i.test(site)?site:'https://'+site);
 const favicon=fallback?siteFavicon(fallback):'';
 const source=uploaded||custom||favicon;
 status.textContent=uploaded?'已上傳自訂圖片':raw&&!custom?'請輸入完整圖片網址':custom?'':favicon?'自動使用網站圖示':'';
 box.replaceChildren();
 if(!source){box.innerHTML=globe;return;}
 const img=document.createElement('img');img.alt='Icon 即時預覽';
 img.onerror=()=>{if(img.parentNode!==box)return;if(source!==favicon&&favicon){img.onerror=()=>{box.innerHTML=globe;status.textContent='無法載入圖片'};img.src=favicon;}else{box.innerHTML=globe;status.textContent='無法載入圖片';}};
 box.append(img);img.src=source;
}
document.addEventListener('input',event=>{
 if(!['linkIconUrl','linkUrl'].includes(event.target.id))return;
 const form=event.target.closest('#linkForm');if(!form)return;
 if(event.target.id==='linkIconUrl'&&event.target.value.trim())form.querySelector('#linkIconData').value='';
 tpUpdateLinkIconPreview(form);
});
document.addEventListener('reset',event=>{
 if(event.target.id!=='linkForm')return;
 const form=event.target;
 setTimeout(()=>{
  const previous=editingLink===null?null:data.favs[editingLink];
  form.querySelector('#linkIconData').value=previous?.iconData||'';
  tpUpdateLinkIconPreview(form);
 },0);
});
document.addEventListener('click',event=>{
 if(event.target.id!=='linkClearIcon')return;
 const form=event.target.closest('form');if(!form)return;
 form.querySelector('#linkIconData').value='';form.querySelector('#linkIconUrl').value='';
 tpUpdateLinkIconPreview(form);
});
function manageLinksPanel(){
 const items=Array.isArray(data.favs)?data.favs:[];
 return `<h2>其他 · 連結管理</h2><p class="muted">在這裏新增、編輯及刪除常用網站。</p><div class="actions">${button('新增連結','addLink','primary')}</div>
 ${items.map((item,index)=>`<div class="tp-manage-item"><span class="grow"><b>${escapeHtml(item.name||'未命名連結')}</b><small>${escapeHtml(item.url||'')}</small></span><button type="button" class="tp-link-icon-btn" data-action="editLink:${index}" aria-label="編輯連結" title="編輯連結"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4L16.5 3.5Z"/></svg></button><button type="button" class="tp-link-icon-btn tp-link-delete-btn" data-action="deleteLink:${index}" aria-label="刪除連結" title="刪除連結"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 3h4l1 4H9l1-4ZM6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg></button></div>`).join('')||'<p class="muted">尚未儲存任何連結。</p>'}`;
}
function linkForm(index=null){
  const item=index===null?{name:'',url:'',note:''}:data.favs[index];
  if(!item)return;
  editingLink=index;
  openModal(`<h2>${index===null?'新增連結':'編輯連結'}</h2>
    <form id="linkForm" class="form">
      <label for="linkName">連結名稱</label><input id="linkName" name="name" maxlength="80" required value="${escapeHtml(item.name||'')}" placeholder="例如：酒店預約、JR 時刻表">
      <label for="linkUrl">網站網址</label><input id="linkUrl" name="url" type="text" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="2048" required value="${escapeHtml(item.url||'')}" placeholder="https://example.com">
      <div class="tp-link-icon-heading"><label for="linkIconUrl">自訂 Icon（選填）</label><button type="button" class="tp-link-clear-icon" id="linkClearIcon">清除自訂 Icon</button></div>
      <div class="tp-link-icon-row"><div class="tp-link-preview-image" id="linkIconPreview" role="img" aria-label="Icon 即時預覽" title="Icon 即時預覽"></div><input id="linkIconUrl" name="iconUrl" type="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="2048" value="${escapeHtml(item.iconUrl||'')}" placeholder="貼上圖片網址"><input id="linkIconData" type="hidden" name="iconData" value="${escapeHtml(item.iconData||'')}"><span id="linkIconStatus" class="sr-only" aria-live="polite"></span></div>
      <label for="linkNote">備註（選填）</label><textarea id="linkNote" name="note" maxlength="180" rows="2" placeholder="用途或重要資訊">${escapeHtml(item.note||'')}</textarea>
      <div class="actions tp-link-form-actions"><button type="reset" class="btn tp-link-reset">還原</button><button type="submit" class="btn primary">${icon('link')} 儲存連結</button></div>
    </form>`);
  tpUpdateLinkIconPreview(document.querySelector('#linkForm'));
}
/* Keep only one settings section expanded, as in the interactive preview. */
document.addEventListener('click',event=>{
 const summary=event.target.closest('.tp-settings-ios .tp-settings-accordion > summary');
 if(!summary)return;
 const current=summary.parentElement;
 if(current.open)return;
 current.closest('.tp-settings-group')?.querySelectorAll('.tp-settings-accordion[open]').forEach(other=>{if(other!==current)other.open=false;});
});
/* Settings-only countdown composer. Save blobs and layout atomically in its own database. */
const TP_CD_LIMIT=12,TP_CD_FILE_MAX=10*1024*1024,TP_CD_TOTAL_MAX=50*1024*1024;
const TP_CD_TYPES=['image/gif','image/png','image/jpeg','image/webp'];
let tpCdDispose=null;
function tpCdDefault(){
 return {version:1,enabled:true,source:'flight',date:'2027-01-09T10:25',message:'去旅行啦😭😭🎉🎉',color:'#173e62',confetti:true,dance:true,assets:[],objects:[{id:'text',x:50,y:47,size:34,angle:0,z:100,mirror:false}]};
}
function tpCdClamp(n,min,max,fallback){return Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;}
function tpCdNormalize(raw){
 const base=tpCdDefault(),r=raw&&typeof raw==='object'?raw:{},seen=new Set();
 let bytes=0;
 base.assets=(Array.isArray(r.assets)?r.assets:[]).filter(a=>{
  if(!a||typeof a.id!=='string'||a.id==='text'||seen.has(a.id)||!(a.blob instanceof Blob)||!TP_CD_TYPES.includes(a.blob.type)||a.blob.size<=0||a.blob.size>TP_CD_FILE_MAX||seen.size>=TP_CD_LIMIT||bytes+a.blob.size>TP_CD_TOTAL_MAX)return false;
  seen.add(a.id);bytes+=a.blob.size;return true;
 }).map(a=>({id:a.id,name:String(a.name||'圖片').slice(0,180),blob:a.blob}));
 const old=Array.isArray(r.objects)?r.objects:[];
 base.objects=['text',...base.assets.map(a=>a.id)].map((id,i)=>{
  const o=old.find(v=>v&&v.id===id)||{},t=id==='text';
  return {id,x:tpCdClamp(o.x,0,100,t?50:20+((i-1)%3)*30),y:tpCdClamp(o.y,0,100,t?47:((i-1)%2?74:23)),size:tpCdClamp(o.size,t?12:20,t?48:180,t?34:76),angle:tpCdClamp(o.angle,-180,180,0),z:tpCdClamp(o.z,-10000,10000,t?100:i),mirror:o.mirror===true};
 });
 base.enabled=r.enabled!==false;base.source=r.source==='custom'?'custom':'flight';
 base.date=typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(r.date)?r.date:base.date;
 base.message=typeof r.message==='string'?r.message.slice(0,100):base.message;
 base.color=typeof r.color==='string'&&/^#[0-9a-f]{6}$/i.test(r.color)?r.color:base.color;
 base.confetti=r.confetti!==false;base.dance=r.dance!==false;
 return base;
}
function tpCdDb(){
 return new Promise((resolve,reject)=>{
  let req;try{req=indexedDB.open('cheap-countdown-v1',1);}catch(e){reject(e);return;}
  let blocked=false;
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('settings'))req.result.createObjectStore('settings');};
  req.onerror=()=>reject(req.error||Error('無法開啟倒數儲存空間'));
  req.onblocked=()=>{blocked=true;reject(Error('倒數儲存空間被其他頁面佔用'));};
  req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
async function tpCdLegacyStore(write,value){
 const db=await tpCdDb();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('settings',write?'readwrite':'readonly');
  const store=tx.objectStore('settings'),req=write?store.put(value,'current'):store.get('current');
  let result;
  req.onsuccess=()=>{result=req.result;};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=tx.onerror=()=>reject(tx.error||req.error||Error('倒數設定儲存失敗'));
 });}finally{db.close();}
}

const TP_CD_LOCAL_KEY='cheap-countdown-settings-v2';
function tpCdAssetDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('cheap-countdown-assets-v2',1);req.onupgradeneeded=()=>req.result.createObjectStore('assets');req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);});}
async function tpCdAssetTransaction(write,records){const db=await tpCdAssetDb();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('assets',write?'readwrite':'readonly'),store=tx.objectStore('assets');let result; if(write){for(const record of records)store.put(record,record.id);}else{const req=store.getAll();req.onsuccess=()=>result=req.result;}tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(tx.error||Error('圖片資料庫交易失敗'));});}finally{db.close();}}
async function tpCdStore(write,value){
 if(!write){const raw=localStorage.getItem(TP_CD_LOCAL_KEY);if(!raw)return tpCdLegacyStore(false);const meta=JSON.parse(raw);if(!meta.assets.length)return meta;const records=await tpCdAssetTransaction(false);return {...meta,assets:meta.assets.map(a=>{const record=records.find(r=>r.id===a.id);if(!record)throw Error('找不到圖片 '+a.name);return {...a,blob:new Blob([record.bytes],{type:record.type})};})};}
 const previous=JSON.parse(localStorage.getItem(TP_CD_LOCAL_KEY)||'null');const existing=new Set((previous?.assets||[]).map(a=>a.id));const records=[];for(const a of value.assets){if(!existing.has(a.id))records.push({id:a.id,type:a.blob.type,bytes:await a.blob.arrayBuffer()});}
 if(records.length)await tpCdAssetTransaction(true,records);
 const meta={...value,assets:value.assets.map(a=>({id:a.id,name:a.name}))};localStorage.setItem(TP_CD_LOCAL_KEY,JSON.stringify(meta));
}
function tpCdTarget(state){
 if(state.source==='custom')return {date:state.date.slice(0,10).replace(/-/g,'.'),label:state.date.replace('T',' ')+'（香港時間）',time:Date.parse(state.date+(state.date.length===16?':00':'')+'+08:00')};
 const cfg=tpFlightConfig('out'),cached=tpFlightReadCache().out;
 const time=tpFlightDeparture(cfg,cached?.query===cfg.code+'|'+cfg.date?cached.flight:null);
 let label=cfg.code+' · '+cfg.date;
 if(Number.isFinite(time)){
  try{label+=' · '+new Intl.DateTimeFormat('zh-HK',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(time))+'（香港時間）';}catch{}
 }else label+=' · 尚未有確切起飛時間，可選自訂時間';
 return {date:cfg.date.replace(/-/g,'.'),label,time};
}

/* Live homepage countdown: absolute target, no additional flight requests. */
var tpHomeCdState=null,tpHomeCdRoot=null,tpHomeCdMode='',tpHomeCdTargetKey=null,tpHomeCdUrls=[],tpHomeCdCelebrated=null,tpHomeCdRevision=0;
function tpHomeCdClear(){for(const u of tpHomeCdUrls||[])URL.revokeObjectURL(u);tpHomeCdUrls=[];if(tpHomeCdRoot)tpHomeCdRoot.replaceChildren();tpHomeCdMode='';}
function tpHomeCdSet(state){tpHomeCdRevision=(tpHomeCdRevision||0)+1;tpHomeCdClear();tpHomeCdState=state;tpHomeCdTick();}
function tpHomeCdPhase(time,now){return !Number.isFinite(time)?'hidden':now<time?'countdown':now<time+10000?'celebrate':'hidden';}
function tpHomeCdTick(){
 const root=document.getElementById('tpHomeCountdown');
 if(root!==tpHomeCdRoot){tpHomeCdClear();tpHomeCdRoot=root;}
 if(!root)return;
 const s=tpHomeCdState;
 if(page!=='home'||!s||!s.enabled){if(tpHomeCdMode)tpHomeCdClear();root.hidden=true;return;}
 const target=tpCdTarget(s),now=Date.now(),mode=tpHomeCdPhase(target.time,now);
 if(mode==='hidden'){if(tpHomeCdMode)tpHomeCdClear();root.hidden=true;return;}
 root.hidden=false;
 if(mode!==tpHomeCdMode||target.time!==tpHomeCdTargetKey||!root.querySelector('.tp-home-cd-card')){
  tpHomeCdClear();tpHomeCdMode=mode;tpHomeCdTargetKey=target.time;
  const card=document.createElement('section');card.className='glass tp-home-cd-card '+(mode==='celebrate'?'tp-home-cd-party':'');
  const head=document.createElement('div');head.className='tp-home-cd-head';const title=document.createElement('span');title.className='heading';title.innerHTML=tpCdClockIcon();title.append(document.createTextNode('旅行倒數'));const date=document.createElement('small');date.textContent=target.date;head.append(title,date);card.append(head);root.append(card);
  {
   const digits=document.createElement('div');digits.className='tp-home-cd-digits';
   for(const unit of ['天','小時','分鐘','秒']){const tile=document.createElement('div'),b=document.createElement('b'),label=document.createElement('small');label.textContent=unit;tile.append(b,label);digits.append(tile);}card.append(digits);if(mode==='celebrate')digits.querySelectorAll('b').forEach(b=>b.textContent='00');
  }
  if(mode==='celebrate'){
   const layer=document.createElement('div');layer.className='tp-home-cd-objects';root.append(layer);
   for(const o of s.objects){const el=document.createElement('div');el.className='tp-home-cd-object';el.style.left=o.x+'%';el.style.top=o.y+'%';el.style.zIndex=String(o.z+10005);el.style.transform='translate(-50%,-50%) rotate('+o.angle+'deg) scaleX('+(o.mirror?-1:1)+')';
    if(o.id==='text'){el.classList.add('tp-home-cd-text');el.textContent=s.message;el.style.color=s.color;el.style.fontSize=o.size/3.6+'cqw';}
    else{const a=s.assets.find(a=>a.id===o.id);if(!a)continue;const u=URL.createObjectURL(a.blob);tpHomeCdUrls.push(u);const img=document.createElement('img');img.src=u;img.alt=a.name;el.style.width=o.size/3.6+'%';el.style.aspectRatio='1';if(s.dance)img.className='tp-home-cd-dance';el.append(img);}layer.append(el);}
   if(s.confetti&&tpHomeCdCelebrated!==target.time&&!matchMedia('(prefers-reduced-motion: reduce)').matches){tpHomeCdCelebrated=target.time;const conf=document.createElement('div');conf.className='tp-home-cd-confetti';for(let i=0;i<96;i++){const el=document.createElement('i'),side=i%2?-1:1;el.style.left=side===1?'0':'98%';el.style.background=['#ff729b','#ffd34d','#5fcf8c','#4b9dff','#af88ff','#ff975a'][i%6];el.style.setProperty('--dx',side*(25+Math.random()*125)+'px');el.style.setProperty('--dy',-(45+Math.random()*145)+'px');el.style.setProperty('--delay',Math.random()*.45+'s');conf.append(el);}root.append(conf);}
  }
 }
 if(mode==='countdown'){const sec=Math.max(0,Math.ceil((target.time-now)/1000)),values=[Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];root.querySelectorAll('.tp-home-cd-digits b').forEach((b,i)=>{const v=String(values[i]).padStart(2,'0');if(b.textContent!==v){const animate=!!b.textContent;b.textContent=v;if(animate){if(typeof b.animate==='function'){b.getAnimations().forEach(a=>a.cancel());b.animate([{transform:'perspective(300px) rotateX(-65deg)',opacity:.55},{transform:'perspective(300px) rotateX(0deg)',opacity:1}],{duration:350,easing:'ease-out'});}}}});}
}

function tpCdClockIcon(){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>';}
function tpCountdownSettingsPanel(){
 const stage=(editing)=>'<div class="tp-cd-stage '+(editing?'tp-cd-edit':'tp-cd-preview')+'" id="'+(editing?'tpCdStage':'tpCdPreview')+'"><div class="tp-cd-brand">Cheap.com ✈</div><div class="tp-cd-card"><div class="tp-cd-cardhead"><span class="heading">'+tpCdClockIcon()+'<b class="tp-cd-title">旅行開始</b></span><span class="tp-cd-carddate"></span></div></div><div class="tp-cd-weather">'+icon('cloud-sun')+'<b style="font-size:7cqw">--°</b> 附近天氣</div><div class="tp-cd-objects"></div>'+(editing?'':'<div class="tp-cd-digits" hidden></div><div class="tp-cd-confetti" aria-hidden="true"></div>')+'</div>';
 const cdIcons={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',type:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 8h10M7 12h10M7 16h6"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',sliders:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6M15 9v6M9 15v6"/>',size:'<path d="M14 3h7v7M21 3l-7 7M10 21H3v-7M3 21l7-7"/>',rotate:'<path d="M3 11a9 9 0 1 1 4 8M3 4v7h7"/>',front:'<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M9 15v6h12V9h-6"/>',back:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M9 15H3V3h12v6"/>',mirror:'<path d="M12 2v20M3 5v14l6-7zM21 5v14l-6-7z"/>',undo:'<path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 0 12"/>',reset:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',sparkles:'<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3zM5 2v4M3 4h4"/>',plus:'<path d="M12 4v16M4 12h16"/>',chevron:'<path d="m6 9 6 6 6-6"/>'};
 const ci=n=>'<svg class="tp-cd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+cdIcons[n]+'</svg>';
 const tool=(id,n,label,full)=>'<button type="button" class="btn" id="'+id+'" aria-label="'+full+'" title="'+full+'">'+ci(n)+'<span>'+label+'</span></button>';
 const sw=(id,label)=>'<button class="tp-cd-switch" type="button" id="'+id+'" role="switch" aria-label="'+label+'" aria-checked="false"></button>';
 const btn=(id,label,primary=false)=>'<button type="button" id="'+id+'" class="btn'+(primary?' primary':'')+'">'+label+'</button>';
 return '<div id="tpCountdownEditor"><p class="tp-cd-note" id="tpCdStatus" role="status" aria-live="polite">展開後讀取本機設定。</p><fieldset id="tpCdFields" disabled>'+
 '<section class="tp-cd-section"><div class="tp-cd-line"><div><b class="tp-cd-heading">'+ci('clock')+'倒數時間</b><div class="tp-cd-note">開啟後於首頁顯示，倒數完成 10 秒後隱藏</div></div>'+sw('tpCdEnabled','日後首頁旅行倒數')+'</div>'+
 '<div class="tp-cd-field"><label for="tpCdSource">倒數時間來源</label><div class="tp-cd-source-wrap"><select id="tpCdSource"><option value="flight">跟隨去程航班出發時間</option><option value="custom">自訂倒數時間</option></select>'+ci('chevron')+'</div></div>'+
 '<div id="tpCdDateWrap" class="tp-cd-field" hidden><div class="tp-cd-dategrid"><div><label for="tpCdDate">出發日期</label><div class="tp-cd-picker"><span id="tpCdDateLabel"></span><input type="date" id="tpCdDate" aria-label="出發日期"></div></div><div><label for="tpCdTime">出發時間</label><div class="tp-cd-picker"><span id="tpCdTimeLabel"></span><input type="time" id="tpCdTime" step="1" aria-label="出發時間"></div></div></div><small>香港時間（UTC+8）</small><button type="button" class="btn full" id="tpCdLastTen" style="margin-top:8px">'+ci('clock')+'最後 10 秒</button></div><p id="tpCdFlight" class="tp-cd-note"></p>'+
 '</section><section class="tp-cd-section"><div class="tp-cd-line"><label class="tp-cd-heading" for="tpCdMessage">'+ci('type')+'顯示文字</label><div class="tp-cd-color"><span id="tpCdSwatch"></span><input id="tpCdColor" type="color" value="#173e62" aria-label="顯示文字顏色"></div></div><div class="tp-cd-field"><input type="text" id="tpCdMessage" maxlength="100" value="去旅行啦😭😭🎉🎉"></div></section>'+
 '<section class="tp-cd-section"><div class="tp-cd-line"><b class="tp-cd-heading">'+ci('image')+'慶祝圖片與 GIF</b><span id="tpCdCount" class="tp-cd-note">0 / 12</span></div><input type="file" id="tpCdFile" accept="image/gif,image/png,image/jpeg,image/webp" multiple hidden><div class="tp-cd-library"><button type="button" id="tpCdUpload" class="tp-cd-upload" aria-label="新增照片或 GIF">'+ci('plus')+'<b>新增</b></button><div id="tpCdLibrary"></div></div><p class="tp-cd-note">上傳後自動加入排版。每張最多 10 MB，合計最多 50 MB，保留原始 GIF。</p></section>'+
 '<section class="tp-cd-section"><div class="tp-cd-line"><b class="tp-cd-heading">'+ci('eye')+'效果預覽</b>'+btn('tpCdEdit','編輯')+'</div>'+stage(false)+'<p class="tp-cd-note" id="tpCdHint">點擊編輯調整圖片及文字。</p><div id="tpCdFineWrap" hidden><details id="tpCdFine"><summary>'+ci('sliders')+'微調設定'+ci('chevron')+'</summary><div class="tp-cd-fine"><p class="tp-cd-note">目前選取：<span id="tpCdSelected">慶祝文字</span></p>'+
 '<div class="tp-cd-slider"><label for="tpCdSize">'+ci('size')+'大小</label><input type="range" id="tpCdSize" min="12" max="48" step="1"><span id="tpCdSizeV"></span></div>'+
 '<div class="tp-cd-slider"><label for="tpCdAngle">'+ci('rotate')+'旋轉</label><input type="range" id="tpCdAngle" min="-180" max="180" step="1"><span id="tpCdAngleV"></span></div>'+
 '<div class="tp-cd-tools tp-cd-five">'+tool('tpCdFront','front','置前','移到最前')+tool('tpCdBack','back','置後','移到最後')+tool('tpCdMirror','mirror','翻轉','左右翻轉')+tool('tpCdUndo','undo','復原','復原')+tool('tpCdReset','reset','重設','重設位置')+'</div></div></details></div><div class="tp-cd-tools two" id="tpCdPlayTools">'+btn('tpCdTest','測試倒數 3 秒',true)+btn('tpCdPlay','重播慶祝動畫')+'</div></section>'+
 '<section class="tp-cd-section"><b class="tp-cd-heading tp-cd-animation-title">'+ci('sparkles')+'動畫效果</b><div class="tp-cd-line"><b>彩炮動畫</b>'+sw('tpCdConfetti','彩炮動畫')+'</div><div class="tp-cd-line"><span>圖片額外跳動效果</span>'+sw('tpCdDance','圖片額外跳動效果')+'</div></section>'+
 '<section class="tp-cd-footer"> <p class="tp-cd-note" id="tpCdSaveStatus" role="status" aria-live="polite">變更會自動儲存在此裝置，暫不包含於 JSON 備份。</p></section></fieldset></div>';
}
function tpCdUnmount(){if(tpCdDispose){tpCdDispose();tpCdDispose=null;}}
var tpCdWriteQueue;
function tpCdMount(){
 const root=$('tpCountdownEditor');if(!root)return;
 const q=id=>root.querySelector('#'+id),accordion=root.closest('details')||root,stage=q('tpCdPreview'),preview=stage,fields=q('tpCdFields');
 let state=tpCdDefault(),selected='text',loaded=false,loading=false,disposed=false,busy=false,dirty=false,history=[],drag=null,timer=0,fireTimer=0,testing=false,editing=false;
 const urls=new Map(),nodes=new Map(),previewNodes=new Map();
 const selectedObject=()=>state.objects.find(o=>o.id===selected)||state.objects[0];
 const status=text=>{q('tpCdSaveStatus').textContent=text;};
 const alive=()=>!disposed&&root.isConnected;
 const copy=()=>({...state,assets:state.assets.slice(),objects:state.objects.map(o=>({...o}))});
 function remember(){history.push({state:copy(),selected});if(history.length>20)history.shift();}
 let saveTimer=0,saveVersion=0;
 function changed(){dirty=true;saveVersion++;clearTimeout(saveTimer);status('正在自動儲存…');saveTimer=setTimeout(flushSave,350);}
 function flushSave(){
  clearTimeout(saveTimer);saveTimer=0;if(!loaded||!dirty)return;
  if(state.source==='custom'&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(state.date)||!Number.isFinite(tpCdTarget(state).time))){if(alive())status('請輸入有效的自訂倒數時間。');return;}
  const snapshot=tpCdNormalize(state),version=saveVersion;dirty=false;
  const job=(tpCdWriteQueue||Promise.resolve()).catch(()=>{}).then(async()=>{await tpCdStore(true,snapshot);const saved=await tpCdStore(false);if(!saved||saved.assets.length!==snapshot.assets.length)throw Error('圖片儲存驗證失敗');for(const a of saved.assets){const original=snapshot.assets.find(v=>v.id===a.id);if(!original||a.blob.size!==original.blob.size)throw Error('圖片資料不完整');if(a.blob.size){await a.blob.slice(0,1).arrayBuffer();}}}).then(()=>{tpHomeCdSet(snapshot);if(alive()&&version===saveVersion){status('已自動儲存到此裝置');q('tpCdStatus').textContent='設定已自動儲存。';}}).catch(e=>{if(version===saveVersion){dirty=true;if(alive())status('自動儲存失敗，請再修改或重新開啟設定重試：'+(e.message||'儲存空間不足'));else toast('倒數設定自動儲存失敗');}});
  tpCdWriteQueue=job;
 }
 const flushOnHide=()=>{if(document.hidden)flushSave();};
 document.addEventListener('visibilitychange',flushOnHide);
 window.addEventListener('pagehide',flushSave);
 function url(a){if(!urls.has(a.id))urls.set(a.id,URL.createObjectURL(a.blob));return urls.get(a.id);}
 function cleanUrls(){
  const keep=new Set([...state.assets,...history.flatMap(h=>h.state.assets)].map(a=>a.id));
  for(const [id,u] of urls)if(!keep.has(id)){URL.revokeObjectURL(u);urls.delete(id);}
 }
 function switchVal(id,value){q(id).setAttribute('aria-checked',String(value));}
 function dateView(){const target=tpCdTarget(state);q('tpCdDateWrap').hidden=state.source!=='custom';q('tpCdFlight').textContent=target.label;q('tpCdFlight').hidden=state.source==='custom';q('tpCdDateLabel').textContent=q('tpCdDate').value.replace(/-/g,'/')||'選擇日期';q('tpCdTimeLabel').textContent=q('tpCdTime').value||'選擇時間';root.querySelectorAll('.tp-cd-carddate').forEach(el=>el.textContent=target.date);}
 function fieldsView(){q('tpCdSource').value=state.source;q('tpCdDate').value=state.date.slice(0,10);q('tpCdTime').value=state.date.slice(11);q('tpCdMessage').value=state.message;q('tpCdColor').value=state.color;switchVal('tpCdEnabled',state.enabled);switchVal('tpCdConfetti',state.confetti);switchVal('tpCdDance',state.dance);dateView();}
 function img(a){const el=document.createElement('img');el.src=url(a);el.alt=a.name;el.draggable=false;return el;}
 function library(){
  const list=q('tpCdLibrary');list.replaceChildren();q('tpCdCount').textContent=state.assets.length+' / '+TP_CD_LIMIT;
  for(const a of state.assets){
   const box=document.createElement('div');box.className='tp-cd-asset';
   const pick=document.createElement('button');pick.type='button';pick.className='tp-cd-asset-pick';pick.dataset.cdPick=a.id;pick.setAttribute('aria-pressed',String(selected===a.id));pick.setAttribute('aria-label','選取 '+a.name);pick.append(img(a));
   const label=document.createElement('small');label.textContent=a.name;pick.append(label);pick.onclick=()=>select(a.id);
   const remove=document.createElement('button');remove.type='button';remove.className='tp-cd-remove';remove.setAttribute('aria-label','移除 '+a.name);remove.innerHTML=icon('trash');remove.onclick=()=>{if(busy)return;remember();state.assets=state.assets.filter(v=>v.id!==a.id);state.objects=state.objects.filter(v=>v.id!==a.id);if(selected===a.id)selected='text';changed();draw();};
   box.append(pick,remove);list.append(box);
  }
 }
 function place(el,o,editing){
  el.style.left=o.x+'%';el.style.top=o.y+'%';el.style.zIndex=String(o.z+10005);
  el.style.transform='translate(-50%,-50%) rotate('+o.angle+'deg) ';el.querySelector('.tp-cd-content').style.transform='scaleX('+(o.mirror?-1:1)+')';
  if(o.id==='text'){el.querySelector('.tp-cd-content').textContent=state.message;el.style.color=state.color;el.style.fontSize=(o.size/3.6)+'cqw';}
  else{el.style.width=(o.size/3.6)+'%';el.style.aspectRatio='1';}
  el.classList.toggle('tp-cd-selected',editing&&selected===o.id);
  el.classList.toggle('tp-cd-dance',!editing&&o.id!=='text'&&state.dance);
 }
 function drawLayer(surface,map,editing){
  const layer=surface.querySelector('.tp-cd-objects');
  for(const [id,node] of map)if(!state.objects.some(o=>o.id===id)){node.remove();map.delete(id);}
  for(const o of state.objects){
   let el=map.get(o.id);
   if(!el){el=document.createElement('div');el.className='tp-cd-object'+(o.id==='text'?' tp-cd-text':'');el.dataset.cdId=o.id;
    const content=document.createElement('div');content.className='tp-cd-content';if(o.id!=='text'){const a=state.assets.find(a=>a.id===o.id);if(!a)continue;content.append(img(a));}el.append(content);for(const mode of ['tl','tr','bl','br','rotate']){const h=document.createElement('span');h.className='tp-cd-handle '+mode;h.dataset.cdHandle=mode;h.setAttribute('aria-hidden','true');if(mode==='rotate')h.textContent='↻';el.append(h);}
    {el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',o.id==='text'?'拖動慶祝文字':'拖動 '+state.assets.find(a=>a.id===o.id)?.name);}
    layer.append(el);map.set(o.id,el);
   }
   el.tabIndex=editing?0:-1;place(el,o,editing);
  }
 }
 function sync(){
  const o=selectedObject();q('tpCdSelected').textContent=o.id==='text'?'慶祝文字':state.assets.find(a=>a.id===o.id)?.name||'圖片';
  q('tpCdSize').min=o.id==='text'?12:20;q('tpCdSize').max=o.id==='text'?48:180;q('tpCdSize').value=o.size;q('tpCdSizeV').textContent=Math.round(o.size)+' px';
  q('tpCdAngle').value=o.angle;q('tpCdAngleV').textContent=Math.round(o.angle)+'°';
  q('tpCdMirror').setAttribute('aria-pressed',String(o.mirror));q('tpCdUndo').disabled=!history.length;
  root.querySelectorAll('[data-cd-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.cdPick===selected)));
 }
 function refresh(){q('tpCdSwatch').style.background=state.color;drawLayer(stage,nodes,editing);sync();}
 function edit(on){stopPreview();editing=on;stage.classList.toggle('tp-cd-edit',on);stage.classList.toggle('tp-cd-preview',!on);q('tpCdEdit').textContent=on?'完成':'編輯';q('tpCdFineWrap').hidden=!on;q('tpCdPlayTools').hidden=on;q('tpCdHint').textContent=on?'拖動移位 · 四角縮放 · 上方圓點旋轉':'點擊編輯調整圖片及文字。';if(!on)q('tpCdFine').open=false;refresh();}
 q('tpCdEdit').onclick=()=>{if(!busy)edit(!editing);};
 function draw(){refresh();library();sync();cleanUrls();dateView();}
 function select(id){if(busy)return;selected=id;edit(true);}
 function adjust(fn){if(busy)return;remember();fn(selectedObject());changed();draw();}
 function stopPreview(){clearInterval(timer);clearTimeout(fireTimer);timer=fireTimer=0;testing=false;preview.querySelector('.tp-cd-confetti').replaceChildren();preview.querySelector('.tp-cd-digits').hidden=true;preview.querySelector('.tp-cd-objects').hidden=false;preview.querySelector('.tp-cd-title').textContent='旅行開始';}
 function play(){
  stopPreview();refresh();if(!state.confetti||matchMedia('(prefers-reduced-motion: reduce)').matches||(accordion!==root&&!accordion.open))return;
  const layer=preview.querySelector('.tp-cd-confetti'),colors=['#ff729b','#ffd34d','#5fcf8c','#4b9dff','#af88ff','#ff975a'];
  for(let i=0;i<96;i++){const el=document.createElement('i'),side=i%2?-1:1;el.style.left=side===1?'0':'98%';el.style.background=colors[i%colors.length];el.style.setProperty('--dx',side*(25+Math.random()*125)+'px');el.style.setProperty('--dy',-(45+Math.random()*145)+'px');el.style.setProperty('--delay',Math.random()*.45+'s');layer.append(el);}
  fireTimer=setTimeout(()=>layer.replaceChildren(),5000);
 }
 function test(){
  stopPreview();testing=true;const digits=preview.querySelector('.tp-cd-digits');digits.hidden=false;preview.querySelector('.tp-cd-objects').hidden=true;preview.querySelector('.tp-cd-title').textContent='旅行倒數';
  digits.innerHTML=['天','小時','分鐘','秒'].map((v,i)=>'<div><b class="tp-cd-digit" data-cd-unit="'+['days','hours','minutes','seconds'][i]+'">'+(i===3?'03':'00')+'</b><small>'+v+'</small></div>').join('');
  const end=Date.now()+3000;timer=setInterval(()=>{if(!alive()||(accordion!==root&&!accordion.open)){stopPreview();return;}const sec=Math.ceil((end-Date.now())/1000);if(sec<=0){play();return;}const b=digits.querySelector('[data-cd-unit="seconds"]'),v=String(sec).padStart(2,'0');if(b.textContent!==v){b.textContent=v;b.classList.remove('tp-cd-flip');void b.offsetWidth;b.classList.add('tp-cd-flip');}},100);
 }
 stage.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-cd-id]');if(!editing||!el||busy||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
  e.preventDefault();selected=el.dataset.cdId;const o=selectedObject();remember();const r=stage.getBoundingClientRect(),cx=r.left+o.x*r.width/100,cy=r.top+o.y*r.height/100;drag={pointer:e.pointerId,id:o.id,x:o.x,y:o.y,px:e.clientX,py:e.clientY,mode:e.target.dataset.cdHandle||'move',cx,cy,size:o.size,angle:o.angle,d:Math.max(5,Math.hypot(e.clientX-cx,e.clientY-cy)),a:Math.atan2(e.clientY-cy,e.clientX-cx)};stage.setPointerCapture(e.pointerId);refresh();
 });
 stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const o=state.objects.find(v=>v.id===drag.id),r=stage.getBoundingClientRect();if(!o||!r.width||!r.height)return;if(drag.mode==='move'){o.x=tpCdClamp(drag.x+(e.clientX-drag.px)*100/r.width,0,100,50);o.y=tpCdClamp(drag.y+(e.clientY-drag.py)*100/r.height,0,100,47);}else if(drag.mode==='rotate'){const a=drag.angle+(Math.atan2(e.clientY-drag.cy,e.clientX-drag.cx)-drag.a)*180/Math.PI;o.angle=((a+180)%360+360)%360-180;}else{o.size=tpCdClamp(drag.size*Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)/drag.d,o.id==='text'?12:20,o.id==='text'?48:180,drag.size);}changed();refresh();});
 const endDrag=e=>{if(drag&&drag.pointer===e.pointerId){drag=null;flushSave();}};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,endDrag);
 stage.addEventListener('keydown',e=>{const el=e.target.closest('[data-cd-id]');if(!el||busy)return;const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(e.key==='Enter'||e.key===' '){e.preventDefault();select(el.dataset.cdId);return;}const d=deltas[e.key];if(!d)return;e.preventDefault();selected=el.dataset.cdId;adjust(o=>{o.x=tpCdClamp(o.x+d[0],0,100,50);o.y=tpCdClamp(o.y+d[1],0,100,47);});});
 q('tpCdLastTen').onclick=()=>{if(busy||!loaded)return;const target=new Date(Math.ceil((Date.now()+10000)/1000)*1000+8*3600000);state.source='custom';state.date=target.toISOString().slice(0,19);state.enabled=true;fieldsView();changed();flushSave();};
 for(const id of ['tpCdDate','tpCdTime'])q(id).oninput=()=>{if(busy)return;state.date=q('tpCdDate').value+'T'+q('tpCdTime').value;changed();dateView();};
 for(const [id,key] of [['tpCdSize','size'],['tpCdAngle','angle']]){const input=q(id);input.addEventListener('pointerdown',()=>{if(!busy)remember();});input.addEventListener('keydown',e=>{if(!busy&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))remember();});input.oninput=()=>{if(busy)return;selectedObject()[key]=Number(input.value);changed();refresh();};}
 function reorderLayer(o,front){const ordered=state.objects.filter(v=>v!==o).sort((a,b)=>a.z-b.z);if(front)ordered.push(o);else ordered.unshift(o);ordered.forEach((v,i)=>v.z=i);}
 q('tpCdFront').onclick=()=>adjust(o=>reorderLayer(o,true));
 q('tpCdBack').onclick=()=>adjust(o=>reorderLayer(o,false));
 q('tpCdMirror').onclick=()=>adjust(o=>{o.mirror=!o.mirror;});
 q('tpCdUndo').onclick=()=>{if(busy||!history.length)return;const h=history.pop();state=h.state;selected=h.selected;fieldsView();changed();draw();};
 q('tpCdReset').onclick=()=>{if(busy)return;remember();state.objects=tpCdNormalize({...state,objects:[]}).objects;changed();draw();};
 for(const [id,key] of [['tpCdEnabled','enabled'],['tpCdConfetti','confetti'],['tpCdDance','dance']])q(id).onclick=()=>{if(busy)return;remember();state[key]=!state[key];switchVal(id,state[key]);changed();refresh();};
 for(const [id,key] of [['tpCdSource','source'],['tpCdMessage','message'],['tpCdColor','color']])q(id).oninput=()=>{if(busy)return;state[key]=q(id).value;changed();refresh();dateView();};
 q('tpCdUpload').onclick=()=>q('tpCdFile').click();
 q('tpCdFile').onchange=async e=>{
  const files=Array.from(e.target.files||[]);e.target.value='';if(busy||!files.length)return;
  busy=true;status('正在讀取圖片原始資料…');let bytes=state.assets.reduce((n,a)=>n+a.blob.size,0),added=0,skipped=0;remember();
  for(const file of files){
   if(!TP_CD_TYPES.includes(file.type)||file.size<=0||file.size>TP_CD_FILE_MAX||state.assets.length>=TP_CD_LIMIT||bytes+file.size>TP_CD_TOTAL_MAX){skipped++;continue;}
   let blob;try{blob=new Blob([await file.arrayBuffer()],{type:file.type});}catch{skipped++;continue;}if(!alive())return;
   const id=crypto.randomUUID(),i=state.assets.length;
   state.assets.push({id,name:file.name.slice(0,180),blob});state.objects.push({id,x:20+(i%3)*30,y:i%2?74:23,size:76,angle:0,z:Math.max(0,...state.objects.filter(o=>o.id!=='text').map(o=>o.z))+1,mirror:false});bytes+=file.size;added++;selected=id;
  }
  busy=false;if(!added)history.pop();else{changed();draw();edit(true);flushSave();}
  status((added?'已加入 '+added+' 張圖片，可拖動排版。正在自動儲存。':'未加入圖片。')+(skipped?' '+skipped+' 張不符格式或容量限制。':''));
 };
 q('tpCdTest').onclick=test;q('tpCdPlay').onclick=play;
 async function load(){
  if(loaded||loading||disposed)return;loading=true;q('tpCdStatus').textContent='正在讀取本機倒數設定…';
  try{await (tpCdWriteQueue||Promise.resolve());const raw=await tpCdStore(false);if(!alive())return;state=tpCdNormalize(raw);loaded=true;fields.disabled=false;fieldsView();draw();q('tpCdStatus').textContent=raw?'已載入儲存的倒數設定。':'尚未設定，變更後會自動儲存。';}
  catch(e){if(alive())q('tpCdStatus').textContent='無法讀取本機設定，請關閉設定再試：'+(e.message||'儲存空間不可用');}
  finally{loading=false;}
 }
 const onToggle=()=>{if(accordion===root||accordion.open){void load();if(loaded)dateView();}else{stopPreview();drag=null;}};
 accordion.addEventListener('toggle',onToggle);
 if(accordion===root||accordion.open)void load();
 tpCdDispose=()=>{flushSave();document.removeEventListener('visibilitychange',flushOnHide);window.removeEventListener('pagehide',flushSave);disposed=true;stopPreview();accordion.removeEventListener('toggle',onToggle);for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();history=[];};
}

function countdownSettingsModal(){return `<h2>旅行倒數設定</h2><div class="tp-settings-ios tp-cd-standalone">${tpCountdownSettingsPanel()}</div>`;}
function settingsPanel(){
 const prefs=navPrefs(),h=hotelInfo();
 return `<h2>設定與備份</h2><div class="tp-settings-ios">
 <div class="tp-settings-group">
 <details class="tp-settings-accordion"><summary><span class="tp-settings-ico"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22h20"/><path d="M2 16l7.5 2 9.8-6.2a2.3 2.3 0 0 0-2.5-3.9l-4.5 2.8-5.6-4.4-2.5 1.5 4 5.1-3.5 2.2-2.7-1.3L1 15z"/></svg></span><span class="tp-settings-copy"><b>航班動態設定</b><small>RapidAPI · 去程及回程</small></span><span class="tp-settings-arrow" aria-hidden="true">${icon('chevron')}</span></summary><div class="tp-settings-body">${tpFlightSettingsPanel()}</div></details>
 <details class="tp-settings-accordion"><summary><span class="tp-settings-ico">${icon('hotel')}</span><span class="tp-settings-copy"><b>酒店設定</b><small>酒店資料及 Google Maps</small></span><span class="tp-settings-arrow" aria-hidden="true">${icon('chevron')}</span></summary><div class="tp-settings-body"><form id="hotelForm" class="tp-settings-hotel-form">
 <div class="tp-settings-field"><label for="tpHotelName">酒店名稱</label><input id="tpHotelName" name="name" maxlength="100" value="${escapeHtml(h.name||'')}" placeholder="輸入酒店名稱"></div>
 <div class="tp-settings-field"><label for="tpHotelAddress">酒店地址</label><textarea id="tpHotelAddress" name="address" maxlength="350" placeholder="輸入酒店地址">${escapeHtml(h.address||'')}</textarea></div>
 <div class="tp-settings-field"><label for="tpHotelMap">Google Maps 連結（選填）</label><input id="tpHotelMap" name="url" type="url" maxlength="2048" placeholder="https://maps.app.goo.gl/..." value="${escapeHtml(h.url||'')}"></div>
 <button type="submit" class="btn primary">儲存酒店設定</button></form></div></details>
 <details class="tp-settings-accordion"><summary><span class="tp-settings-ico">${icon('pin')}</span><span class="tp-settings-copy"><b>類型及預設開啟方式</b><small>地圖服務及定位權限</small></span><span class="tp-settings-arrow" aria-hidden="true">${icon('chevron')}</span></summary><div class="tp-settings-body"><p class="muted">行程項目的專屬網址優先；未填網址才使用下列預設服務。</p>
 <form id="navPrefsForm" class="tp-settings-form">
 <label for="navStation">車站</label><select id="navStation" name="station"><option value="google" ${prefs.station==='google'?'selected':''}>Google Maps 搜尋地點</option><option value="walk" ${prefs.station==='walk'?'selected':''}>Google Maps 步行導航</option></select>
 <label for="navFood">美食</label><select id="navFood" name="food"><option value="google" ${prefs.food==='google'?'selected':''}>Google Maps 搜尋餐廳</option><option value="tabelog" ${prefs.food==='tabelog'?'selected':''}>Tabelog 搜尋餐廳</option></select>
 <label for="navSpot">景點</label><select id="navSpot" name="spot"><option value="google" ${prefs.spot==='google'?'selected':''}>Google Maps 搜尋景點</option><option value="walk" ${prefs.spot==='walk'?'selected':''}>Google Maps 步行導航</option></select>
 <div class="tp-settings-nav-actions">${button(icon('pin')+' 定位權限','askLocationPermission')}<button type="submit" class="btn primary">${icon('check')} 儲存偏好</button></div></form>
 <p id="tpLocationPermissionStatus" class="muted" role="status" aria-live="polite" hidden></p></div></details>
 </div>
 <section class="tp-settings-group tp-settings-backup"><div class="tp-settings-backup-head"><span class="tp-settings-ico">${icon('settings')}</span><span class="tp-settings-copy"><b>資料備份與還原</b><small>備份行程、清單、票券及設定</small></span></div><div class="actions">${button('匯出 JSON','export','primary')}${button('匯入 JSON','import')}</div></section>
 ${tpThemePanel()}</div>`;
}
/* Default 12H on first use; remember the selected format on this device. */
let tpManageHourFormat=(()=>{try{return localStorage.getItem('tp-hour-format')==='24'?24:12;}catch{return 12;}})();
function tpSetHourFormat(next){
 tpManageHourFormat=next===24?24:12;
 try{localStorage.setItem('tp-hour-format',String(tpManageHourFormat));}
 catch{toast('無法儲存時間格式，重新開啟網站後會使用 12H');}
}
function tpSyncVisibleHourFormat(){
 const stops=data.days[day]?.stops||[];
 if(page==='home'){
  const timeline=document.querySelector('.home-trip-section .trip-timeline');
  if(timeline)timeline.outerHTML=itineraryTimeline(stops.slice(0,3),'today-stop',true);
 }else if(page==='trip'){
  const timeline=document.querySelector('.tp-trip-day-glass .trip-timeline');
  if(timeline)timeline.outerHTML=itineraryTimeline(stops,'trip-stop',true);
  const hourToggle=$('tripHourToggle');
  if(hourToggle)hourToggle.innerHTML=tpTripClockSvg();
 }
}
function tpManageDisplayTime(time){
 const v=String(time||'--:--');if(tpManageHourFormat===24)return v;
 const m=/^(\d{1,2}):(\d\d)$/.exec(v);if(!m)return v;
 const hour=Number(m[1]);return (hour%12||12)+':'+m[2]+' '+(hour>=12?'PM':'AM');
}
function tpManageWeek(date){
 const v=new Date(String(date)+'T12:00:00Z');
 if(!Number.isFinite(v.getTime()))return {weekday:'DAY',num:'--',weekend:false};
 const w=v.getUTCDay();return {weekday:['SUN','MON','TUE','WED','THU','FRI','SAT'][w],num:String(v.getUTCDate()).padStart(2,'0'),weekend:w===0||w===6};
}
function manageTripPanel(){
 const d=data.days[day]||data.days[0]||{date:'',stops:[]};
 const calendarSvg=tpTripClockSvg();
 const trash='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 3h4l1 4H9l1-4ZM6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
 const timeline=tpGroupStopsByTime(d.stops||[]).map(group=>{
  const time=tpManageDisplayTime(group.time).split(' ');
  const entryHtml=({stop:s,index:i})=>
   '<div class="tp26m-group-entry tp26m-entry-inline"><span class="tp26m-place-icon">'+icon(stopInfo(s)[1])+'</span><span class="tp26m-place-name">'+escapeHtml(s.name||'未命名地點')+'</span>'+
   '<span class="tp26m-action-note" title="'+escapeHtml(s.note||'')+'">'+escapeHtml(s.note||'')+'</span>'+
   '<div class="tp26m-stop-actions"><button type="button" class="tp26m-button tp26m-edit-icon" data-action="editStop:'+i+'" aria-label="編輯地點" title="編輯地點"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4L16.5 3.5Z"/></svg></button>'+
   '<button type="button" class="tp26m-button tp26m-trash" data-action="delStop:'+i+'" aria-label="刪除地點">'+trash+'</button></div></div>';
  const visible=group.entries.slice(0,2).map(entryHtml).join('');
  const hiddenCount=group.entries.length-2;
  const extra=hiddenCount>0
   ?'<div class="tp26m-group-extra" hidden>'+group.entries.slice(2).map(entryHtml).join('')+'</div>'+tpExpandArrow(hiddenCount)
   :'';
  return '<div class="tp26m-stop tp26m-time-group"><div class="tp26m-time-slot"><div class="tp26m-time">'+escapeHtml(time[0])+(time[1]?'<small>'+escapeHtml(time[1])+'</small>':'')+'</div></div>'+
   '<div class="tp26m-rail"><span class="tp26m-dot"><svg class="tp26m-dot-svg" viewBox="0 0 13 13" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5.75" fill="white" stroke="black" stroke-width="1"/><circle class="tp-outline-node-center" cx="6.5" cy="6.5" r="2.5"/></svg></span></div><div class="tp26m-place tp26m-group-place">'+visible+extra+'</div></div>';
 }).join('');
 return '<div class="tp26m-root"><h2>行程管理</h2><p class="tp26m-description">地點按時間自動排列，編輯時間即可調整先後。</p>'+
 '<div class="tp26m-heading"><h3>日期管理</h3><button type="button" class="tp26m-plus" data-action="addDay" aria-label="新增一天">+</button></div>'+
 '<div class="tp26m-picker"><button type="button" class="tp26m-clock" data-action="manageHours" aria-label="切換12／24小時制">'+calendarSvg+'</button>'+
 '<div class="tp26m-days">'+data.days.map((item,i)=>{const w=tpManageWeek(item.date);return '<button type="button" class="tp26m-day '+(i===day?'active':'')+'" data-action="manageDay:'+i+'" aria-label="'+escapeHtml(item.date||'未設定日期')+'" aria-pressed="'+(i===day)+'"><small class="'+(w.weekend?'weekend':'')+'">'+w.weekday+'</small><b>'+w.num+'</b></button>';}).join('')+'</div></div>'+
 '<div class="tp26m-date-row"><strong>'+escapeHtml(d.date||'未設定日期')+'</strong><div class="tp26m-date-actions"><button type="button" class="tp26m-button tp26m-delete-date" data-action="deleteDay" '+(data.days.length<=1?'disabled title="至少保留一天行程"':'')+'>刪除日期</button><button type="button" class="tp26m-button" data-action="editDay">編輯日期</button></div></div>'+
 '<div class="tp26m-places-section"><div class="tp26m-heading"><h3>地點 · 時間排序</h3><button type="button" class="tp26m-plus" data-action="addStop" aria-label="新增地點">+</button></div>'+
 '<div class="tp26m-timeline">'+(timeline||'<div class="tp26m-empty">這一天尚未新增地點，請按右上角「＋」。</div>')+
 '</div></div></div>';
}


/* B5 date-only drag: tap selects, short swipe scrolls; 250 ms hold reorders whole days. */
// Six visible dates; snap to a whole-date boundary without changing selection.
function tpManageDateSnapTarget(left,unit,count,active=-1){
 if(!(unit>0)||count<=6)return 0;
 let start=Math.round(left/unit);
 if(active>=0)start=Math.max(active-5,Math.min(active,start));
 return Math.max(0,Math.min(count-6,start))*unit;
}
function setupManageDayDrag(strip){
 if(!strip)return;
 const layer=strip.closest('.modal-back');
 if(!layer)return;
 const ghost=document.createElement('div');
 ghost.className='tp26m-day-ghost';
 ghost.hidden=true;
 ghost.setAttribute('aria-hidden','true');
 ghost.innerHTML='<small></small><b></b>';
 layer.appendChild(ghost);
 let gesture=null,holdTimer=null,snapTimer=null,snapEndTimer=null,aligning=false;
 function cancelSnap(){
   clearTimeout(snapTimer);clearTimeout(snapEndTimer);aligning=false;
 }
 function scheduleSnap(keepSelected=false){
   clearTimeout(snapTimer);
   snapTimer=setTimeout(()=>{
     if(!strip.isConnected||gesture||aligning)return;
     const chips=[...strip.querySelectorAll('.tp26m-day')];
     const unit=chips[0]?.getBoundingClientRect().width||0;
     const active=keepSelected?chips.findIndex(el=>el.classList.contains('active')):-1;
     const target=tpManageDateSnapTarget(strip.scrollLeft,unit,chips.length,active);
     if(Math.abs(target-strip.scrollLeft)<.5)return;
     aligning=true;
     strip.scrollTo({left:target,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
     snapEndTimer=setTimeout(()=>{aligning=false;},450);
   },180);
 }
 // Opening/selecting a date reveals it, then gently settles onto six complete slots.
 const chips=[...strip.querySelectorAll('.tp26m-day')];
 const active=chips.findIndex(el=>el.classList.contains('active'));
 const unit=chips[0]?.getBoundingClientRect().width||0;
 strip.scrollLeft=Math.max(0,(active-2.5)*unit);
 scheduleSnap(true);
 function clearHold(){if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null;}}
 function clean(){
   clearHold();gesture=null;ghost.hidden=true;strip.classList.remove('tp26m-dragging');
   strip.querySelectorAll('.tp26m-day').forEach(el=>el.classList.remove('tp26m-source','tp26m-target'));
 }
 function nearest(x){
   const rect=strip.getBoundingClientRect(),cx=Math.max(rect.left+3,Math.min(rect.right-3,x));
   let target=-1,distance=Infinity;
   strip.querySelectorAll('.tp26m-day').forEach((el,i)=>{
     const r=el.getBoundingClientRect();
     if(r.right<=rect.left||r.left>=rect.right)return;
     const mid=(Math.max(r.left,rect.left)+Math.min(r.right,rect.right))/2;
     const d=Math.abs(mid-cx);
     if(d<distance){distance=d;target=i;}
   });
   return target;
 }
 function moveGhost(x){
   const g=gesture;if(!g||g.mode!=='drag')return;
   if(strip.scrollLeft!==g.lockScroll)strip.scrollLeft=g.lockScroll;
   const r=strip.getBoundingClientRect();
   ghost.style.left=Math.max(r.left+26,Math.min(r.right-26,x))+'px';
   ghost.style.top=(r.top+r.height/2)+'px'; // 0 px vertical movement.
   g.to=nearest(x);
   strip.querySelectorAll('.tp26m-day').forEach((el,i)=>{
     el.classList.toggle('tp26m-source',i===g.from);
     el.classList.toggle('tp26m-target',i===g.to&&i!==g.from);
   });
 }
 function startDrag(){
   const g=gesture;
   if(!g||g.mode!=='pending'||!strip.isConnected)return;
   g.mode='drag';g.lockScroll=strip.scrollLeft;
   const w=tpManageWeek(data.days[g.from]?.date);
   ghost.querySelector('small').textContent=w.weekday;
   ghost.querySelector('b').textContent=w.num;
   strip.classList.add('tp26m-dragging');ghost.hidden=false;
   moveGhost(g.lastX);
   try{if(navigator.vibrate)navigator.vibrate(15);}catch(_){}
 }
 strip.addEventListener('pointerdown',e=>{
   if(e.button!==0||e.isPrimary===false||gesture)return;
   const chip=e.target.closest('.tp26m-day');
   if(!chip||!strip.contains(chip))return;
   e.preventDefault();
   cancelSnap();strip.scrollTo({left:strip.scrollLeft,behavior:'auto'});
   gesture={id:e.pointerId,from:Number(chip.dataset.action.split(':')[1]),startX:e.clientX,startY:e.clientY,lastX:e.clientX,startScroll:strip.scrollLeft,lockScroll:0,to:-1,mode:'pending'};
   try{strip.setPointerCapture(e.pointerId);}catch(_){}
   holdTimer=setTimeout(()=>{holdTimer=null;startDrag();},250);
 });
 strip.addEventListener('pointermove',e=>{
   const g=gesture;if(!g||g.id!==e.pointerId)return;
   e.preventDefault();g.lastX=e.clientX;
   if(g.mode==='pending'){
     const dx=e.clientX-g.startX,dy=e.clientY-g.startY;
     if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)*.7){clearHold();g.mode='scroll';}
     else if(Math.abs(dy)>17){clearHold();g.mode='cancel';}
   }
   if(g.mode==='scroll')strip.scrollLeft=g.startScroll-(e.clientX-g.startX);
   else if(g.mode==='drag')moveGhost(e.clientX);
 });
 strip.addEventListener('pointerup',e=>{
   const g=gesture;if(!g||g.id!==e.pointerId)return;
   if(g.mode==='pending'){
     const from=g.from;clean();
     if(from>=0&&from<data.days.length){day=from;render();openModal(manageTripPanel());}
   }else if(g.mode==='drag'){
     moveGhost(e.clientX);
     const from=g.from,to=g.to;
     clean();
     if(to<0||to===from||from<0||from>=data.days.length||to>=data.days.length){scheduleSnap();return;}
     const dates=data.days.map(d=>d.date);
     const moved=data.days.splice(from,1)[0];
     data.days.splice(to,0,moved);
     data.days.forEach((d,i)=>{d.date=dates[i];});
     day=to;
     persist();render();openModal(manageTripPanel());
   }else{clean();scheduleSnap();}
 });
 strip.addEventListener('pointercancel',()=>{clean();scheduleSnap();});
 strip.addEventListener('scroll',()=>{
   if(gesture?.mode==='drag'){
     if(strip.scrollLeft!==gesture.lockScroll)strip.scrollLeft=gesture.lockScroll;
     return;
   }
   if(!gesture&&!aligning)scheduleSnap();
 },{passive:true});
 for(const name of ['contextmenu','selectstart','dragstart'])strip.addEventListener(name,e=>e.preventDefault());
 // Pointer-up handles taps. Suppress the synthesized click so it cannot select an old day after reorder.
 strip.addEventListener('click',e=>{
   if(e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}
 },true);
}

function dayForm(){
 const d=data.days[day];if(!d)return;
 openModal('<div class="tp26m-form-root"><h2>編輯日期</h2><form id="dayForm" class="tp26m-form">'+
 '<div class="tp26m-field"><label for="tp26m-date">日期</label><input id="tp26m-date" name="date" type="date" required value="'+escapeHtml(d.date||'')+'"></div>'+
 '<div class="tp26m-form-actions"><button type="button" class="tp26m-button" data-action="manageTripReturn">取消</button><button type="submit" class="tp26m-button tp26m-primary">儲存</button></div></form></div>');
}

function hotelForm(){
 const h=hotelInfo();
 openModal(`<h2>酒店資料與導航</h2><form id="hotelForm" class="form">
 <label>酒店名稱</label><input name="name" maxlength="100" value="${escapeHtml(h.name||'')}" placeholder="例如：Tokyo Station Hotel">
 <label>地址（建議填寫）</label><textarea name="address" maxlength="350" placeholder="酒店地址或 Google Maps 地點名稱">${escapeHtml(h.address||'')}</textarea>
 <label>Google Maps 導航網址（選填）</label><input name="url" type="url" maxlength="2048" placeholder="https://maps.google.com/..." value="${escapeHtml(h.url||'')}">
 <p class="muted">首頁「酒店」會優先開啟此網址；否則根據地址進行 Google Maps 步行導航。</p><div class="actions"><button class="btn primary" type="submit">儲存酒店</button></div></form>`);
}
function cloudMode(){return location.protocol==='https:'&&location.pathname.startsWith('/app/')&&window.TRAVEL_POCKET_CLOUD===true;}
/* Sync native iOS status-bar colour while the management sheet is open. */
function tpPwaSyncManagementStatus(){
 const root=document.documentElement,meta=document.querySelector('meta[name="theme-color"]');
 if(!root.classList.contains('tp-home-screen')||!meta)return;
 const page=root.style.getPropertyValue('--tp-page').trim()||'#b9d5ee';
 if(!document.body.classList.contains('tp-pwa-management-open')){
   root.style.removeProperty('--tp-pwa-modal-status-color');
   meta.content=page;
   return;
 }
 const css=getComputedStyle(root);
 const rgb=(name,fallback)=>{
   const raw=css.getPropertyValue(name).trim();
   const values=raw.split(',').map(Number);
   return raw&&values.length===3&&values.every(v=>Number.isFinite(v)&&v>=0&&v<=255)?values:fallback;
 };
 const base=root.hasAttribute('data-custom-theme')?tpThemeRgb(page):rgb('--theme-tint-rgb',[185,213,238]);
 const action=rgb('--theme-action-rgb',[40,79,116]);
 const color='#'+base.map((v,i)=>Math.round(v*.22+action[i]*.78).toString(16).padStart(2,'0')).join('');
 root.style.setProperty('--tp-pwa-modal-status-color',color);
 meta.content=color;
}
function openModal(html){
 tpCdUnmount();closeSettingsDropdown();document.body.classList.add('modal-open');
 const flightSettings=html.includes('id="tpFlightSettingsForm"')||html.includes('<h2>設定與備份</h2>')||html.includes('id="tpCountdownEditor"');
 const manage=html.includes('class="tp26m-root"'),edit=html.includes('class="tp26m-form-root"');
 const linksManage=html.includes('<h2>其他 · 連結管理</h2>');
 const linkEditor=html.includes('id="linkForm"');
 const receiptDetail=html.includes('class="tp-receipt-detail"');
 const special=manage||edit;
 document.body.classList.toggle('tp-pwa-management-open',document.documentElement.classList.contains('tp-home-screen')&&(flightSettings||linksManage||(manage&&!edit)));
 const modalContent=flightSettings?'<div class="tp-settings-modal-scroll">'+html+'</div>':manage?'<div class="tp26m-modal-scroll">'+html+'</div>':linksManage?'<div class="tp-links-modal-scroll">'+html+'</div>':html;
 const closeButton='<button type="button" class="tp-close-x" data-action="'+(edit?'manageTripReturn':'close')+'" aria-label="'+(edit?'返回行程管理':'關閉視窗')+'" title="'+(edit?'返回行程管理':'關閉')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>';
 const modalHeading=(flightSettings||manage||linksManage)?'<span class="tp-settings-brand"><svg class="brand-trail-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="M10 42C17 48 26 51 35 46C40 43 40 37 35 34" stroke="#1767AC" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 6"/><path d="M11 28L51 11C53 10 55 12 54 14L37 53C36 56 33 56 32 52L28 36 12 32C8 31 8 29 11 28Z" fill="#fff" stroke="#247CB9" stroke-width="2.8" stroke-linejoin="round"/><path d="M28 36L53 12" stroke="#64B6E9" stroke-width="2.8" stroke-linecap="round"/></svg><span>Cheap.com</span></span>':'<b>Cheap.com</b>';
 $('overlay').innerHTML='<div class="modal-back"><div class="modal'+(flightSettings?' tp-settings-modal':'')+(manage?' tp26m-modal':'')+(edit?' tp26m-modal tp26m-edit-modal':'')+(linkEditor?' tp-link-edit-modal':'')+(linksManage?' tp-links-manage-modal':'')+(receiptDetail?' tp-receipt-detail-modal':'')+'">'+(receiptDetail?'<div class="rd-close">'+closeButton+'</div>':'<div class="row between'+(special?' tp26m-top':'')+'">'+modalHeading+closeButton+'</div><hr class="'+(special?'tp26m-divider':'')+'" style="border:0;border-top:1px solid var(--cheap-field-border);margin:12px 0">')+modalContent+'</div></div>';
 tpPwaSyncManagementStatus();
 if(manage)setupManageDayDrag($('overlay').querySelector('.tp26m-days'));
 if(flightSettings)tpCdMount();
}
let receiptFullObjectUrl=null;
function closeReceiptFullscreen(){
 const viewer=document.querySelector('body > .tp-receipt-fullscreen');
 if(viewer)viewer.remove();
 if(receiptFullObjectUrl){URL.revokeObjectURL(receiptFullObjectUrl);receiptFullObjectUrl=null;}
}
function openReceiptFullscreen(i){
 const r=receiptCache[i],overlay=$('overlay');
 if(!r||!overlay?.querySelector('.modal-back'))return;
 closeReceiptFullscreen();
 const isCloud=cloudMode();
 const src=isCloud?'/api/receipts/'+encodeURIComponent(r.id)+'/image':URL.createObjectURL(r.blob);
 if(!isCloud)receiptFullObjectUrl=src;
 const viewer=document.createElement('div');
 viewer.className='tp-receipt-fullscreen';
 viewer.setAttribute('role','dialog');
 viewer.setAttribute('aria-modal','true');
 viewer.setAttribute('aria-label','完整尺寸收據照片');
 viewer.innerHTML='<button type="button" class="tp-close-x" aria-label="關閉全螢幕照片" title="關閉"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button><img src="'+escapeHtml(src)+'" alt="收據完整照片">';
 viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.closest('.tp-close-x'))closeReceiptFullscreen();});
 document.body.appendChild(viewer);
 viewer.querySelector('.tp-close-x').focus({preventScroll:true});
}
function closeModal(){tpCdUnmount();closeReceiptFullscreen();$('overlay').innerHTML='';document.body.classList.remove('modal-open','tp-pwa-management-open');tpPwaSyncManagementStatus();}
function stopForm(i=null){
 const d=data.days[day];if(!d)return;
 const defaultTime=(d.stops||[]).reduce((max,s)=>String(s.time||'')>max?String(s.time):max,'09:00');
 const x=i===null?{time:defaultTime,name:'',note:'',url:'',type:'spot'}:d.stops[i];if(!x)return;
 editingStop=i;
 const t=['station','food','spot'].includes(x.type)?x.type:(stopType(x)==='unknown'?'spot':stopType(x));
 openModal('<div class="tp26m-form-root"><h2>'+(i===null?'新增地點':'編輯地點')+'</h2><form id="stopForm" class="tp26m-form">'+
 '<div class="tp26m-field"><label for="tp26m-name">地點名稱</label><input id="tp26m-name" name="name" maxlength="120" required value="'+escapeHtml(x.name||'')+'" placeholder="例如：東京鐵塔"></div>'+
 '<div class="tp26m-field-grid"><div class="tp26m-field"><label for="tp26m-time">時間</label><input id="tp26m-time" type="time" name="time" required value="'+escapeHtml(x.time||'12:00')+'"></div>'+
 '<div class="tp26m-field"><label for="tp26m-type">地點類型</label><select id="tp26m-type" name="type" required><option value="station" '+(t==='station'?'selected':'')+'>車站</option><option value="food" '+(t==='food'?'selected':'')+'>美食</option><option value="spot" '+(t==='spot'?'selected':'')+'>景點</option></select></div></div>'+
 '<div class="tp26m-field"><label for="tp26m-url">專屬連結（選填，會優先開啟）</label><input id="tp26m-url" type="url" name="url" maxlength="2048" value="'+escapeHtml(x.url||'')+'" placeholder="https://maps.google.com/..."><span class="tp26m-hint">填寫後會優先開啟此連結；留空則依現有導航偏好開啟。</span></div>'+
 '<div class="tp26m-field"><label for="tp26m-note">備註（選填）</label><textarea id="tp26m-note" name="note" maxlength="500" rows="3" placeholder="例如：從八重洲南口出站、記得購買車票……">'+escapeHtml(x.note||'')+'</textarea></div>'+
 '<div class="tp26m-form-actions"><button type="button" class="tp26m-button" data-action="manageTripReturn">取消</button><button type="submit" class="tp26m-button tp26m-primary">儲存</button></div></form></div>');
}

function tpReceiptSize(r){const n=r instanceof Blob?r.size:r?.blob instanceof Blob?r.blob.size:r?.size;return typeof n==='number'&&Number.isFinite(n)&&n>=0?(n/1000000).toFixed(2)+' MB':'';}
let tpReceiptExpanded=false,tpReceiptLoaded=false;
function tpReceiptAmount(r){return Number.isSafeInteger(r?.amount)&&r.amount>=0?r.amount:null;}
function tpReceiptParse(v){if(v===null||String(v).trim()==='')return null;const n=Number(v);if(!Number.isSafeInteger(n)||n<0||n>99999999)throw Error('請輸入有效日圓金額');return n;}
function tpReceiptYen(n){return '¥'+n.toLocaleString('en-US');}
function tpReceiptHkd(n){return tpFx.rate>0?'HK$'+tpFxMoney.format(n*tpFx.rate):'匯率暫不可用';}
const tpReceiptSelected=new Set();
let tpReceiptFitObserver=null,tpReceiptFitTarget=null;
function tpReceiptSummaryHtml(){
 tpReceiptLoaded=false;
 return '<div class="glass tp-receipt-layout-b" id="tpReceiptSummary"><div class="row rs-head"><div class="tp-receipt-info-icon"><svg class="icon" viewBox="0 0 24 24" stroke-width="1.7"><path d="M20 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5M22 11h-5a2 2 0 0 0 0 4h5"/></svg></div><div class="grow"><div class="tp-receipt-compact-title" id="tpRsTitle">收據總金額</div><div class="rs-muted" id="tpRsCount">載入中…</div></div><button type="button" class="fxv6-toggle rs-toggle" aria-expanded="false" aria-controls="tpRsDetails" aria-label="展開或收合金額細項" onclick="tpReceiptToggle()">'+icon('chevron')+'</button></div><div class="rs-amountrow"><div class="rs-stats"><div class="rs-taxlabel">預計退稅 10%</div><div class="rs-taxline"><strong id="tpRsRefund">—</strong><span id="tpRsRefundHkd">—</span></div></div><div class="rs-totalstack"><div class="rs-total" id="tpRsTotal" aria-live="polite">—</div><div class="rs-muted" id="tpRsHkd">—</div></div></div><div id="tpRsDetails" hidden><div id="tpRsRows"></div><div class="rs-foot"><span id="tpRsFoot">按參考匯率換算</span><button type="button" id="tpRsReset" class="rs-reset" hidden aria-label="重設已選消費" onclick="tpReceiptReset()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 4v8h8"/></svg>重設</button></div></div></div>';
}
function tpReceiptSummaryYen(n){return '<span class="rs-yen">¥</span>'+n.toLocaleString('en-US');}
function tpReceiptSummaryHkd(n){return tpFx.rate>0?'≈ '+tpReceiptHkd(n):'匯率暫不可用';}
function tpReceiptSummaryState(rows){
 const filled=rows.filter(r=>tpReceiptAmount(r)!==null);
 const valid=new Set(filled.map(r=>r.id));
 for(const id of tpReceiptSelected)if(!valid.has(id))tpReceiptSelected.delete(id);
 const active=tpReceiptSelected.size>0;
 const chosen=active?filled.filter(r=>tpReceiptSelected.has(r.id)):filled;
 return {filled,active,chosen,total:chosen.reduce((n,r)=>n+tpReceiptAmount(r),0)};
}
function tpReceiptSummaryFit(){
 const row=document.querySelector('#tpReceiptSummary .rs-amountrow'),total=$('tpRsTotal'),hkd=$('tpRsHkd');
 if(!row||!total||!hkd||!row.clientWidth)return;
 const shrink=(el,size,min)=>{if(!el.clientWidth)return;el.style.fontSize=size+'px';while(el.scrollWidth>el.clientWidth+1&&size>min){size-=.5;el.style.fontSize=size+'px';}};
 let hs=12;hkd.style.fontSize=hs+'px';
 while(hkd.scrollWidth>hkd.clientWidth+1&&hs>9){hs-=.5;hkd.style.fontSize=hs+'px';}
 shrink(total,39,10);
 document.querySelectorAll('#tpRsRows .rs-num').forEach(el=>shrink(el,22,10));
 document.querySelectorAll('#tpRsRows .rs-detail-hkd').forEach(el=>shrink(el,11,9));
}
function tpReceiptObserveFit(){
 const target=$('tpReceiptSummary');
 if(!target)return;
 if(typeof ResizeObserver!=='undefined'&&tpReceiptFitTarget!==target){
  if(!tpReceiptFitObserver)tpReceiptFitObserver=new ResizeObserver(tpReceiptSummaryFit);
  tpReceiptFitObserver.disconnect();tpReceiptFitObserver.observe(target);tpReceiptFitTarget=target;
 }
 tpReceiptSummaryFit();
}
function tpReceiptToggle(){
 const d=$('tpRsDetails');if(!d||!tpReceiptLoaded)return;
 tpReceiptExpanded=d.hidden;d.hidden=!tpReceiptExpanded;
 document.querySelector('#tpReceiptSummary .rs-toggle').setAttribute('aria-expanded',String(tpReceiptExpanded));
 if(!tpReceiptExpanded&&tpReceiptSelected.size)tpReceiptReset();
 tpReceiptSummaryFit();
}
function tpReceiptSelect(i){
 if(!tpReceiptLoaded||!tpReceiptExpanded)return;
 const r=receiptCache[i];if(!r||tpReceiptAmount(r)===null)return;
 if(tpReceiptSelected.has(r.id))tpReceiptSelected.delete(r.id);else tpReceiptSelected.add(r.id);
 tpReceiptSummaryPaint();
}
function tpReceiptReset(){
 if(!tpReceiptLoaded)return;
 tpReceiptSelected.clear();tpReceiptSummaryPaint();
}
function tpReceiptSummaryPaint(){
 if(!$('tpRsTotal')||!tpReceiptLoaded)return;
 const rows=receiptCache,{filled,active,chosen,total}=tpReceiptSummaryState(rows);
 const focus=document.activeElement?.closest?.('#tpRsRows button[data-rs-index]')?.dataset.rsIndex;
 $('tpRsTitle').textContent=active?'已選消費總金額':'收據總金額';
 $('tpRsTotal').innerHTML=tpReceiptSummaryYen(total);
 $('tpRsHkd').textContent=tpReceiptSummaryHkd(total);
 const refund=chosen.reduce((n,r)=>n+(tpReceiptAmount(r)>5000&&tpReceiptCategory(r)!=='餐飲'?Math.floor(tpReceiptAmount(r)/11):0),0);
 $('tpRsRefund').textContent=tpReceiptYen(refund);
 $('tpRsRefundHkd').textContent=tpReceiptSummaryHkd(refund);
 $('tpRsCount').textContent=(active?'已選 ':'')+chosen.length+' 筆消費';
 $('tpRsFoot').textContent='按參考匯率換算';
 $('tpRsReset').hidden=!active;
 $('tpRsRows').innerHTML=rows.map((r,i)=>{
  const amount=tpReceiptAmount(r);if(amount===null)return '';const selected=tpReceiptSelected.has(r.id);
  const left='<div class="rs-num">'+tpReceiptSummaryYen(amount)+'</div><div class="rs-muted rs-detail-hkd">'+tpReceiptSummaryHkd(amount)+'</div>';
  const right='<div class="rs-detail-name"><div class="rs-name">'+escapeHtml(r.shop||'未命名收據')+'</div><div class="rs-category-meta">'+escapeHtml(tpReceiptCategory(r)+(r.note?' · '+r.note:''))+'</div></div>';
  const body='<span class="rs-category-icon">'+tpReceiptCategoryIcon(r)+'</span>'+right+'<div class="rs-detail-amount">'+left+'</div>';
  return '<button type="button" class="rs-row'+(selected?' selected':'')+'" data-rs-index="'+i+'" aria-pressed="'+selected+'" onclick="tpReceiptSelect('+i+')">'+body+'</button>';
 }).join('')||'<div class="empty">尚未有消費記錄</div>';
 $('tpRsDetails').hidden=!tpReceiptExpanded;
 document.querySelector('#tpReceiptSummary .rs-toggle').setAttribute('aria-expanded',String(tpReceiptExpanded));
 if(focus!==undefined&&tpReceiptExpanded)document.querySelector('#tpRsRows button[data-rs-index="'+focus+'"]')?.focus({preventScroll:true});
 tpReceiptObserveFit();
}
const tpReceiptCategories=['餐飲','購物','藥妝','其他'];
function tpReceiptCategory(r){return tpReceiptCategories.includes(r?.category)?r.category:'其他';}
function tpReceiptCategoryField(r){if(cloudMode())return '';return '<div class="tp-rs-category-label" id="tpReceiptCategoryLabel">類別</div><div class="tp-rs-category-options" role="radiogroup" aria-labelledby="tpReceiptCategoryLabel">'+tpReceiptCategories.map(c=>'<label><input type="radio" name="category" value="'+c+'"'+(c===tpReceiptCategory(r)?' checked':'')+' ><span>'+tpReceiptCategoryIcon({category:c})+c+'</span></label>').join('')+'</div>';}
function tpReceiptCategoryIcon(r){const c=tpReceiptCategory(r);return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(c==='餐飲'?'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v19M19 22V3c-4 2-5 6-5 11h5"/>':c==='購物'?'<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>':c==='藥妝'?'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M9 5V2h6v3M12 9v8M8 13h8"/>':'<use href="#i-layout-grid"/>')+'</svg>';}
function tpReceiptAmountField(r){if(cloudMode())return '<div class="muted">雲端金額儲存尚未啟用</div>';return '<label>收據金額（JPY，選填）</label><input name="amount" type="number" min="0" max="99999999" step="1" inputmode="numeric" value="'+(tpReceiptAmount(r)??'')+'" placeholder="輸入日圓金額"><div class="muted" data-receipt-convert></div>';}
function tpReceiptBindAmount(){const input=document.querySelector('#overlay input[name=amount]');if(!input)return;const paint=()=>{const n=Number(input.value);document.querySelector('#overlay [data-receipt-convert]').textContent=input.value!==''&&Number.isFinite(n)&&n>=0?tpReceiptHkd(n):'可稍後補填金額';};input.addEventListener('input',paint);paint();}
function receiptForm(blob,filename){if(!blob)return;window.pendingReceipt=blob;openModal(`<h2>新增收據</h2><div class="muted">${escapeHtml(filename)} · ${tpReceiptSize(blob)}</div><img class="preview" id="receiptPreview" alt="收據照片預覽"><form id="receiptForm" class="form"><label>交易名稱（選填）</label><input name="shop" placeholder="例如：Don Quijote">${tpReceiptCategoryField(null)}${tpReceiptAmountField(null)}<label>備註（選填）</label><input name="note" placeholder="例如：免稅購物"><div class="actions"><button type="submit" class="btn primary">${icon('cloud')} 儲存收據</button></div></form>`);tpReceiptBindAmount();const u=URL.createObjectURL(blob);$('receiptPreview').src=u;$('receiptPreview').onload=()=>URL.revokeObjectURL(u);}let receiptThumbUrls=[];
function releaseReceiptThumbnails(){for(const url of receiptThumbUrls)URL.revokeObjectURL(url);receiptThumbUrls=[];}
function receiptThumbSrc(r){
 if(cloudMode())return '/api/receipts/'+encodeURIComponent(r.id)+'/image';
 if(r.blob instanceof Blob){const url=URL.createObjectURL(r.blob);receiptThumbUrls.push(url);return url;}
 return '';
}
function tpReceiptShortDate(value){const d=new Date(value);if(!Number.isFinite(d.getTime()))return '日期不明';const h=d.getHours();return d.getDate()+'/'+(d.getMonth()+1)+' '+(h<12?'上午':'下午')+(h%12||12)+':'+String(d.getMinutes()).padStart(2,'0');}
async function loadReceipts(){
 if(page!=='receipts')return;
 const list=$('receiptListItems');
 try{
  const records=cloudMode()?await cloudList():await localReceipt('getAll');
  if(page!=='receipts'||$('receiptListItems')!==list)return;
  receiptCache=records;
  const countNode=$('tp-receipt-count');if(countNode)countNode.textContent=String(receiptCache.length);
  receiptCache.sort((a,b)=>String(b.date).localeCompare(String(a.date)));tpReceiptLoaded=true;tpReceiptSummaryPaint();
  releaseReceiptThumbnails();
  list.innerHTML=receiptCache.length?receiptCache.map((r,i)=>{
   const src=receiptThumbSrc(r);
   return `<button class="place receipt-list-item" data-action="viewReceipt:${i}"><div class="row"><div class="receipt-thumb">${src?'<img src="'+escapeHtml(src)+'" alt="收據縮圖" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false">':''}<span class="receipt-thumb-fallback" ${src?'hidden':''}>${icon('receipt','big')}</span></div><div class="grow tp-receipt-list-info"><div class="tp-receipt-list-line"><b>${escapeHtml(r.shop||'未命名收據')}</b></div><div class="tp-receipt-list-line tp-receipt-list-meta"><small class="tp-date-meta">${escapeHtml(tpReceiptShortDate(r.date))}</small>${r.note?'<span class="tp-receipt-meta-dot" aria-hidden="true">·</span><small class="tp-receipt-note">'+escapeHtml(r.note)+'</small>':''}</div></div><span class="tp-receipt-amount">${tpReceiptAmount(r)===null?'':tpReceiptYen(tpReceiptAmount(r))}</span>${icon('chevron')}</div></button>`;
  }).join(''):'<div class="empty">未有收據。按「直接拍照」開始儲存。</div>';
 }catch(e){if(page==='receipts'&&$('receiptListItems')===list){list.innerHTML='<p class="error">讀取收據失敗：'+escapeHtml(e.message)+'</p>';}}
}async function cloudList(){const r=await fetch('/api/receipts',{credentials:'same-origin'});if(!r.ok)throw Error('雲端 API '+r.status);return (await r.json()).items;}async function saveReceipt(blob,shop,note,amount,category){const id=crypto.randomUUID(),date=new Date().toISOString();if(cloudMode()){const f=new FormData();f.append('image',blob,'receipt.'+({'image/webp':'webp','image/png':'png','image/jpeg':'jpg','image/heic':'heic','image/heif':'heif','image/gif':'gif','image/avif':'avif'}[blob.type]||'img'));f.append('shop',shop);f.append('note',note);const r=await fetch('/api/receipts',{method:'POST',body:f,credentials:'same-origin'});if(!r.ok)throw Error('雲端上傳失敗 '+r.status);}else await localReceipt('put',{id,date,shop,note,blob,amount,category:tpReceiptCategory({category})});}function editReceipt(i){const r=receiptCache[i];if(!r)return;openModal(`<h2>編輯收據</h2><p class="muted tp-date-meta">${escapeHtml(new Date(r.date).toLocaleString('zh-HK',{year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</p><form id="editReceiptForm" class="form" data-receipt-index="${i}"><label>交易名稱</label><input name="shop" maxlength="120" value="${escapeHtml(r.shop||'')}" placeholder="交易名稱">${tpReceiptCategoryField(r)}${tpReceiptAmountField(r)}<label>備註</label><textarea name="note" maxlength="1000" placeholder="備註">${escapeHtml(r.note||'')}</textarea><div class="actions"><button class="btn primary" type="submit">儲存修改</button><button class="btn" type="button" data-action="viewReceipt:${i}">取消</button></div></form>`);tpReceiptBindAmount();}
async function updateReceipt(i,shop,note,amount,category){const r=receiptCache[i];if(!r)throw Error('找不到收據');if(cloudMode()){const res=await fetch('/api/receipts/'+encodeURIComponent(r.id),{method:'PATCH',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({shop,note})});if(!res.ok)throw Error('雲端暫不支援編輯（HTTP '+res.status+'）');}else await localReceipt('put',{...r,shop,note,amount,category:tpReceiptCategory({category})});r.shop=shop;r.note=note;if(!cloudMode()){r.amount=amount;r.category=tpReceiptCategory({category});}}
async function viewReceipt(i){const r=receiptCache[i];if(!r)return;let src;if(cloudMode())src='/api/receipts/'+encodeURIComponent(r.id)+'/image';else src=URL.createObjectURL(r.blob);openModal(`<div class="tp-receipt-detail"><h2>${escapeHtml(r.shop||'未命名收據')}</h2><p class="muted tp-date-meta">${escapeHtml(new Date(r.date).toLocaleString('zh-HK',{year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))}</p><button type="button" class="tp-receipt-photo-trigger" data-action="receiptFullscreen:${i}" aria-label="全螢幕查看收據照片"><img class="preview" src="${escapeHtml(src)}" alt="收據照片"></button><div class="rd-meta"><span>${tpReceiptSize(r)||''}</span><span>點擊圖片放大</span></div><div class="glass rd-info"><div class="rd-label">收據金額</div><div class="rd-amount">${tpReceiptAmount(r)===null?'':tpReceiptYen(tpReceiptAmount(r))}</div>${tpReceiptAmount(r)===null?'':'<div class="muted">'+(tpFx.rate>0?'約 ':'')+tpReceiptHkd(tpReceiptAmount(r))+'</div>'}<div class="rd-note"><div class="rd-label">備註</div>${escapeHtml(r.note||'沒有備註')}</div></div><div class="actions">${button(icon('settings')+' 編輯','editReceipt:'+i)}${button(icon('trash')+' 刪除','deleteReceipt:'+i,'danger')}</div></div>`);if(!cloudMode())$('overlay').querySelector('img').onload=()=>URL.revokeObjectURL(src);}async function deleteReceipt(i){const r=receiptCache[i];if(!r||!confirm('確定刪除此收據？'))return;try{if(cloudMode()){const res=await fetch('/api/receipts/'+encodeURIComponent(r.id),{method:'DELETE'});if(!res.ok)throw Error('刪除失敗');}else await localReceipt('delete',r.id);closeModal();loadReceipts();}catch(e){toast(e.message);}}
function haversine(a,b,c,d){const R=6371000,toRad=x=>x*Math.PI/180,dl=toRad(c-a),dn=toRad(d-b);const x=Math.sin(dl/2)**2+Math.cos(toRad(a))*Math.cos(toRad(c))*Math.sin(dn/2)**2;return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));}function distText(n){return Math.round(n).toLocaleString('en-US')+' m';}let locationBusy=false,weatherBusy=false;
function tpNamedPlace(point){try{const c=JSON.parse(localStorage.getItem('tp-weather-place-v1')||'null');if(c&&point&&Math.abs(c.lat-point.lat)<.02&&Math.abs(c.lng-point.lng)<.02&&c.name)return c.name;}catch{}return '';}
function tpIsNamedPlace(name){return !!name&&!/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(name);}
async function resolvePlaceName(position){
 const {lat,lng}=position;
 try{
  const res=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lng)+'&localityLanguage=zh',{cache:'no-store'});
  if(!res.ok)throw Error('地名查詢失敗');
  const j=await res.json();
  const parts=[j.locality||j.city||j.principalSubdivision,j.principalSubdivision].filter(Boolean);
  const name=[...new Set(parts)].join(' · ')||j.countryName||'';
  if(loc?.lat!==lat||loc?.lng!==lng)return;
  placeName=name||tpNamedPlace(position)||'未能取得地點名稱';if(name){try{localStorage.setItem('tp-weather-place-v1',JSON.stringify({lat,lng,name}));}catch{}}
 }catch{
  if(loc?.lat!==lat||loc?.lng!==lng)return;
  placeName=tpNamedPlace(position)||(tpWeatherPoint&&Math.abs(tpWeatherPoint.lat-lat)<.02&&Math.abs(tpWeatherPoint.lng-lng)<.02&&tpIsNamedPlace(tpWeatherName)?tpWeatherName:'未能取得地點名稱');
 }
 if(tpWeatherPoint&&Math.abs(tpWeatherPoint.lat-lat)<.02&&Math.abs(tpWeatherPoint.lng-lng)<.02&&tpIsNamedPlace(placeName)&&placeName!=='未能取得地點名稱'){tpWeatherName=placeName;tpWeatherSave();}tpWeatherPaint();
}
function tpLocationPermissionMessage(message){
 const status=$('tpLocationPermissionStatus');
 if(status){status.hidden=false;status.textContent=message;}
}
async function locate(){
  if(locationBusy){tpLocationPermissionMessage('正在取得位置，請稍候…');return;}
  if(!window.isSecureContext){tpLocationPermissionMessage('定位需要 HTTPS 網址。');toast('定位需要 HTTPS 網址');return;}
  if(!navigator.geolocation){tpLocationPermissionMessage('目前瀏覽器不支援 GPS 定位。');toast('瀏覽器不支援 GPS 定位');return;}
  locationBusy=true;
  const status=$('nearStatus');if(status)status.textContent='正在向瀏覽器取得位置…';
  navigator.geolocation.getCurrentPosition(p=>{
    locationBusy=false;
    const nextLoc={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:Number.isFinite(p.coords.accuracy)?p.coords.accuracy:null};
    if(!Number.isFinite(nextLoc.lat)||!Number.isFinite(nextLoc.lng))return toast('取得無效座標，請重新定位');
    loc=nextLoc;placeName='';lastLocationAt=Date.now();rememberLocation(true);resolvePlaceName(nextLoc);
    tpLocationPermissionMessage('定位成功，已更新目前位置。');
    const googleLink=$('googleNearbyLink');if(googleLink)googleLink.href=nearbyGoogleUrl();
    if(page==='nearby')render();
    if(page==='home')render();
    fetchWeather();
    fetchSpecialInfo();
  },err=>{
    locationBusy=false;
    if(err.code===1){rememberLocation(false);markLocationPrompted();}
    const message=err.code===1?'位置存取被拒絕，請在瀏覽器設定中允許定位':err.code===2?'暫時無法取得 GPS 位置':'定位逾時，請重試';
    tpLocationPermissionMessage(err.code===1?'定位權限已被拒絕。若系統不再彈出提示，請在 iPhone「設定」中允許 Cheap.com 或 Safari 使用位置，再返回重試。':message);
    const st=$('nearStatus');if(st)st.textContent=message;
    if(page==='home'){weatherError=message;render();}
    toast(message);
  },{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
}
function weatherCodeIcon(code){
 return weatherIcon({current:{weather_code:code}});
}
function weatherDescription(code){
 if(code===0)return '晴朗';
 if(code===1)return '大致晴朗';
 if(code===2)return '部分多雲';
 if(code===3)return '陰天';
 if([45,48].includes(code))return '有霧';
 if([51,53,55,56,57].includes(code))return '毛毛雨';
 if([61,63,65,66,67,80,81,82].includes(code))return '下雨';
 if([71,73,75,77,85,86].includes(code))return '下雪';
 if([95,96,99].includes(code))return '雷雨';
 return '天氣未明';
}
function weatherForecastHtml(){
 const d=weather?.daily;
 if(!d?.time?.length)return '<div class="weather-forecast-empty">暫無未來幾天天氣預報</div>';
 const days=['日','一','二','三','四','五','六'];
 const header='<div class="weather-forecast-head"><span class="weather-forecast-head-label">未來 7 天天氣</span><span>UV</span><span>降雪</span><span>降雨</span><span class="weather-forecast-head-temps"><span>最高</span><i>｜</i><span>最低</span></span></div>';
 return header+'<div class="weather-forecast-list">'+d.time.slice(0,7).map((date,i)=>{
  const code=d.weather_code?.[i],hi=d.temperature_2m_max?.[i],lo=d.temperature_2m_min?.[i],rain=d.precipitation_probability_max?.[i];
  const uv=d.uv_index_max?.[i];
  // Open-Meteo forecast does not expose a dedicated daily snowfall probability.
  // Show unavailable rather than presenting precipitation probability or snowfall amount as snow probability.
  const snow='0';
  const label=i===0?'今天':'週'+days[new Date(date+'T12:00:00').getDay()];
  const metric=(ic,val,cls)=>'<span class="weather-forecast-metric '+cls+'">'+(ic==='sun'?'<svg class="icon tp-uv-sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/></svg>':icon(ic))+'<span>'+val+'</span></span>';
  return '<div class="weather-forecast-day"><span class="weather-forecast-date">'+label+'</span><span class="weather-forecast-condition'+(weatherCodeIcon(code)==='cloud'?' weather-forecast-overcast':'')+'">'+icon(weatherCodeIcon(code))+'<small>'+weatherDescription(code)+'</small></span>'+metric('sun',Number.isFinite(uv)?String(Math.round(uv*10)/10):'--','weather-forecast-uv')+metric('snowflake',snow+'%','weather-forecast-snow')+metric('rain',(rain??'--')+'%','weather-forecast-rain')+'<strong><span class="weather-forecast-high">'+(Number.isFinite(hi)?Math.round(hi)+'°':'--')+'</span><em>｜</em><span class="weather-forecast-low">'+(Number.isFinite(lo)?Math.round(lo)+'°':'--')+'</span></strong></div>';
 }).join('')+'</div>';
}
function weatherIcon(w){
 if(!w||!Number.isFinite(Number(w.current?.weather_code)))return 'cloud';
 const code=Number(w.current.weather_code);
 if([45,48].includes(code))return 'fog';
 if([71,73,75,77,85,86].includes(code))return 'snowflake';
 if(code===0)return 'sun';
 if(code===1||code===2)return 'cloud-sun';
 if([95,96,99].includes(code))return 'cloud-lightning';
 if([51,53,55,56,57].includes(code))return 'cloud-rain';
 if([61,63,65,66,67,80,81,82].includes(code))return 'cloud-rain-heavy';
 return 'cloud';
}
function tpWeatherSave(){try{localStorage.setItem('tp-weather-cache-v1',JSON.stringify({weather,at:tpWeatherAt,point:tpWeatherPoint,name:tpWeatherName}));}catch(e){console.warn('Weather cache',e);}}
function tpWeatherRefresh(){if(!document.hidden){tpWeatherPaint();fetchWeather();}}
async function fetchWeather(){
  const point=loc||tpWeatherPoint;
  if(!point||weatherBusy||navigator.onLine===false||document.hidden||Date.now()<tpWeatherRetry)return;
  const lat=point.lat,lng=point.lng;
  if(weather&&tpWeatherPoint&&Math.abs(lat-tpWeatherPoint.lat)<.01&&Math.abs(lng-tpWeatherPoint.lng)<.01&&Date.now()-tpWeatherAt<900000)return;
  weatherBusy=true;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&current=temperature_2m,wind_speed_10m,precipitation,weather_code&hourly=precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&forecast_days=7&timezone=auto`;
    const r=await fetch(u,{signal:ctrl.signal,cache:'no-store'});
    if(!r.ok)throw Error('HTTP '+r.status);
    const j=await r.json();
    if(!j.current||!Number.isFinite(j.current.temperature_2m))throw Error('天氣資料不完整');
    const chances=j.hourly?.precipitation_probability||[];
    const maxChance=chances.length?Math.max(...chances.slice(0,6).filter(Number.isFinite)):null;
    if(loc&&(loc.lat!==lat||loc.lng!==lng))return;
    tpWeatherName=tpNamedPlace(point)||(tpWeatherPoint&&Math.abs(tpWeatherPoint.lat-lat)<.02&&Math.abs(tpWeatherPoint.lng-lng)<.02&&tpIsNamedPlace(tpWeatherName)?tpWeatherName:'未能取得地點名稱');tpWeatherPoint={lat,lng};tpWeatherAt=Date.now();
    weather={current:j.current,daily:j.daily,rain:j.current.precipitation>0||(maxChance!==null&&maxChance>=40),rainChance:maxChance};
    weatherError='';tpWeatherRetry=0;tpWeatherSave();
  }catch(e){tpWeatherRetry=Date.now()+60000;weatherError='天氣暫時無法載入 · '+(e.name==='AbortError'?'連線逾時':e.message);console.warn('Travel Pocket weather:',e);}
  finally{clearTimeout(timer);weatherBusy=false;tpWeatherPaint();}
}
let nearbyRequest=0,nearbyAbortController=null;
function placeAddress(t){
  if(t['addr:full'])return t['addr:full'];
  return [...new Set(['prefecture','province','city','district','suburb','quarter','neighbourhood','place','street','housenumber','housename','unit'].map(k=>t['addr:'+k]).filter(Boolean))].join(' ')||'地址未提供 · 點擊可按店舖座標導航';
}
async function queryNearby(){
  if(!loc||page!=='nearby')return;
  const requestId=++nearbyRequest;
  if(nearbyAbortController)nearbyAbortController.abort();
  nearbyAbortController=new AbortController();
  const signal=nearbyAbortController.signal;
  const status=$('nearStatus'),list=$('nearList');
  if(status)status.textContent='GPS 已定位 · 正在查詢附近商店…';
  if(list)list.innerHTML='<div class="empty">正在連接 OpenStreetMap 店舖資料服務…<div class="notice" style="margin-top:8px">如果搜尋較慢，可使用上方的 Google Maps 搜尋按鈕。</div></div>';
  const selected=categories.find(x=>x[0]===category),[tag,value]=selected[2].split('=');
  // Include points, polygons and relations; do not return geometry-heavy full ways.
  const q=`[out:json][timeout:16];(node["${tag}"="${value}"](around:${radius},${loc.lat},${loc.lng});way["${tag}"="${value}"](around:${radius},${loc.lat},${loc.lng});relation["${tag}"="${value}"](around:${radius},${loc.lat},${loc.lng}););out center;`;
  // The current, explicitly documented endpoint for the former Kumi Systems instance.
  const servers=[
    {name:'Private.coffee',url:'https://overpass.private.coffee/api/interpreter',method:'GET'},
    {name:'FOSSGIS',url:'https://overpass-api.de/api/interpreter',method:'POST'}
  ];
  let responseJson=null,lastError=null;
  for(let i=0;i<servers.length;i++){
    if(requestId!==nearbyRequest||page!=='nearby'||signal.aborted)return;
    const server=servers[i];
    if(status)status.textContent='GPS 已定位 · '+(i===0?'搜尋附近地點…':'第一個服務未回應，嘗試備用來源…');
    const timerCtrl=new AbortController();
    const onAbort=()=>timerCtrl.abort();
    signal.addEventListener('abort',onAbort,{once:true});
    const timer=setTimeout(()=>timerCtrl.abort(),i===0?9000:10000);
    try{
      const opts={method:server.method,signal:timerCtrl.signal,cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'};
      const endpoint=server.method==='GET'?server.url+'?data='+encodeURIComponent(q):server.url;
      if(server.method==='POST')opts.body=new URLSearchParams({data:q});
      const r=await fetch(endpoint,opts);
      if(!r.ok)throw Error(server.name+'：HTTP '+r.status);
      const body=await r.json();
      if(body.remark)throw Error(server.name+'：搜尋未完成，請重試');
      if(!Array.isArray(body.elements))throw Error(server.name+'：資料格式錯誤');
      responseJson=body;break;
    }catch(e){
      if(signal.aborted||requestId!==nearbyRequest)return;
      lastError=e;
      console.warn('Travel Pocket POI',server.name,e);
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',onAbort);
    }
  }
  if(requestId!==nearbyRequest||page!=='nearby'||signal.aborted)return;
  if(!responseJson){
    nearby=[];
    if(status)status.textContent='GPS 已定位 · 店舖資料服務暫時無法連線';
    if(list)list.innerHTML='<div class="empty">OpenStreetMap 店舖資料目前未能載入。<div class="actions" style="justify-content:center">'+button('重試搜尋','retryNearby')+button('在 Google Maps 尋找'+selected[1],'openGoogleNearby','primary')+'</div><div class="notice">'+escapeHtml(lastError?.name==='AbortError'?'服務連線逾時':lastError?.message||'網絡連線問題')+'</div></div>';
    return;
  }
  const seen=new Set();
  nearby=responseJson.elements.map(e=>{
    const lat=e.lat??e.center?.lat,lng=e.lon??e.center?.lon;
    if(!Number.isFinite(lat)||!Number.isFinite(lng))return null;
    const t=e.tags||{};
    const address=placeAddress(t);
    return {id:e.type+e.id,lat,lng,name:t['name:zh']||t['name:en']||t.name||t.brand||selected[1],address,distance:haversine(loc.lat,loc.lng,lat,lng)};
  }).filter(Boolean).filter(p=>p.distance<=radius).filter(p=>{
    const k=p.lat.toFixed(5)+','+p.lng.toFixed(5);
    if(seen.has(k))return false;seen.add(k);return true;
  }).sort((a,b)=>a.distance-b.distance).slice(0,80);
  if(status)status.textContent='GPS 已定位 · 找到 '+nearby.length+' 個'+selected[1]+'地點';
  if(list)list.innerHTML=nearby.length?nearby.map((p,i)=>`<button class="place" data-action="navigate:${i}"><div class="row">${icon(category)}<div class="grow"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.address)}</small><small class="distance">距離約 ${distText(p.distance)}（直線） · 點擊步行導航</small></div>${icon('nav')}</div></button>`).join(''):'<div class="empty">此搜尋範圍內沒有已登記的'+escapeHtml(selected[1])+'。<div class="actions" style="justify-content:center">'+button('在 Google Maps 搜尋','openGoogleNearby','primary')+'</div></div>';
}
function exportJSON(){const b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='travel-pocket-itinerary.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}function filePicker(accept,capture,cb){const inp=document.createElement('input');inp.type='file';inp.accept=accept;if(capture)inp.setAttribute('capture','environment');inp.style.display='none';document.body.append(inp);inp.addEventListener('change',()=>{const f=inp.files?.[0];if(f)cb(f);inp.remove();},{once:true});inp.click();setTimeout(()=>{if(!inp.files?.length)inp.remove();},120000);}async function prepareImage(file){
 if(!file||!file.size)return file;
 // Preserve unsupported or animated formats; resize supported receipt images proportionally.
 if(!/^image\/(jpeg|png|heic|heif)$/i.test(file.type))return file;
 let bmp,canvas;
 try{
  bmp=await createImageBitmap(file);
  const scale=Math.min(1,2400/Math.max(bmp.width,bmp.height));
  canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)return file;ctx.imageSmoothingQuality='high';ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
  const compressed=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.85));
  return compressed&&compressed.type==='image/webp'&&compressed.size>0&&compressed.size<file.size?compressed:file;
 }catch{return file;}finally{if(bmp)bmp.close();if(canvas){canvas.width=0;canvas.height=0;}}
}
$('headerSettings').onclick=e=>{e.stopPropagation();toggleSettingsDropdown();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSettingsDropdown();if(document.querySelector('body > .tp-receipt-fullscreen'))closeReceiptFullscreen();else if($('overlay').innerHTML)closeModal();}});
document.addEventListener('click',async e=>{
  if(!$('headerTools')?.contains(e.target))closeSettingsDropdown();
  const b=e.target.closest('button');if(!b)return;
  const p=b.dataset.page;
  if(p){
   if(p==='receipts'){
    Object.assign(tpFx,{source:'JPY',raw:'10000',firstEntry:true,selectionMade:false});
    tpFxReset();
   }
   page=p;render();return;
  }
  if(b.closest('#headerMenu'))closeSettingsDropdown();
  if(b.dataset.day!==undefined){day=+b.dataset.day;render();return;}
  if(b.dataset.category){category=b.dataset.category;nearby=[];render();return;}
  const a=b.dataset.action;if(!a)return;
  const [action,idx]=a.split(':');
  if(action==='tpFlightOut'){tpFlightDismissUpdateToast();tpFlightDirection='out';tpFlightUpdateCard();void tpFlightMaybeRefresh();}
  else if(action==='tpFlightBack'){tpFlightDismissUpdateToast();tpFlightDirection='back';tpFlightUpdateCard();void tpFlightMaybeRefresh();}
  else if(action==='tpFlightExpand'){tpFlightDismissUpdateToast();tpFlightExpanded=!tpFlightExpanded;tpFlightUpdateCard();}
  else if(action==='tpFlightLastUpdate'){if(tpFlightExpanded)tpFlightShowLastUpdate();}
  else if(action==='tpFlightRefresh'||action==='tpFlightTest'){
 const form=document.getElementById('tpFlightSettingsForm'),dir=action==='tpFlightTest'?'out':form?.querySelector('#tpFlightRefreshDir')?.value||tpFlightDirection;
 if(!tpFlightConfigured()){toast('請先儲存 API Key');return;}
 const cfg=tpFlightConfig(dir),prefix=dir==='out'?'Out':'Back';
 if(form&&(form.querySelector('#tp'+prefix+'Code')?.value.trim().toUpperCase().replace(/\s+/g,'')!==cfg.code||form.querySelector('#tp'+prefix+'Date')?.value!==cfg.date||form.querySelector('#tpApiKey')?.value.trim())){toast('請先儲存航班設定再更新');return;}
 void tpFlightMaybeRefresh(true,dir);
}
  else if(action==='tpToggleApiKey'){const input=document.getElementById('tpApiKey');if(input){const visible=input.type==='password';input.type=visible?'text':'password';b.setAttribute('aria-label',visible?'隱藏 API Key':'顯示 API Key');b.setAttribute('aria-pressed',String(visible));b.innerHTML=visible?'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A11.7 11.7 0 0 1 12 5c6.4 0 10 7 10 7a15.8 15.8 0 0 1-3.2 3.9"/><path d="M6.2 6.3C3.4 8.1 2 12 2 12s3.6 7 10 7c1.6 0 3.1-.4 4.4-1.1"/><path d="M10 10a3 3 0 0 0 4 4"/></svg>':'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';}}
  else if(action==='tpFlightDeleteKey'){if(confirm('確定從此裝置刪除 RapidAPI API Key？')){localStorage.removeItem('tp-aerodatabox-key');localStorage.removeItem('tp-flight-cache-v1');render();openModal(settingsPanel());toast('本機 API Key 已刪除');}}
  else if(action==='close')closeModal();
  else if(action==='allowLocation'){markLocationPrompted();closeModal();locate();}
  else if(action==='skipLocation'){markLocationPrompted();closeModal();}
  else if(action==='openCountdownSettings')openModal(countdownSettingsModal());
  else if(action==='openSettings')openModal(settingsPanel());
  else if(action==='manageTrip')openModal(manageTripPanel());
  else if(action==='manageTripReturn')openModal(manageTripPanel());
  else if(action==='manageHours'){tpSetHourFormat(tpManageHourFormat===24?12:24);tpSyncVisibleHourFormat();openModal(manageTripPanel());}
  else if(action==='toggleTripExtra'){
   const parent=b.parentElement;
   const extra=parent?.querySelector(':scope > .tp-group-extra, :scope > .tp26m-group-extra');
   if(!extra)return;
   const expand=extra.hidden;
   extra.hidden=!expand;
   b.setAttribute('aria-expanded',String(expand));
   b.setAttribute('aria-label',expand?'收起額外行程':'展開其餘 '+(Number(b.dataset.extraCount)||0)+' 個行程');
  }

  else if(action==='manageNavigate'){const s=data.days[day]?.stops[+idx],u=s?stopDestination(s):'';if(u)window.open(u,'_blank','noopener,noreferrer');}
  else if(action==='manageLinks')openModal(manageLinksPanel());
  else if(action==='manageDay'){if(Number.isInteger(+idx)&&+idx>=0&&+idx<data.days.length){day=+idx;render();openModal(manageTripPanel());}}
  else if(action==='editHotel')hotelForm();
  else if(action==='hotelNav'){const link=hotelTarget();if(link)window.open(link,'_blank','noopener');else{toast('請先設定酒店地址或導航網址');hotelForm();}}
  else if(action==='cycleHomeNearbyPrev'){const current=categories.findIndex(x=>x[0]===category);category=categories[(current-1+categories.length)%categories.length][0];render();}
  else if(action==='cycleHomeNearby'){const current=categories.findIndex(x=>x[0]===category);category=categories[(current+1)%categories.length][0];render();}
  else if(action==='addLink')linkForm();
  else if(action==='editLink')linkForm(+idx);
  else if(action==='deleteLink'){const i=+idx;if(Number.isInteger(i)&&i>=0&&i<data.favs.length&&confirm('確定刪除這個連結？')){data.favs.splice(i,1);persist();render();openModal(manageLinksPanel());toast('已刪除連結');}}
  else if(action==='weather'){if(!loc)locate();else{weatherDetails=!weatherDetails;render();}}
  else if(action==='nearby'){page='nearby';render();if(!loc)locate();}
  else if(action==='askLocationPermission'){openLocationPermissionSettings();}
  else if(action==='relocate'){if($('overlay').innerHTML)closeModal();locate();}
  else if(action==='openGoogleNearby')window.open(nearbyGoogleUrl(),'_blank','noopener');
  else if(action==='addStop')stopForm();
  else if(action==='editStop')stopForm(+idx);
  else if(action==='delStop'){const i=+idx;if(Number.isInteger(i)&&data.days[day]?.stops[i]&&confirm('確定刪除這個地點？')){data.days[day].stops.splice(i,1);persist();render();openModal(manageTripPanel());}}
  else if(action==='addDay'){
    const base=new Date((data.days[day]?.date||new Date().toISOString().slice(0,10))+'T12:00:00Z');
    const d=Number.isFinite(base.getTime())?base:new Date();d.setUTCDate(d.getUTCDate()+1);
    if(data.days.length>=500){toast('已達行程上限');return;}
    data.days.push({date:d.toISOString().slice(0,10),stops:[]});
    day=data.days.length-1;persist();render();openModal(manageTripPanel());
  }
  else if(action==='deleteDay'){
    if(data.days.length<=1){toast('至少要保留一天行程');return;}
    const removed=data.days[day];if(!removed)return;
    const shifted=data.days.slice(day+1).map(entry=>{
      const value=String(entry.date||'');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
      const dateObj=new Date(value+'T12:00:00Z');
      if(!Number.isFinite(dateObj.getTime())||dateObj.toISOString().slice(0,10)!==value)return null;
      dateObj.setUTCDate(dateObj.getUTCDate()-1);
      return dateObj.toISOString().slice(0,10);
    });
    if(shifted.some(x=>!x)){toast('後續日期格式有誤，請先編輯修正日期');return;}
    const count=(removed.stops||[]).length;
    if(!confirm('確定刪除 '+String(removed.date||'此日期')+' 的整天行程？\n該日 '+count+' 個地點及備註都會被刪除，之後所有日期會自動提前一天。\n刪除後不能直接復原，建議先匯出 JSON 備份。'))return;
    const removedIndex=day;
    data.days.splice(removedIndex,1);
    for(let i=removedIndex;i<data.days.length;i++)data.days[i].date=shifted[i-removedIndex];
    day=Math.min(removedIndex,data.days.length-1);
    persist();render();openModal(manageTripPanel());toast('已刪除整天行程，後續日期已提前一天');
  }
  else if(action==='editDay')dayForm();
  else if(action==='capture'||action==='gallery'){filePicker('image/*',action==='capture',async file=>{try{const blob=await prepareImage(file);receiptForm(blob,file.name);}catch(err){toast(err.message);}});}
  else if(action==='viewReceipt')viewReceipt(+idx);
  else if(action==='receiptFullscreen')openReceiptFullscreen(+idx);
  else if(action==='editReceipt')editReceipt(+idx);
  else if(action==='deleteReceipt')deleteReceipt(+idx);
  else if(action==='export')exportJSON();
  else if(action==='import')filePicker('.json,application/json',false,async file=>{
    try{
      const imported=JSON.parse(await file.text());
      if(!imported||!Array.isArray(imported.days)||imported.days.length>500||!imported.days.every(d=>d&&typeof d==='object'&&(d.stops===undefined||Array.isArray(d.stops)))||(imported.favs!==undefined&&(!Array.isArray(imported.favs)||imported.favs.length>500)))throw Error('格式不正確');
      if(!confirm('匯入會覆蓋目前的本機行程、酒店及常用連結，確定？'))return;
      imported.favs=Array.isArray(imported.favs)?imported.favs:[];
      imported.days=imported.days.length?imported.days:[{date:new Date().toISOString().slice(0,10),name:'新行程',stops:[]}];
      for(const d of imported.days)if(!Array.isArray(d.stops))d.stops=[];
      data=imported;day=0;persist();closeModal();render();toast('已成功匯入舊版或新版 JSON');
    }catch(err){toast('匯入失敗：'+err.message);}
  });
  else if(action==='reset'){if(confirm('確定還原示範行程？這會覆蓋現有酒店、連結和行程設定。')){data=structuredClone(initial);day=0;persist();closeModal();render();}}
});
document.addEventListener('submit',async e=>{
if(e.target.id==='tpFlightSettingsForm'){
 e.preventDefault();const f=new FormData(e.target);
 const outCode=String(f.get('outCode')||'').trim().toUpperCase().replace(/\s+/g,''),backCode=String(f.get('backCode')||'').trim().toUpperCase().replace(/\s+/g,'');
 const outDate=String(f.get('outDate')||''),backDate=String(f.get('backDate')||'');
 if(!/^([A-Z0-9]{2,4})\d{1,5}[A-Z]?$/.test(outCode)||!/^([A-Z0-9]{2,4})\d{1,5}[A-Z]?$/.test(backCode)||!/^\d{4}-\d\d-\d\d$/.test(outDate)||!/^\d{4}-\d\d-\d\d$/.test(backDate)){toast('請確認航班編號與日期格式');return;}
 try{
  const newKey=String(f.get('apiKey')||'').trim();
  if(newKey)localStorage.setItem('tp-aerodatabox-key',newKey);

  localStorage.removeItem('tp-flight-api-mode');
  localStorage.removeItem('tp-flight-worker-url');
  const flightCache=tpFlightReadCache();
   for(const [dir,code,date] of [['out',outCode,outDate],['back',backCode,backDate]])if(flightCache[dir]?.query!==code+'|'+date)delete flightCache[dir];
   localStorage.setItem('tp-flight-cache-v1',JSON.stringify(flightCache));
   tpFlightProblem.out='';tpFlightProblem.back='';tpFlightRetryAt.out=0;tpFlightRetryAt.back=0;
  data.flightPrefs={out:{code:outCode,date:outDate},back:{code:backCode,date:backDate}};
  persist();render();openModal(settingsPanel());toast('航班 API 設定已儲存');
 }catch(err){toast('無法儲存 API 設定：'+err.message);}
}else if(e.target.id==='navPrefsForm'){
 e.preventDefault();const f=new FormData(e.target);
 const candidate={station:String(f.get('station')||'google'),food:String(f.get('food')||'google'),spot:String(f.get('spot')||'google')};
 data.navPrefs={station:['google','walk'].includes(candidate.station)?candidate.station:'google',food:['google','tabelog'].includes(candidate.food)?candidate.food:'google',spot:['google','walk'].includes(candidate.spot)?candidate.spot:'google'};
 persist();render();openModal(settingsPanel());toast('預設開啟方式已儲存');
}else if(e.target.id==='hotelForm'){
 e.preventDefault();const f=new FormData(e.target);
 const name=String(f.get('name')||'').trim().slice(0,100),address=String(f.get('address')||'').trim().slice(0,350),raw=String(f.get('url')||'').trim();
 if(raw&&!safeUrl(raw)){toast('請輸入有效的酒店網址');return;}
 if(!name&&!address&&!raw){toast('請至少填寫酒店名稱、地址或導航網址');return;}
 data.hotel={name,address,url:raw};
 persist();render();openModal(settingsPanel());toast('酒店資料已儲存');
}else if(e.target.id==='linkForm'){
 e.preventDefault();const f=new FormData(e.target);
 const name=String(f.get('name')||'').trim().slice(0,80),note=String(f.get('note')||'').trim().slice(0,180),url=normalizeLinkUrl(f.get('url'));
 if(!name||!url){toast('請輸入名稱及有效的 http/https 網址');return;}
 const iconUrlRaw=String(f.get('iconUrl')||'').trim(),iconUrl=iconUrlRaw?normalizeLinkUrl(iconUrlRaw):'';
 if(iconUrlRaw&&!iconUrl){toast('請輸入有效的 Icon 圖片網址');return;}
 const iconData=String(f.get('iconData')||'');
 if(iconData&&!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(iconData)){toast('圖片格式無效');return;}
 const entry={name,url,note,iconUrl,iconData:iconUrl?'':iconData};
 if(editingLink===null){if(data.favs.length>=500){toast('連結數量已達上限');return;}data.favs.push(entry);}
 else if(data.favs[editingLink])data.favs[editingLink]=entry;
 else {toast('此連結已不存在');return;}
 persist();render();openModal(manageLinksPanel());toast('連結已儲存');
}else if(e.target.id==='stopForm'){
 e.preventDefault();const f=new FormData(e.target),type=String(f.get('type')||'');
 if(!['station','food','spot'].includes(type)){toast('請選擇車站、美食或景點');return;}
 const previous=editingStop===null?null:data.days[day].stops[editingStop];
 if(editingStop!==null&&!previous){toast('地點已不存在');return;}
 const item={id:previous?.id||crypto.randomUUID(),time:String(f.get('time')||'12:00'),name:String(f.get('name')||'').trim().slice(0,120),type,note:String(f.get('note')||'').trim().slice(0,500),url:String(f.get('url')||'').trim()};
 if(!item.name)return toast('請輸入地點名稱');
 if(item.url&&!safeUrl(item.url)){toast('請輸入有效的 http/https 網址');return;}
 if(editingStop===null)data.days[day].stops.push(item);else data.days[day].stops[editingStop]=item;
 persist();render();openModal(manageTripPanel());toast('地點已儲存');
}else if(e.target.id==='dayForm'){
 e.preventDefault();const f=new FormData(e.target);
 data.days[day].date=String(f.get('date')||'');
 persist();render();openModal(manageTripPanel());toast('日期已更新');
}else if(e.target.id==='editReceiptForm'){
 e.preventDefault();const i=Number(e.target.dataset.receiptIndex);const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;submit.textContent='儲存中…';
 try{const f=new FormData(e.target);await updateReceipt(i,String(f.get('shop')||'').trim(),String(f.get('note')||'').trim(),tpReceiptParse(f.get('amount')),f.get('category'));closeModal();loadReceipts();toast('收據資料已更新');}
 catch(err){toast(err.message);submit.disabled=false;submit.textContent='重試儲存';}
}else if(e.target.id==='receiptForm'){
 e.preventDefault();const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;submit.textContent='正在儲存…';
 try{const f=new FormData(e.target);await saveReceipt(window.pendingReceipt,String(f.get('shop')).trim(),String(f.get('note')).trim(),tpReceiptParse(f.get('amount')),f.get('category'));window.pendingReceipt=null;closeModal();page='receipts';render();toast('收據已儲存');}
 catch(err){toast(err.message);submit.disabled=false;submit.textContent='重試儲存';}
}
});render();
let lastLocationAt=0,autoLocationPending=false;
function rememberLocation(value){try{localStorage.setItem('tp-auto-location',value?'1':'0');}catch{}}
function locationOptIn(){try{return localStorage.getItem('tp-auto-location')==='1';}catch{return false;}}
function markLocationPrompted(){try{localStorage.setItem('tp-location-prompted','1');}catch{}}
function locationPrompted(){try{return localStorage.getItem('tp-location-prompted')==='1';}catch{return false;}}
function openLocationPermissionSettings(){
  // Request native location permission and keep the result visible in this sheet.
  tpLocationPermissionMessage(locationBusy?'正在取得位置，請稍候…':'正在向瀏覽器請求位置權限…');
  if(locationBusy)return;
  markLocationPrompted();
  void locate().catch(err=>{
    locationBusy=false;
    tpLocationPermissionMessage('無法啟動定位：'+(err?.message||'請檢查瀏覽器位置權限'));
  });
}
function showLocationPermissionChoice(){
  if(!window.isSecureContext||!navigator.geolocation||locationPrompted()||loc||document.hidden||locationBusy)return;
  markLocationPrompted();
  locate();
}
async function resumeLocation(){
  if(document.hidden||locationBusy||autoLocationPending||Date.now()-lastLocationAt<5*60000)return;
  autoLocationPending=true;
  try{
    let state='unknown';
    if(navigator.permissions?.query){try{state=(await navigator.permissions.query({name:'geolocation'})).state;}catch{}}
    if(state==='denied'){rememberLocation(false);markLocationPrompted();return;}
    if(state==='granted'){markLocationPrompted();locate();return;}
    if(state==='prompt'||state==='unknown'){
      if(!locationPrompted()&&!loc)showLocationPermissionChoice();
      else if(locationOptIn())locate();
    }
  }finally{autoLocationPending=false;}
}
function syncViewport(){const v=window.visualViewport;document.documentElement.style.setProperty('--visual-height',(v?.height||window.innerHeight)+'px');document.documentElement.style.setProperty('--visual-top',(v?.offsetTop||0)+'px');
 const root=document.documentElement;
 if(root.classList.contains('tp-home-screen')){
   // Default iOS status bar may reserve space outside the CSS viewport.
   // Ignore large viewport changes from the on-screen keyboard.
   const layoutHeight=root.clientHeight||window.innerHeight;
   const reserve=Math.max(0,window.screen.height-layoutHeight);
   if(reserve<=100&&(!v||v.height>=layoutHeight-100)){
     root.style.setProperty('--tp-pwa-system-reserve',(window.matchMedia('(orientation: portrait)').matches?reserve:0)+'px');
   }
 }
}
window.visualViewport?.addEventListener('resize',syncViewport);
window.visualViewport?.addEventListener('scroll',syncViewport);
window.addEventListener('pageshow',()=>{resumeLocation();refreshSpecialInfoIfDue();tpMapRefreshActiveIfDue();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){resumeLocation();refreshSpecialInfoIfDue();tpMapRefreshActiveIfDue();}});
setInterval(refreshSpecialInfoIfDue,15*60*1000);
syncViewport();resumeLocation();
if(specialInfoTestPoint||specialInfoDemo)fetchSpecialInfo();

/* User-selected theme: independent local preference, does not change trip data. */
const tpThemePresets=[
{id:'blue',name:'淺藍',swatch:'#b9dfff',dark:'#173e62',base:'#d7eaff',light:'#f5faff',accent:'#2878c5',ink:'#173e62'},
{id:'pink',name:'粉紅',swatch:'#f3aacb',dark:'#79254e',base:'#fae3ed',light:'#fff7fb',accent:'#cb6e9a',ink:'#743e60'},
{id:'yellow',name:'奶油黃',swatch:'#f4dc8d',dark:'#795713',base:'#fff6d8',light:'#fffdf1',accent:'#bd9131',ink:'#6f5c35'},
{id:'green',name:'青蘋果',swatch:'#95d86b',dark:'#1e622c',base:'#eaf9e0',light:'#f6fff0',accent:'#56a63d',ink:'#285d2e'},
{id:'black',name:'黑色',swatch:'#252a34',dark:'#06080d',base:'#171b23',light:'#e1e5ed',accent:'#a0adc3',ink:'#f4f6fa'},
{id:'white',name:'白色',swatch:'#ffffff',dark:'#33465c',base:'#f5f7fa',light:'#ffffff',accent:'#6c8297',ink:'#293e50'}];
const tpMaterialDefaults = Object.freeze({mode:'glass', edge:'黑', thickness:1, cardDepth:55, opacity:0, blur:26});
function tpReadMaterial(value){
 const material={...tpMaterialDefaults};
 if(!value || typeof value!=='object')return material;
 if(value.mode==='outline')material.mode='outline';
 if(['黑','灰','主題','白'].includes(value.edge))material.edge=value.edge;
 for(const [key,max,step] of [['cardDepth',100,1],['opacity',100,1],['blur',48,1],['thickness',5,.5]]){
  if(Number.isFinite(value[key]))material[key]=Math.round(Math.min(max,Math.max(0,value[key]))/step)*step;
 }
 return material;
}
let tpMaterial=tpReadMaterial();
let tpThemeChoice='blue',tpThemeShade=50;
try{const saved=JSON.parse(localStorage.getItem('cheap-theme-v1')||'null');if(saved&&tpThemePresets.some(t=>t.id===saved.id)){tpMaterial=tpReadMaterial(saved.material);if(saved.glassControlsV2!==true){tpMaterial.opacity=0;tpMaterial.blur=26;}tpThemeChoice=saved.id;tpThemeShade=Math.max(0,Math.min(100,Math.round(Number(saved.shade)||0)));}}catch{}
function tpThemeRgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));}
function tpThemeMix(a,b,f){const x=tpThemeRgb(a),y=tpThemeRgb(b);return '#'+x.map((v,i)=>Math.round(v*(1-f)+y[i]*f).toString(16).padStart(2,'0')).join('');}
function tpThemeLum(h){const c=tpThemeRgb(h).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
// Use the requested hue at the lightest adjustment that still reads clearly.
function tpThemeReadable(color,background){
 const base=tpThemeLum(background);
 const target=base>.179?'#000000':'#ffffff';
 for(let step=0;step<=40;step++){
   const candidate=tpThemeMix(color,target,step/40);
   const lum=tpThemeLum(candidate);
   if((Math.max(lum,base)+.05)/(Math.min(lum,base)+.05)>=4.5)return candidate;
 }
 return target;
}
function tpThemeApply(){
 const t=tpThemePresets.find(x=>x.id===tpThemeChoice)||tpThemePresets[0];
 const shadeForPaint=tpMaterial.mode==='outline'?20+Math.round(tpThemeShade*.8):tpThemeShade;
 const lightTone=tpMaterial.mode==='glass'&&t.id==='blue'?'#E4F1FF':t.light;
 const bg=shadeForPaint<=50?tpThemeMix(t.dark,t.base,shadeForPaint/50):tpThemeMix(t.base,lightTone,(shadeForPaint-50)/50);
 const html=document.documentElement;
 const custom=t.id!=='blue'||shadeForPaint!==50;
 const dark=tpThemeLum(bg)<.18;
 const surface=tpThemeMix(bg,dark?'#000000':'#ffffff',dark?.30:.78);
 const ink=tpThemeReadable(dark?tpThemeMix(t.light,'#ffffff',.55):tpThemeMix(t.dark,t.accent,.25),bg);
 const muted=tpThemeReadable(tpThemeMix(ink,surface,.16),bg);
 const action=tpThemeReadable(tpThemeMix(t.dark,t.accent,.60),'#ffffff');
 const accent=dark?tpThemeMix(t.swatch,'#ffffff',.65):action;
 const roles={surface,tint:tpThemeMix(surface,t.swatch,.15),edge:tpThemeMix(surface,ink,.33),
   ink,muted,pale:ink,action,accentFill:action,shadow:t.dark};
 html.toggleAttribute('data-custom-theme',custom);
 for(const [role,color] of Object.entries(roles)){
   const key='--theme-'+role+'-rgb';
   if(custom)html.style.setProperty(key,tpThemeRgb(color).join(','));
   else html.style.removeProperty(key);
 }
 if(custom)html.style.setProperty('--theme-action',action);
 else html.style.removeProperty('--theme-action');
 html.dataset.cheapTheme=t.id;html.dataset.cheapShade=String(tpThemeShade);
 const outline=tpMaterial.mode==='outline';
 html.dataset.material=tpMaterial.mode;
 const edge=({'黑':'#000000','灰':'#8b949e','主題':outline&&t.id==='black'?'#000000':accent,'白':'#ffffff'})[tpMaterial.edge];
 html.toggleAttribute('data-glass-tuned',!outline);
 const depthTone=dark?t.dark:t.accent;
 // Preserve the original glass palette and separate inner-card highlights.
 // At 0% opacity the opaque colour matches the original glass composited over the page.
 const glassBase=custom?surface:'#ffffff';
 const glassEnd=custom?surface:'#f7fbff';
 const originalGlass=[.69,.459,.608],originalInner=[.69,.549];
 const glassOriginal=[glassBase,glassBase,glassEnd],innerOriginal=[glassBase,glassEnd];
 const opacity=tpMaterial.opacity/100;
 const alpha=1-opacity;
 const fade=opacity*alpha;
 const glassAlphas=[alpha+.4524*fade,alpha-.5*fade,alpha+.119*fade];
 const innerAlphas=[glassAlphas[0],alpha-.12725*fade];
 const colorAt=(originalColor,originalAlpha)=>{
  const opaque=tpThemeMix(bg,originalColor,originalAlpha);
  const base=tpThemeMix(opaque,originalColor,Math.min(1,opacity/.42));
  const depth=tpMaterial.cardDepth/125;
  return depth<=.55?tpThemeMix('#ffffff',base,depth/.55):tpThemeMix(base,depthTone,(depth-.55)/.45);
 };
 const gradient=(colors,alphas)=>'linear-gradient(135deg,'+colors.map((c,i)=>'rgba('+tpThemeRgb(c).join(',')+','+alphas[i]+')'+(i===1&&colors.length===3?' 48%':'')).join(',')+')';
 const glassColors=glassOriginal.map((c,i)=>colorAt(c,originalGlass[i]));
 const innerColors=innerOriginal.map((c,i)=>tpThemeMix(colorAt(c,originalInner[i]),'#ffffff',dark?.25:.72));
 const tripInnerColors=innerColors.map(c=>tpThemeMix(c,'#ffffff',dark?.12:.45));
 const quickOriginal=[.79,.52,.72];
 const quickColors=[glassBase,glassBase,glassEnd].map((c,i)=>colorAt(c,quickOriginal[i]));
 const quickAlphas=quickOriginal.map((originalAlpha,i)=>i===0?alpha+.4524*fade:i===1?alpha-.5*fade:alpha+.119*fade);
 const clockBg=t.id==='white'?tpThemeMix(t.base,t.accent,.12):tpThemeMix(tpThemeMix(t.dark,t.accent,.32),'#ffffff',.08);
 const clockFg=t.id==='white'?'#293e50':'#ffffff';
 const props={'--tp-cd-clock-bg':clockBg,'--tp-cd-clock-fg':clockFg,'--material-line':edge,'--material-width':tpMaterial.thickness+'px',
 '--material-glass':gradient(glassColors,glassAlphas),
 '--material-inner':gradient(innerColors,innerAlphas),
 '--material-trip-inner':gradient(tripInnerColors,innerAlphas),
 '--material-quick':gradient(quickColors,quickAlphas),
 '--tp-page':bg,'--tp-color-scheme':dark?'dark':'light','--tp-ink':ink,'--tp-accent':accent,
 '--tp-settings-primary-text':dark?bg:'#ffffff',
 '--tp-theme-thumb':bg,'--tp-theme-gradient':'linear-gradient(90deg,'+t.dark+' 0%,'+t.base+' 50%,'+t.light+' 100%)'};
 if(tpMaterial.blur!==26)html.style.setProperty('--material-blur',tpMaterial.blur+'px');
 else html.style.removeProperty('--material-blur');
 Object.entries(props).forEach(([k,v])=>html.style.setProperty(k,v));
 document.querySelectorAll('.tp-theme-choice').forEach(b=>{const on=b.dataset.theme===t.id;b.setAttribute('aria-pressed',String(on));b.querySelector('.tp-theme-swatch').textContent=on?'✓':'';});
 const slider=document.getElementById('tpThemeRange');if(slider&&Number(slider.value)!==tpThemeShade)slider.value=tpThemeShade;
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=bg;
 tpPwaSyncManagementStatus();
}
function tpThemeSave(){try{localStorage.setItem('cheap-theme-v1',JSON.stringify({id:tpThemeChoice,shade:tpThemeShade,material:tpMaterial,glassControlsV2:true}));}catch{}tpThemeApply();}
function tpThemePanel(){
 const colors=tpThemePresets.map(t=>'<button type="button" class="tp-theme-choice" data-theme="'+t.id+'" aria-label="'+t.name+'" aria-pressed="'+(tpThemeChoice===t.id)+'"><span class="tp-theme-ring"><span class="tp-theme-swatch" style="background:'+t.swatch+';color:'+(t.id==='black'?'#fff':'#23432c')+'">'+(tpThemeChoice===t.id?'✓':'')+'</span></span><span class="tp-theme-name">'+t.name+'</span></button>').join('');
 const blurScale='<span class="tp-theme-ticks" aria-hidden="true">'+ '<i></i>'.repeat(9) +'</span>';
 const slider=(key,name,value,max,unit,step='1')=>'<div class="tp-theme-control"><div class="tp-theme-control-head"><label for="tpThemeDemo_'+key+'">'+name+'</label><output for="tpThemeDemo_'+key+'">'+value+unit+'</output></div><div class="tp-theme-width-scale"><input class="tp-theme-slider" id="tpThemeDemo_'+key+'" type="range" min="0" max="'+max+'" step="'+step+'" value="'+value+'" data-demo-range="'+key+'" data-unit="'+unit+'" style="--fill:'+value/max*100+'%">'+(key==='blur'?blurScale:'')+'</div></div>';
 return '<section class="tp-settings-group tp-theme-panel">'+
 '<div class="tp-theme-top"><span class="tp-settings-ico"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.3a2.1 2.1 0 0 0 2-2.6 2.1 2.1 0 0 1 2.1-2.7H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="11.5" r=".9"/><circle cx="10" cy="7.8" r=".9"/><circle cx="14.4" cy="8" r=".9"/><circle cx="17" cy="11.5" r=".9"/></svg></span><span class="tp-settings-copy"><b>主題設定</b></span><button type="button" class="tp-theme-expand" aria-expanded="false" aria-label="主題設定"><span class="tp-settings-arrow" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><use href="#i-chevron"></use></svg></span></button></div>'+
 '<div class="tp-theme-choices">'+colors+'</div>'+
 '<div class="tp-theme-extra" hidden>'+
 '<div class="tp-theme-line"></div>'+
 '<div class="tp-theme-mode"><span>風格</span><div class="tp-theme-switch"><button type="button" data-demo-switch aria-label="上一種風格"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><strong id="tpThemeDemoStyle">玻璃風格</strong><button type="button" data-demo-switch aria-label="下一種風格"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div></div>'+
 '<div class="tp-theme-outline-block" hidden><div class="tp-theme-edge-label">邊框顏色</div><div class="tp-theme-edge-options">'+['黑','灰','主題','白'].map((n,i)=>'<button type="button" data-demo-edge class="'+(i===0?'active':'')+'" aria-pressed="'+(i===0)+'">'+n+'</button>').join('')+'</div></div>'+
 '<div class="tp-theme-line"></div>'+
 '<div class="tp-theme-control"><div class="tp-theme-control-head"><label for="tpThemeRange">主題深淺</label><output id="tpThemeShadeValue">'+tpThemeShade+'%</output></div><input class="tp-theme-slider" id="tpThemeRange" type="range" min="0" max="100" step="1" value="'+tpThemeShade+'" style="--fill:'+tpThemeShade+'%" aria-label="主題深淺"></div>'+
 '<div class="tp-theme-glass-block">'+slider('opacity','透明度',0,100,'%')+slider('cardDepth','卡片深淺',55,100,'%')+slider('blur','模糊度',26,48,'px')+'</div>'+
 '<div class="tp-theme-outline-block" hidden><div class="tp-theme-control tp-theme-width-control"><div class="tp-theme-control-head"><label for="tpThemeDemo_thickness">邊框粗幼</label><output for="tpThemeDemo_thickness">1.0 px</output></div><div class="tp-theme-width-row"><span aria-hidden="true">0</span><div class="tp-theme-width-scale"><input class="tp-theme-slider" id="tpThemeDemo_thickness" type="range" min="0" max="5" step="0.5" value="1" data-demo-range="thickness" data-unit="px" style="--fill:20%"><span class="tp-theme-ticks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div><span aria-hidden="true">5</span></div></div></div>'+
 '<div class="tp-theme-actions"><button type="button" class="tp-theme-reset" id="tpThemeReset"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.5 6.2M3 4v7h7"/></svg><span>重設</span></button></div>'+
 '<div class="tp-theme-line"></div>'+
 '<div class="tp-theme-preview"><div class="tp-theme-preview-head"><b>即時預覽</b><span data-preview-style>玻璃風格</span></div>'+
 '<div class="tp-theme-mini-screen" data-preview-mode="glass">'+
 '<div class="tp-theme-mini-brand"><strong>Cheap.com</strong><small>札幌 · 今日</small></div>'+
 '<div class="tp-theme-mini-card tp-theme-mini-weather"><div class="tp-theme-mini-icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 18.5h10a4.5 4.5 0 0 0 0-9 6.5 6.5 0 0 0-12.3 1.9A3.6 3.6 0 0 0 7.5 18.5Z"/></svg></div><div class="tp-theme-mini-temp"><strong>−3°</strong><small>最高 0°　最低 −8°</small></div><span class="tp-theme-mini-place">札幌市</span></div>'+
 '<div class="tp-theme-mini-card tp-theme-mini-itinerary"><div class="tp-theme-mini-section"><strong>今日行程</strong><small>2027/01/09</small></div>'+
 '<div class="tp-theme-mini-stop"><time>09:30</time><i></i><span>新千歲機場</span></div>'+
 '<div class="tp-theme-mini-stop"><time>11:00</time><i></i><span>札幌站</span></div>'+
 '</div></div></div>'+
 '</div></section>';
}

document.addEventListener('click',event=>{
 const panel=event.target.closest('.tp-theme-panel');
 if(!panel)return;
 const choice=event.target.closest('.tp-theme-choice');
 if(choice){tpThemeChoice=choice.dataset.theme;tpThemeShade=50;tpThemeSave();tpThemeSyncShade(panel);queueMicrotask(tpThemeUpdatePreview);return;}
 const expand=event.target.closest('.tp-theme-expand');
 if(expand){const extra=panel.querySelector('.tp-theme-extra');extra.hidden=!extra.hidden;expand.setAttribute('aria-expanded',String(!extra.hidden));if(!extra.hidden)tpThemeSyncPanel(panel);return;}
 if(event.target.closest('[data-demo-switch]')){
  tpMaterial.mode=tpMaterial.mode==='glass'?'outline':'glass';
 }else if(event.target.closest('[data-demo-edge]')){
  tpMaterial.edge=event.target.closest('[data-demo-edge]').textContent;
 }else if(event.target.closest('#tpThemeReset')){
  tpThemeChoice='blue';tpThemeShade=50;tpMaterial=tpReadMaterial();
 }else return;
 tpThemeSave();tpThemeSyncPanel(panel);
});
function tpThemeSyncPanel(panel){
 const outline=tpMaterial.mode==='outline';
 panel.querySelector('#tpThemeDemoStyle').textContent=outline?'線框風格':'玻璃風格';
 panel.querySelectorAll('.tp-theme-outline-block').forEach(el=>el.hidden=!outline);
 panel.querySelector('.tp-theme-glass-block').hidden=outline;
 panel.querySelectorAll('[data-demo-edge]').forEach(b=>{
  const active=b.textContent===tpMaterial.edge;
  b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 });
 panel.querySelectorAll('[data-demo-range]').forEach(input=>{
  input.value=tpMaterial[input.dataset.demoRange];tpThemeSyncRange(input);
 });
 tpThemeSyncShade(panel);tpThemeUpdatePreview();
}
function tpThemeSyncShade(panel){const input=panel.querySelector('#tpThemeRange');const value=panel.querySelector('#tpThemeShadeValue');if(input){input.value=String(tpThemeShade);input.style.setProperty('--fill',tpThemeShade+'%');}if(value)value.textContent=tpThemeShade+'%';}
function tpThemeSyncRange(input){
 const panel=input.closest('.tp-theme-panel');
 const unit=input.dataset.unit||'%';
 const output=panel?.querySelector('output[for="'+input.id+'"]');
 if(output)output.textContent=(input.dataset.demoRange==='thickness'?Number(input.value).toFixed(1)+' ':input.value)+unit;
 const max=Number(input.max)||100;
 input.style.setProperty('--fill',String(Number(input.value)/max*100)+'%');
}
document.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='tpThemeRange'){
  tpThemeShade=Number(el.value);
  tpThemeSave();
  const panel=el.closest('.tp-theme-panel');
  const output=panel?.querySelector('#tpThemeShadeValue');if(output)output.textContent=tpThemeShade+'%';
  el.style.setProperty('--fill',tpThemeShade+'%');
  tpThemeUpdatePreview();
 }else if(el.matches('[data-demo-range]')){tpMaterial[el.dataset.demoRange]=Number(el.value);tpThemeSave();tpThemeSyncRange(el);tpThemeUpdatePreview();}
});
function tpThemeUpdatePreview(){
 const panel=document.querySelector('.tp-theme-panel');if(!panel)return;
 const scene=panel.querySelector('.tp-theme-mini-screen');if(!scene)return;
 const glass=tpMaterial.mode==='glass';
 scene.style.setProperty('--demo-bg','var(--tp-page)');
 scene.style.setProperty('--demo-ink','var(--tp-ink)');
 scene.style.setProperty('--demo-accent','var(--tp-accent)');
 scene.style.setProperty('--demo-surface',glass?'var(--cheap-glass)':'#ffffff');
 scene.style.setProperty('--demo-line',glass?'var(--cheap-edge)':'var(--material-line)');
 scene.style.setProperty('--demo-line-width',glass?'1px':'var(--material-width)');
 scene.style.setProperty('--demo-blur','var(--material-blur,26px)');
 scene.dataset.previewMode=glass?'glass':'outline';
 panel.querySelector('[data-preview-style]').textContent=glass?'玻璃風格':'線框風格';
}

tpThemeApply();
{const revision=tpHomeCdRevision||0;tpCdStore(false).then(raw=>{if((tpHomeCdRevision||0)===revision)tpHomeCdSet(tpCdNormalize(raw));}).catch(e=>{console.warn('Countdown settings load failed',e);if((tpHomeCdRevision||0)===revision)tpHomeCdSet(tpCdDefault());});}
setInterval(()=>{if(!document.hidden)tpHomeCdTick();},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tpHomeCdTick();});
window.addEventListener('pageshow',tpHomeCdTick);
window.addEventListener('pageshow',tpFlightAutoTick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tpFlightAutoTick();});
setInterval(tpFlightAutoTick,30000);
tpFlightAutoTick();
window.addEventListener('online',()=>{tpWeatherRetry=0;tpWeatherRefresh();resumeLocation();});
window.addEventListener('offline',tpWeatherPaint);
window.addEventListener('pageshow',tpWeatherRefresh);
document.addEventListener('visibilitychange',tpWeatherRefresh);
setInterval(tpWeatherRefresh,60000);
tpWeatherRefresh();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline shell',e));


;(()=>{
 const sync=()=>{document.querySelectorAll('.tp-time-svg-frame').forEach(svg=>{
 const host=svg.parentElement;if(!host||!host.clientWidth)return;
 const cs=getComputedStyle(host),w=svg.clientWidth,h=svg.clientHeight,t=parseFloat(cs.getPropertyValue('--material-width'))||1,r=parseFloat(cs.borderTopLeftRadius)||12;
 const rect=svg.firstElementChild;const inset=2+Math.max(t/2-parseFloat(cs.borderLeftWidth||0),0);
 for(const [k,v] of Object.entries({x:inset,y:inset,width:Math.max(0,w-2*inset),height:Math.max(0,h-2*inset),rx:Math.max(0,r-t/2)}))rect.setAttribute(k,v);
 });};
 const ro=new ResizeObserver(sync);const watch=()=>{document.querySelectorAll('.tp-time-svg-frame').forEach(el=>ro.observe(el));sync()};
 new MutationObserver(watch).observe(document.getElementById('screen'),{childList:true,subtree:true});
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['style','data-material','data-cheap-theme']});
 watch();
})();
