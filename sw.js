/* Cheap.com: cache only the local app shell and existing home-screen icon. */
'use strict';
const BASE=new URL(self.registration.scope);
const PREFIX='cheapcom-shell:'+BASE.href+':';
const CACHE=PREFIX+'v1';
const APP=new URL('index.html',BASE).href;
const ICON=new URL('apple-touch-icon.png',BASE).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([new Request(APP,{cache:'reload'}),new Request(ICON,{cache:'reload'})]);
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
function isApp(url){return url.origin===BASE.origin&&(url.pathname===BASE.pathname||url.pathname===new URL(APP).pathname);}
async function appNavigation(request){
 const cache=await caches.open(CACHE);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(request,{signal:controller.signal});
  if(response.ok&&isApp(new URL(response.url||request.url))&&/text\/html/i.test(response.headers.get('content-type')||'')){
   try{await cache.put(APP,response.clone());}catch{}
   return response;
  }
  if(response.status<500)return response;
  return (await cache.match(APP))||response;
 }catch{
  return (await cache.match(APP))||new Response('Cheap.com 尚未完成離線準備，請連線後重新開啟。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 }finally{clearTimeout(timer);}
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(request.mode==='navigate'&&isApp(url)){
  event.respondWith(appNavigation(request));return;
 }
 if(url.href===ICON){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(ICON);
   if(cached)return cached;
   const response=await fetch(request);
   if(response.ok){try{await cache.put(ICON,response.clone());}catch{}}
   return response;
  })());
 }
 // Never cache external maps, API requests or private user data here.
});
