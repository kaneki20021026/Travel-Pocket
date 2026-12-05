
/* Detect actual iOS Home Screen launch even when WebKit misreports display-mode. */
try{
  if(navigator.standalone===true ||
     window.matchMedia('(display-mode: standalone)').matches ||
     window.matchMedia('(display-mode: fullscreen)').matches){
    document.documentElement.classList.add('tp-home-screen');
  }
}catch(_){}
