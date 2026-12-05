
(()=>{const ns='http://www.w3.org/2000/svg',sel='#screen .compact-weather,#screen .home-quick button,#screen .glass:not(.tp-flight-settings-card):not(.tp-home-cd-card),#screen .fxv6-card,#screen .receipt-list-item,#screen .saved-link-item';let pending=false;const tracked=new Set();
function paint(){pending=false;for(const el of tracked)if(!el.isConnected){ro.unobserve(el);tracked.delete(el)}for(const el of document.querySelectorAll(sel)){
 if(document.documentElement.dataset.material!=='outline'){el.classList.remove('tp-pixel-frame');continue}
 let svg=el.querySelector(':scope > .tp-pixel-frame-svg');if(!svg){svg=document.createElementNS(ns,'svg');svg.classList.add('tp-pixel-frame-svg');svg.setAttribute('aria-hidden','true');svg.append(document.createElementNS(ns,'rect'));el.prepend(svg);ro.observe(el);tracked.add(el)}
 el.classList.add('tp-pixel-frame');const b=el.getBoundingClientRect(),c=getComputedStyle(el);if(!b.width||!b.height)continue;
 const x=0,y=0,w=b.width,h=b.height,t=parseFloat(c.getPropertyValue('--material-width'))||1;
 Object.assign(svg.style,{left:(x-parseFloat(c.borderLeftWidth))+'px',top:(y-parseFloat(c.borderTopWidth))+'px',width:w+'px',height:h+'px'});
 svg.setAttribute('viewBox','0 0 '+w+' '+h);const rect=svg.firstElementChild;for(const [k,v] of Object.entries({x:t/2,y:t/2,width:Math.max(0,w-t),height:Math.max(0,h-t),rx:Math.max(0,parseFloat(c.borderTopLeftRadius)-t/2),fill:'white',stroke:c.getPropertyValue('--material-line').trim()||'#000','stroke-width':t}))rect.setAttribute(k,v);
 }}
 function schedule(){if(!pending){pending=true;requestAnimationFrame(paint)}}const ro=new ResizeObserver(schedule);const mo=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.tp-pixel-frame-svg')&& (r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&!n.classList.contains('tp-pixel-frame-svg')))))schedule()});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-material','data-cheap-theme','style']});mo.observe(document.getElementById('screen'),{childList:true,subtree:true});window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,{passive:true,capture:true});schedule();
})();
