import init, { Editor } from './pkg/card_core.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#canvas'), ctx = canvas.getContext('2d'), status = $('#status');
try { await init(); } catch (error) {
  status.textContent = 'Wasm 載入失敗，請透過本機網頁伺服器開啟。';
  console.error(error); throw error;
}
const editor = new Editor();
const colors = ['#B83A3A','#245C45','#D6A94F','#FFF4D6','#30343B','#9CCFE0'];
const shapes = [
  {type:'rect',w:800,h:600,fixed:'#173D35'}, {type:'rect',w:752,h:552,stroke:true,lineWidth:3},
  {type:'circle',r:5}, {type:'triangle',w:220,h:190}, {type:'triangle',w:270,h:190},
  {type:'triangle',w:320,h:175}, {type:'rect',w:56,h:52,fixed:'#8D5638'}, {type:'star',r:24},
  {type:'circle',r:12}, {type:'circle',r:12}, {type:'circle',r:13}, {type:'circle',r:11},
  {type:'gift',w:110,h:105,ribbon:'#D6A94F'}, {type:'gift',w:90,h:82,ribbon:'#FFF4D6'},
  {type:'text',size:46}, {type:'text',size:54}, {type:'text',size:17}, {type:'text',size:16}
];
let drag=null, resize=null, editing=-1, cancelEdit=false;
let snow=false, frame=0, lastTime, wind=0, gravity=32, particleScale=1;
const textInput = $('#canvasText');

