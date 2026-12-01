/* Retirement worker for the reverted 2026-12-01 offline release.
 * No fetch interception. Only remove caches owned by this app's former worker.
 * Keep this URL reachable so previously registered clients can uninstall safely.
 */
'use strict';
const PREFIX='cheapcom-shell:'+new URL(self.registration.scope).href+':';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  try{
   for(const key of await caches.keys())if(key.startsWith(PREFIX))await caches.delete(key);
  }finally{
   await self.registration.unregister();
  }
 })());
});
