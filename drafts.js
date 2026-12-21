const KEY='christmasStudioDraftsV1';
const size=value=>new Blob([JSON.stringify(value)]).size;
export function list(){
  try{return JSON.parse(sessionStorage.getItem(KEY)||'[]');}catch{return [];}
}
export function save(mode,data,thumbnail,name,id){
  const all=list(),existing=all.findIndex(d=>d.id===id);
  const draft={version:1,id:existing>=0?id:crypto.randomUUID(),mode,data,thumbnail,name,updatedAt:Date.now()};
  if(existing>=0)all[existing]=draft;else all.push(draft);
  if(all.length>5)throw new Error('已達 5 件上限，請先刪除作品。');
  if(size(draft)>1024*1024)throw new Error('單件作品超過 1 MB，請縮減圖片。');
  if(size(all)>3*1024*1024)throw new Error('暫存總量超過 3 MB，請先刪除作品。');
  try{sessionStorage.setItem(KEY,JSON.stringify(all));}
  catch{throw new Error('瀏覽器暫存空間不足，請先刪除作品。');}
  return draft.id;
}
export function remove(id){sessionStorage.setItem(KEY,JSON.stringify(list().filter(d=>d.id!==id)));}
export function clear(){sessionStorage.removeItem(KEY);}
export function current(mode){
  const id=new URL(location.href).searchParams.get('draft');
  return list().find(d=>d.id===id&&d.mode===mode&&d.version===1);
}
export function identify(id){
  const url=new URL(location.href);url.searchParams.set('draft',id);history.replaceState(null,'',url);
}
export function previewCanvas(canvas){
  const thumb=document.createElement('canvas');thumb.width=160;thumb.height=120;
  thumb.getContext('2d').drawImage(canvas,0,0,160,120);return thumb.toDataURL('image/jpeg',.75);
}
export async function previewSvg(svg){
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml');doc.querySelector('.cover')?.remove();
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc.documentElement)],{type:'image/svg+xml'}));
  try{
    const img=new Image();img.src=url;await img.decode();
    const c=document.createElement('canvas');c.width=160;c.height=120;c.getContext('2d').drawImage(img,0,0,160,120);
    return c.toDataURL('image/jpeg',.75);
  }finally{URL.revokeObjectURL(url);}
}