function element(i) {
  const shape=shapes[editor.kind(i)];
  return {...shape, x:resize?.i===i?resize.x:editor.x(i)+(drag?.i===i?drag.dx:0),
    y:resize?.i===i?resize.y:editor.y(i)+(drag?.i===i?drag.dy:0), color:shape.fixed||`#${editor.color(i).toString(16).padStart(6,'0')}`,
    text:shape.type==='text'?(editing===i?textInput.value:editor.text(i)):'',
    scale:(resize?.i===i?resize.scale:editor.scale(i))/100};
}
function baseBounds(e) {
  if(e.type==='text'){ctx.save();ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;const w=ctx.measureText(e.text).width;ctx.restore();return{x:e.x-w/2-5,y:e.y-e.size-5,w:w+10,h:e.size+12};}
  if(e.type==='circle'||e.type==='star')return{x:e.x-e.r-4,y:e.y-e.r-4,w:(e.r+4)*2,h:(e.r+4)*2};
  if(e.type==='triangle')return{x:e.x-e.w-3,y:e.y-3,w:e.w*2+6,h:e.h+6};
  return{x:e.x-3,y:e.y-3,w:e.w+6,h:e.h+6};
}
function bounds(e){const b=baseBounds(e),s=e.scale;return{x:e.x+(b.x-e.x)*s,y:e.y+(b.y-e.y)*s,w:b.w*s,h:b.h*s};}
function corners(b){return [[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]];}
function draw(e) {
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.scale,e.scale);ctx.translate(-e.x,-e.y);
  ctx.fillStyle=e.color;ctx.strokeStyle=e.color;
  if(e.type==='rect'){if(e.stroke){ctx.lineWidth=e.lineWidth;ctx.strokeRect(e.x,e.y,e.w,e.h);}else ctx.fillRect(e.x,e.y,e.w,e.h);}
  else if(e.type==='triangle'){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+e.w,e.y+e.h);ctx.lineTo(e.x-e.w,e.y+e.h);ctx.closePath();ctx.fill();}
  else if(e.type==='circle'){ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();}
  else if(e.type==='star'){ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?e.r*.45:e.r,a=-Math.PI/2+i*Math.PI/5,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();}
  else if(e.type==='gift'){ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle=e.ribbon;ctx.fillRect(e.x+e.w*.43,e.y,e.w*.14,e.h);ctx.fillRect(e.x,e.y+e.h*.38,e.w,e.h*.14);ctx.beginPath();ctx.ellipse(e.x+e.w*.43,e.y-5,e.w*.17,9,-.35,0,Math.PI*2);ctx.ellipse(e.x+e.w*.57,e.y-5,e.w*.17,9,.35,0,Math.PI*2);ctx.fill();}
  else if(e.type==='text'){ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;ctx.fillText(e.text,e.x,e.y);}
  ctx.restore();
}
function drawParticles(){
  if(!snow)return;
  const p=editor.particle_data();ctx.save();ctx.globalAlpha=.72;
  for(let i=0,n=0;i<p.length;i+=5,n++){ctx.fillStyle=n%3===0?'#F2D78A':'#FFF8E8';ctx.beginPath();ctx.arc(p[i],p[i+1],p[i+4]*particleScale,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
function render(selection=true){
  ctx.clearRect(0,0,800,600);
  for(let i=0;i<100;i++)if(editor.exists(i))draw(element(i));
  drawParticles();
  const s=editor.selected();
  if(selection&&s>=0&&editor.exists(s)){
    const b=bounds(element(s));ctx.save();ctx.strokeStyle='#e7bd65';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.setLineDash([]);
    ctx.fillStyle='#fff4d6';for(const [x,y] of corners(b)){ctx.fillRect(x-4,y-4,8,8);ctx.strokeRect(x-4,y-4,8,8);}ctx.restore();
  }
  const [u,r,ed,c,d]=editor.stats();
  $('#stats').textContent=`步數：可復原 ${u} / 可重做 ${r}｜編輯：${ed} 次｜改色：${c} 次｜刪除：${d} 次`;
  $('#undoBtn').disabled=!u;$('#redoBtn').disabled=!r;
  $('#objectCount').textContent=`物件：${editor.count()} / 100`;
  document.querySelectorAll('.component-add').forEach(b=>b.disabled=editor.count()>=100);
  const sColor=s>=0?editor.color_index(s):-1;
  document.querySelectorAll('.swatch').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sColor)));
}
function point(ev){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)*800/r.width,y:(ev.clientY-r.top)*600/r.height};}
function hit(x,y){for(let i=99;i>=0;i--){if(!editor.exists(i)||editor.locked(i))continue;const b=bounds(element(i));if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return i;}return -1;}
function beginText(i){
  textInput.value=editor.text(i);editing=i;cancelEdit=false;const e=element(i),b=bounds(e);
  textInput.hidden=false;
  textInput.style.left=`${(b.x+b.w/2)/8}%`;textInput.style.top=`${(b.y+b.h)/6}%`;
  textInput.style.width=`${Math.min(85,Math.max(20,b.w/8))}%`;
  textInput.focus();textInput.select();
}
function endText(){
  if(editing<0)return;
  const i=editing,value=textInput.value;editing=-1;textInput.hidden=true;
  if(!cancelEdit&&editor.exists(i)){editor.select(i);editor.set_selected_text(value);}
  render();
}
textInput.addEventListener('blur',endText);
textInput.addEventListener('input',()=>render());
textInput.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter'||ev.key==='Escape'){ev.preventDefault();cancelEdit=ev.key==='Escape';textInput.blur();}});
canvas.addEventListener('pointerdown',ev=>{
  if(editing>=0)textInput.blur();
  canvas.focus();const p=point(ev),s=editor.selected();
  if(s>=0&&editor.exists(s)){
    const e=element(s),r=canvas.getBoundingClientRect(),tol=12*800/r.width;
    const pts=corners(bounds(e)),corner=pts.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<tol);
    if(corner>=0){
      const [ox,oy]=pts[3-corner];
      resize={i:s,scale:editor.scale(s),start:editor.scale(s),x:e.x,y:e.y,anchorX:e.x,anchorY:e.y,ox,oy,dist:Math.max(1,Math.hypot(p.x-ox,p.y-oy))};
      canvas.setPointerCapture(ev.pointerId);return;
    }
  }
  const i=hit(p.x,p.y);editor.select(i);
  drag=i>=0?{i,x:p.x,y:p.y,dx:0,dy:0}:null;
  canvas.setPointerCapture(ev.pointerId);render();
});
canvas.addEventListener('pointermove',ev=>{
  const p=point(ev);
  if(resize){
    resize.scale=Math.round(Math.max(25,Math.min(300,resize.start*Math.hypot(p.x-resize.ox,p.y-resize.oy)/resize.dist)));
    const factor=resize.scale/resize.start;
    resize.x=resize.ox+(resize.anchorX-resize.ox)*factor;resize.y=resize.oy+(resize.anchorY-resize.oy)*factor;render();
  }
  else if(drag){drag.dx=p.x-drag.x;drag.dy=p.y-drag.y;render();}
});
function finishPointer(ev){
  if(resize){editor.select(resize.i);editor.transform_selected(Math.round(resize.x),Math.round(resize.y),resize.scale);resize=null;render();return;}
  if(!drag)return;
  const p=point(ev),d=drag;drag=null;
  const dx=Math.round(p.x-d.x),dy=Math.round(p.y-d.y);
  editor.select(d.i);
  if(Math.hypot(dx,dy)>3)editor.move_by(dx,dy);
  else if(shapes[editor.kind(d.i)].type==='text'){render();beginText(d.i);return;}
  render();
}
canvas.addEventListener('pointerup',finishPointer);
canvas.addEventListener('pointercancel',()=>{drag=null;resize=null;render();});
function add(kind,x=400,y=280){
  const result=editor.add_component(kind,Math.round(x),Math.round(y),'MERRY XMAS');
  status.textContent=result>=0?'已新增元件':result===-1?'已達上限 100':'無法新增元件';
  render();
}
const names=['','外框','雪點','小樹冠','中樹冠','大樹冠','樹幹','星星','紅球','金球','藍球','紅球','紅禮物','藍禮物','大文字','標題','祝福文字','落款'];
function icon(kind){
  const shape=shapes[kind],c=kind===6?'#8D5638':colors[[0,2,3,1,1,1,0,2,0,2,5,0,0,5,3,2,3,2][kind]];
  let art='';
  if(shape.type==='triangle')art=`<path d="M24 3 L45 39 H3 Z" fill="${c}"/>`;
  else if(shape.type==='circle')art=`<circle cx="24" cy="21" r="14" fill="${c}"/>`;
  else if(shape.type==='star')art='<path d="M24 2 29 15 44 16 33 26 37 40 24 32 11 40 15 26 4 16 19 15Z" fill="#e7bd65"/>';
  else if(shape.type==='gift')art=`<rect x="7" y="12" width="34" height="28" rx="2" fill="${c}"/><path d="M24 9V40 M7 23H41" stroke="${shape.ribbon}" stroke-width="5"/><path d="M24 12 Q8 0 15 4 Q24 3 24 12 Q40 0 33 4 Q24 3 24 12" fill="none" stroke="${shape.ribbon}" stroke-width="2"/>`;
  else if(shape.type==='text')art='<text x="24" y="30" text-anchor="middle" font-family="Georgia,serif" font-size="25" fill="#fff4d6">Aa</text>';
  else art=`<rect x="6" y="8" width="36" height="26" rx="3" fill="${shape.stroke?'none':c}" stroke="${c}" stroke-width="3"/>`;
  return `<svg viewBox="0 0 48 42" aria-hidden="true">${art}</svg>`;
}
for(let kind=1;kind<shapes.length;kind++){
  const card=document.createElement('div');card.className='component';card.draggable=true;
  card.innerHTML=icon(kind)+`<span>${names[kind]}</span>`;
  const btn=document.createElement('button');btn.className='plus component-add';btn.textContent='+';btn.setAttribute('aria-label',`新增${names[kind]}`);btn.onclick=()=>add(kind,400+editor.count()%5*16,260+editor.count()%6*16);card.append(btn);
  card.addEventListener('dragstart',ev=>{ev.dataTransfer.setData('text/plain',String(kind));ev.dataTransfer.effectAllowed='copy';});
  $('#componentList').append(card);
}
canvas.addEventListener('dragover',ev=>ev.preventDefault());
canvas.addEventListener('drop',ev=>{ev.preventDefault();const kind=Number(ev.dataTransfer.getData('text/plain'));if(Number.isInteger(kind)&&kind>0&&kind<shapes.length){const p=point(ev);add(kind,p.x,p.y);}});
colors.forEach((color,i)=>{const b=document.createElement('button');b.className='swatch';b.style.background=color;b.title=color;b.setAttribute('aria-label',color);b.onclick=()=>{if(editor.set_color(i))render();};$('#palette').append(b);});
function animate(now){frame=0;if(!snow)return;const dt=lastTime===undefined?0:(now-lastTime)/1000;lastTime=now;editor.step_particles(dt,wind,gravity,800,600);render();frame=requestAnimationFrame(animate);}
function toggleSnow(){
  snow=!snow;$('#snowAdd').setAttribute('aria-pressed',String(snow));$('#snowAdd .plus').textContent=snow?'−':'+';
  $('#snowSettings').hidden=!snow;lastTime=undefined;
  editor.init_particles(snow?Number($('#particleCount').value):0,800,600,0xC0FFEE);
  if(snow&&!frame)frame=requestAnimationFrame(animate);
  if(!snow&&frame){cancelAnimationFrame(frame);frame=0;}
  status.textContent=snow?'已加入雪花效果':'已移除雪花效果';render();
}
$('#snowAdd').onclick=toggleSnow;
$('#particleCount').onchange=()=>{if(snow)editor.init_particles(Number($('#particleCount').value),800,600,0xC0FFEE);};
$('#wind').oninput=ev=>{wind=Number(ev.target.value);$('#windValue').value=wind;};
$('#gravity').oninput=ev=>{gravity=Number(ev.target.value);$('#gravityValue').value=gravity;};
$('#particleSize').oninput=ev=>{particleScale=Number(ev.target.value);editor.set_particle_scale(particleScale);$('#particleSizeValue').value=particleScale.toFixed(1)+'×';render();};
function action(fn,message){if(fn())status.textContent=message;render();}
$('#undoBtn').onclick=()=>action(()=>editor.undo(),'已復原');
$('#redoBtn').onclick=()=>action(()=>editor.redo(),'已重做');
$('#exportBtn').onclick=()=>{
  if(editing>=0)textInput.blur();
  render(false);const a=document.createElement('a');a.download='christmas-card.jpg';a.href=canvas.toDataURL('image/jpeg',.9);a.click();render();
  const button=$('#exportBtn');button.classList.remove('exported');void button.offsetWidth;button.classList.add('exported');
  const g=$('#greeting');g.classList.remove('show');void g.offsetWidth;g.classList.add('show');
  status.textContent='JPG 已匯出';
};
document.addEventListener('keydown',ev=>{
  if(ev.target.matches('input,textarea,select,[contenteditable="true"]'))return;
  const k=ev.key.toLowerCase(),mod=ev.ctrlKey||ev.metaKey;
  if(mod&&k==='z'){ev.preventDefault();action(()=>ev.shiftKey?editor.redo():editor.undo(),ev.shiftKey?'已重做':'已復原');return;}
  if(mod&&k==='y'){ev.preventDefault();action(()=>editor.redo(),'已重做');return;}
  if(mod&&['x','c','v'].includes(k)){ev.preventDefault();action(()=>k==='x'?editor.cut():k==='c'?editor.copy():editor.paste(),k==='x'?'已剪下':k==='c'?'已複製':'已貼上');return;}
  if(ev.altKey&&k==='r'){ev.preventDefault();editor.reset();status.textContent='模板已還原';render();return;}
  if(k==='delete'||k==='backspace'){ev.preventDefault();action(()=>editor.delete(),'已刪除');return;}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];
  if(d&&editor.selected()>=0){ev.preventDefault();const n=ev.shiftKey?10:1;editor.move_by(d[0]*n,d[1]*n);render();}
});
render();
