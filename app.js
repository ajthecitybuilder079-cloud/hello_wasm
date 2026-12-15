import init, { Editor } from './pkg/card_core.js';

const canvas = document.querySelector('#canvas');
const status = document.querySelector('#status');
try {
  await init();
} catch (error) {
  status.textContent = 'Wasm 載入失敗：請以本機伺服器開啟此資料夾';
  console.error('Wasm 初始化失敗', error);
  throw error;
}
const editor = new Editor();
const ctx = canvas.getContext('2d');
const colors = [
  { name:'聖誕紅',hex:'#B83A3A' },{ name:'森林綠',hex:'#245C45' },{ name:'暖金',hex:'#D6A94F' },
  { name:'奶油白',hex:'#FFF4D6' },{ name:'深炭灰',hex:'#30343B' },{ name:'冰藍',hex:'#9CCFE0' }
];
// 索引與 Rust TEMPLATE 及原始 HTML originalElements 順序一致；外觀/繪圖資料留在 JS。
const shapes = [
  {type:'rect',w:800,h:600,locked:true,fixed:'#173D35'}, {type:'rect',w:752,h:552,stroke:true,lineWidth:3},
  {type:'circle',r:5}, {type:'triangle',w:220,h:190}, {type:'triangle',w:270,h:190},
  {type:'triangle',w:320,h:175}, {type:'rect',w:56,h:52,fixed:'#8D5638'}, {type:'star',r:24},
  {type:'circle',r:12}, {type:'circle',r:12}, {type:'circle',r:13}, {type:'circle',r:11},
  {type:'gift',w:110,h:105,ribbon:'#D6A94F'}, {type:'gift',w:90,h:82,ribbon:'#FFF4D6'},
  {type:'text',text:'MERRY',size:46}, {type:'text',text:'XMAS',size:54},
  {type:'text',text:'願你有溫暖的冬天',size:17}, {type:'text',text:'SEASON’S GREETINGS',size:16}
];
function rgba(hex) { return hex; }
function element(i) {
  const offset = drag?.i === i ? { x:drag.dx, y:drag.dy } : { x:0, y:0 };
  return { ...shapes[i], x:editor.x(i)+offset.x, y:editor.y(i)+offset.y, color:shapes[i].fixed || `#${editor.color(i).toString(16).padStart(6,'0')}` };
}
function bounds(e) {
  if(e.type==='text'){ctx.save();ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;const w=ctx.measureText(e.text).width;ctx.restore();return{x:e.x-w/2-5,y:e.y-e.size-5,w:w+10,h:e.size+12};}
  if(e.type==='circle'||e.type==='star')return{x:e.x-e.r-4,y:e.y-e.r-4,w:(e.r+4)*2,h:(e.r+4)*2};
  if(e.type==='triangle')return{x:e.x-e.w/2-3,y:e.y-3,w:e.w+6,h:e.h+6};
  return{x:e.x-3,y:e.y-3,w:e.w+6,h:e.h+6};
}
function draw(e) {
  ctx.save();ctx.fillStyle=e.color;ctx.strokeStyle=e.color;
  if(e.type==='rect'){if(e.stroke){ctx.lineWidth=e.lineWidth;ctx.strokeRect(e.x,e.y,e.w,e.h);}else ctx.fillRect(e.x,e.y,e.w,e.h);}
  else if(e.type==='triangle'){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+e.w,e.y+e.h);ctx.lineTo(e.x-e.w,e.y+e.h);ctx.closePath();ctx.fill();}
  else if(e.type==='circle'){ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();}
  else if(e.type==='star'){ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?e.r*.45:e.r,a=-Math.PI/2+i*Math.PI/5,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();}
  else if(e.type==='gift'){ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle=e.ribbon;ctx.fillRect(e.x+e.w*.43,e.y,e.w*.14,e.h);ctx.fillRect(e.x,e.y+e.h*.38,e.w,e.h*.14);ctx.beginPath();ctx.ellipse(e.x+e.w*.43,e.y-5,e.w*.17,9,-.35,0,Math.PI*2);ctx.ellipse(e.x+e.w*.57,e.y-5,e.w*.17,9,.35,0,Math.PI*2);ctx.fill();}
  else if(e.type==='text'){ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;ctx.fillText(e.text,e.x,e.y);}
  ctx.restore();
}
function render(showSelection=true){ctx.clearRect(0,0,800,600);for(let i=0;i<shapes.length;i++)if(editor.exists(i))draw(element(i));const s=editor.selected();if(showSelection&&s>=0&&editor.exists(s)){const b=bounds(element(s));ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#111';ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.setLineDash([]);ctx.fillStyle='#fff';ctx.fillRect(b.x+b.w-4,b.y+b.h-4,8,8);ctx.strokeRect(b.x+b.w-4,b.y+b.h-4,8,8);ctx.restore();}updatePalette();}
function updatePalette(){const s=editor.selected(),hex=s>=0?`#${editor.color(s).toString(16).padStart(6,'0')}`:'';document.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',String(hex===b.dataset.color)));}
function point(ev){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)*800/r.width,y:(ev.clientY-r.top)*600/r.height};}
function hit(x,y){for(let i=shapes.length-1;i>=0;i--){if(!editor.exists(i)||editor.locked(i))continue;const b=bounds(element(i));if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return i;}return -1;}
let drag=null;
canvas.addEventListener('pointerdown',ev=>{const p=point(ev),i=hit(p.x,p.y);editor.select(i);drag=i>=0?{i,x:p.x,y:p.y,dx:0,dy:0}:null;canvas.setPointerCapture(ev.pointerId);render();});
canvas.addEventListener('pointermove',ev=>{if(!drag)return;const p=point(ev);drag.dx=p.x-drag.x;drag.dy=p.y-drag.y;render();});
function finishDrag(ev){if(!drag)return;const p=point(ev);drag.dx=p.x-drag.x;drag.dy=p.y-drag.y;editor.select(drag.i);editor.move_by(Math.round(drag.dx),Math.round(drag.dy));drag=null;render();}
canvas.addEventListener('pointerup',finishDrag);
canvas.addEventListener('pointercancel',finishDrag);
function action(fn,message){if(fn())status.textContent=message;render();}
document.querySelector('#deleteBtn').onclick=()=>action(()=>editor.delete(),'已刪除');
document.querySelector('#cutBtn').onclick=()=>action(()=>editor.cut(),'已剪下');
document.querySelector('#copyBtn').onclick=()=>action(()=>editor.copy(),'已複製');
document.querySelector('#pasteBtn').onclick=()=>action(()=>editor.paste(),'已貼上');
document.querySelector('#resetBtn').onclick=()=>{editor.reset();status.textContent='模板已還原';render();};
document.querySelector('#exportBtn').onclick=()=>{render(false);const a=document.createElement('a');a.download='christmas-card.jpg';a.href=canvas.toDataURL('image/jpeg',.9);a.click();render();status.textContent='JPG 已匯出';};
const palette=document.querySelector('#palette');colors.forEach((c,i)=>{const b=document.createElement('button');b.className='swatch';b.title=`${c.name} ${c.hex}`;b.setAttribute('aria-label',c.name);b.dataset.color=c.hex;b.style.backgroundColor=c.hex;b.setAttribute('aria-pressed','false');b.onclick=()=>{if(editor.set_color(i)){status.textContent=`顏色：${c.name}`;render();}};palette.append(b);});
document.addEventListener('keydown',ev=>{const k=ev.key.toLowerCase(),mod=ev.ctrlKey||ev.metaKey;if(mod&&k==='c'){ev.preventDefault();action(()=>editor.copy(),'已複製');return;}if(mod&&k==='x'){ev.preventDefault();action(()=>editor.cut(),'已剪下');return;}if(mod&&k==='v'){ev.preventDefault();action(()=>editor.paste(),'已貼上');return;}if(k==='delete'||k==='backspace'){ev.preventDefault();action(()=>editor.delete(),'已刪除');return;}const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(d&&editor.selected()>=0){ev.preventDefault();const n=ev.shiftKey?10:1;editor.move_by(d[0]*n,d[1]*n);render();}});
render();
