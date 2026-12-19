// Run in the destination's head before the editor is painted.
(() => {
  const mode=location.pathname.endsWith('/web-editor.html')?'web':'image';
  try{
    const raw=sessionStorage.getItem('studioTransition');
    sessionStorage.removeItem('studioTransition');
    const entry=raw?JSON.parse(raw):null;
    if(entry?.mode===mode && Date.now()-entry.at<15000 &&
       !matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.documentElement.classList.add('entry-closed','entry-'+mode);
    }
  }catch{}
  let opened=false;
  window.openStudioDoors=()=>{
    if(opened)return;opened=true;
    const root=document.documentElement;
    if(!root.classList.contains('entry-closed'))return;
    // Paint closed doors first, then reveal the initialized editor.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      root.classList.add('entry-opening');
      setTimeout(()=>root.classList.remove('entry-closed','entry-opening','entry-image','entry-web'),1050);
    }));
  };
  // Never leave the editor inaccessible if initialization fails or stalls.
  setTimeout(()=>window.openStudioDoors(),15000);
  window.addEventListener('pageshow',event=>{
    if(event.persisted)document.documentElement.classList.remove('entry-closed','entry-opening','entry-image','entry-web');
  });
})();
