import {list,remove,clear} from './drafts.js';
const root=document.querySelector('#draftList');
function render(){
  const drafts=list();document.querySelector('#draftCount').textContent=drafts.length;
  document.querySelector('#clearDrafts').disabled=!drafts.length;root.replaceChildren();
  if(!drafts.length){root.textContent='尚無暫存作品';return;}
  for(const d of drafts){
    const row=document.createElement('div');row.className='draft-row';
    const img=document.createElement('img');img.src=d.thumbnail;img.alt='作品預覽';
    const title=document.createElement('strong');title.textContent=d.name+' · '+(d.mode==='image'?'圖片版':'網頁版');
    const open=document.createElement('a');open.textContent='繼續編輯';
    open.href=(d.mode==='image'?'./image-editor.html':'./web-editor.html')+'?draft='+encodeURIComponent(d.id);
    const del=document.createElement('button');del.textContent='刪除';del.onclick=()=>{remove(d.id);render();};
    row.append(img,title,open,del);root.append(row);
  }
}
document.querySelector('#clearDrafts').onclick=()=>{if(confirm('清空所有暫存作品？')){clear();render();}};
window.addEventListener('pageshow',render);render();
