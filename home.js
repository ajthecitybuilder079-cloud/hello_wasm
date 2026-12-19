document.querySelectorAll('.mode-card').forEach(link=>{
  link.addEventListener('click',event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const mode=link.getAttribute('href').includes('web-editor')?'web':'image';
    try{sessionStorage.setItem('studioTransition',JSON.stringify({mode,at:Date.now()}));}catch{}
    // Follow the link immediately. The destination opens the doors when ready.
  });
});
