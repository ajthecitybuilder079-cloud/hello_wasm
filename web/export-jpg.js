export async function download(svg){
  // Remove the interactive cover for the static completion image.
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
  doc.querySelector('.cover')?.remove();
  const source=new XMLSerializer().serializeToString(doc.documentElement);
  const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml;charset=utf-8'}));
  try{
    const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=600;
    canvas.getContext('2d').drawImage(img,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
    if(!blob)throw new Error('JPEG encoding failed');
    const file=URL.createObjectURL(blob),a=document.createElement('a');a.href=file;a.download='christmas-card.jpg';a.click();
    setTimeout(()=>URL.revokeObjectURL(file),30000);
  }finally{URL.revokeObjectURL(url);}
}
