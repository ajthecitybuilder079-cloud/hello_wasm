import init, { Editor } from './pkg/card_core.js';
import {components,templates,shared} from './templates.js';
import {vector,vectorSizes} from './vectors.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#canvas'), ctx = canvas.getContext('2d'), status = $('#status');
try { await init(); } catch (error) {
  status.textContent = 'Wasm 載入失敗，請透過本機網頁伺服器開啟。';
  console.error(error); throw error;
}
const editor = new Editor();
const colors = ['#B83A3A','#245C45','#D6A94F','#FFF4D6','#30343B','#9CCFE0'];
const shapes = [
  {type:'rect',w:800,h:600}, {type:'rect',w:752,h:552,stroke:true,lineWidth:3},
  {type:'circle',r:5}, {type:'triangle',w:220,h:190}, {type:'triangle',w:270,h:190},
  {type:'triangle',w:320,h:175}, {type:'rect',w:56,h:52}, {type:'star',r:24},
  {type:'circle',r:12}, {type:'circle',r:12}, {type:'circle',r:13}, {type:'circle',r:11},
  {type:'gift',w:110,h:105,ribbon:'#D6A94F'}, {type:'gift',w:90,h:82,ribbon:'#FFF4D6'},
  {type:'text',size:46}, {type:'text',size:54}, {type:'text',size:17}, {type:'text',size:16}
];
shapes[19]={type:'text',size:24};
for(const [kind,[w,h]] of Object.entries(vectorSizes))shapes[kind]={type:'vector',w,h};
let activeTemplate=0;
function loadTemplate(index){
  const t=templates[index];if(!t)return;
  editor.begin_template();
  for(const p of t.items)editor.template_item(p.kind,p.x,p.y,p.color,p.scale,p.text,p.locked);
  editor.finish_template();activeTemplate=index;
  document.querySelectorAll('.template-choice').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  $('#templateBtn').textContent='模板 · '+t.name;
  buildLibrary();render();
}
let drag=null, resize=null, rotationDrag=null, editing=-1, cancelEdit=false;
let snow=false, frame=0, lastTime, wind=0, gravity=32, particleScale=1;
const textInput = $('#canvasText');
const images=new Map();let nextImageId=1, previewColor=null;
let bgPreview=null;
function rgbHex(n){return '#'+n.toString(16).padStart(6,'0');}

function element(i) {
  const kind=editor.kind(i), asset=kind===18?images.get(editor.image_id(i)):null;
  const shape=kind===18?{type:'image',w:asset?.w||100,h:asset?.h||100,asset}:shapes[kind];
  return {...shape, kind, x:resize?.i===i?resize.x:editor.x(i)+(drag?.i===i?drag.dx:0),
    y:resize?.i===i?resize.y:editor.y(i)+(drag?.i===i?drag.dy:0), color:(i===0&&bgPreview)||shape.fixed||(previewColor?.i===i?previewColor.hex:rgbHex(editor.color(i))),
    text:shape.type==='text'?(editing===i?textInput.value:editor.text(i)):'',
    scale:(resize?.i===i?resize.scale:editor.scale(i))/100,
    rotation:rotationDrag?.i===i?rotationDrag.angle:editor.rotation(i)};
}
function baseBounds(e) {
  if(e.type==='text'){ctx.save();ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;const w=ctx.measureText(e.text).width;ctx.restore();return{x:e.x-w/2-5,y:e.y-e.size-5,w:w+10,h:e.size+12};}
  if(e.type==='circle'||e.type==='star')return{x:e.x-e.r-4,y:e.y-e.r-4,w:(e.r+4)*2,h:(e.r+4)*2};
  if(e.type==='triangle')return{x:e.x-e.w-3,y:e.y-3,w:e.w*2+6,h:e.h+6};
  return{x:e.x-3,y:e.y-3,w:e.w+6,h:e.h+6};
}
function bounds(e){const b=baseBounds(e),s=e.scale;return{x:e.x+(b.x-e.x)*s,y:e.y+(b.y-e.y)*s,w:b.w*s,h:b.h*s};}
function corners(b){return [[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]];}
function center(b){return [b.x+b.w/2,b.y+b.h/2];}
function turn(x,y,cx,cy,degrees){
  const a=degrees*Math.PI/180,dx=x-cx,dy=y-cy;
  return [cx+dx*Math.cos(a)-dy*Math.sin(a),cy+dx*Math.sin(a)+dy*Math.cos(a)];
}
function handles(e){
  const b=bounds(e),[cx,cy]=center(b),angle=e.rotation||0;
  return {b,cx,cy,pts:corners(b).map(([x,y])=>turn(x,y,cx,cy,angle)),
    top:turn(cx,b.y,cx,cy,angle),knob:turn(cx,b.y-28,cx,cy,angle)};
}
function draw(e, target=ctx) {
  const ctx=target;
  ctx.save();
  if(e.rotation){const [cx,cy]=center(bounds(e));ctx.translate(cx,cy);ctx.rotate(e.rotation*Math.PI/180);ctx.translate(-cx,-cy);}
  ctx.translate(e.x,e.y);ctx.scale(e.scale,e.scale);ctx.translate(-e.x,-e.y);
  ctx.fillStyle=e.color;ctx.strokeStyle=e.color;
  if(e.type==='rect'){if(e.stroke){ctx.lineWidth=e.lineWidth;ctx.strokeRect(e.x,e.y,e.w,e.h);}else ctx.fillRect(e.x,e.y,e.w,e.h);}
  else if(e.type==='triangle'){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+e.w,e.y+e.h);ctx.lineTo(e.x-e.w,e.y+e.h);ctx.closePath();ctx.fill();}
  else if(e.type==='circle'){ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();}
  else if(e.type==='star'){ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?e.r*.45:e.r,a=-Math.PI/2+i*Math.PI/5,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();}
  else if(e.type==='gift'){ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle=e.ribbon;ctx.fillRect(e.x+e.w*.43,e.y,e.w*.14,e.h);ctx.fillRect(e.x,e.y+e.h*.38,e.w,e.h*.14);ctx.beginPath();ctx.ellipse(e.x+e.w*.43,e.y-5,e.w*.17,9,-.35,0,Math.PI*2);ctx.ellipse(e.x+e.w*.57,e.y-5,e.w*.17,9,.35,0,Math.PI*2);ctx.fill();}
  else if(e.type==='vector'){vector(ctx,e.kind,e.x,e.y,e.w,e.h,e.color);}
  else if(e.type==='image'&&e.asset){ctx.drawImage(e.asset.img,e.x,e.y,e.w,e.h);}
  else if(e.type==='text'){ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=`bold ${e.size}px Georgia, 'Times New Roman', serif`;ctx.fillText(e.text,e.x,e.y);}
  ctx.restore();
}
function drawParticles(){
  if(!snow)return;
  const p=editor.particle_data();ctx.save();ctx.globalAlpha=.72;
  for(let i=0,n=0;i<p.length;i+=5,n++){ctx.fillStyle=n%3===0?'#F2D78A':'#FFF8E8';ctx.beginPath();ctx.arc(p[i],p[i+1],p[i+4]*particleScale,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
function render(selection=true, particles=true){
  if(bgPreview===null){
    const hex=rgbHex(editor.color(0));
    if(document.activeElement!==$('#bgHex'))$('#bgHex').value=hex.toUpperCase();
    if(document.activeElement!==$('#bgPicker'))$('#bgPicker').value=hex;
  }
  ctx.clearRect(0,0,800,600);
  for(let i=0;i<100;i++)if(editor.exists(i))draw(element(i));
  if(particles)drawParticles();
  const s=editor.selected();
  if(selection&&s>=0&&editor.exists(s)){
    const h=handles(element(s));ctx.save();ctx.strokeStyle='#e7bd65';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
    ctx.beginPath();for(const [n,j] of [0,1,3,2].entries()){const [x,y]=h.pts[j];n?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#fff4d6';for(const [x,y] of h.pts){ctx.fillRect(x-4,y-4,8,8);ctx.strokeRect(x-4,y-4,8,8);}
    ctx.beginPath();ctx.moveTo(...h.top);ctx.lineTo(...h.knob);ctx.stroke();
    ctx.beginPath();ctx.arc(...h.knob,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
  const [u,r]=editor.stats();
  $('#undoBtn').disabled=!u;$('#redoBtn').disabled=!r;
  $('#objectCount').textContent=`物件：${editor.count()} / 100`;
  $('#uploadBtn').title='選擇本機圖片（最大 10 MB）';
  document.querySelectorAll('.component-add').forEach(b=>b.disabled=editor.count()>=100);
  const sColor=s>=0?editor.color_index(s):-1;
  document.querySelectorAll('.swatch').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sColor)));
}
const bgPicker=$('#bgPicker'),bgHex=$('#bgHex');
function previewBackground(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))return;
  bgPreview=hex;render();
}
function commitBackground(hex){
  if(/^#[0-9a-f]{6}$/i.test(hex))editor.set_background(parseInt(hex.slice(1),16));
  bgPreview=null;render();
}
bgPicker.oninput=()=>{bgHex.value=bgPicker.value.toUpperCase();previewBackground(bgPicker.value);};
bgPicker.onchange=()=>commitBackground(bgPicker.value);
bgHex.oninput=()=>previewBackground(bgHex.value);
bgHex.onchange=()=>commitBackground(bgHex.value);
bgHex.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();bgHex.blur();}};
function point(ev){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)*800/r.width,y:(ev.clientY-r.top)*600/r.height};}
function hit(x,y){for(let i=99;i>=0;i--){if(!editor.exists(i)||editor.locked(i))continue;const e=element(i),b=bounds(e),[cx,cy]=center(b),[lx,ly]=turn(x,y,cx,cy,-e.rotation);if(lx>=b.x&&lx<=b.x+b.w&&ly>=b.y&&ly<=b.y+b.h)return i;}return -1;}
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
    const h=handles(e);
    if(Math.hypot(p.x-h.knob[0],p.y-h.knob[1])<tol){
      rotationDrag={i:s,cx:h.cx,cy:h.cy,start:e.rotation,angle:e.rotation,
        initial:Math.atan2(p.y-h.cy,p.x-h.cx)};
      canvas.setPointerCapture(ev.pointerId);return;
    }
    const pts=h.pts,corner=pts.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<tol);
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
  if(rotationDrag){
    const r=rotationDrag,delta=(Math.atan2(p.y-r.cy,p.x-r.cx)-r.initial)*180/Math.PI;
    const angle=r.start+delta;r.angle=Math.round(ev.shiftKey?Math.round(angle/15)*15:angle);render();
  } else if(resize){
    resize.scale=Math.round(Math.max(25,Math.min(300,resize.start*Math.hypot(p.x-resize.ox,p.y-resize.oy)/resize.dist)));
    const factor=resize.scale/resize.start;
    resize.x=resize.ox+(resize.anchorX-resize.ox)*factor;resize.y=resize.oy+(resize.anchorY-resize.oy)*factor;render();
  }
  else if(drag){drag.dx=p.x-drag.x;drag.dy=p.y-drag.y;render();}
});
function finishPointer(ev){
  if(rotationDrag){const r=rotationDrag;rotationDrag=null;editor.select(r.i);editor.rotate_selected(r.angle);render();return;}
  if(resize){editor.select(resize.i);editor.transform_selected(Math.round(resize.x),Math.round(resize.y),resize.scale);resize=null;render();return;}
  if(!drag)return;
  const p=point(ev),d=drag;drag=null;
  const dx=Math.round(p.x-d.x),dy=Math.round(p.y-d.y);
  editor.select(d.i);
  if(Math.hypot(dx,dy)>3)editor.move_by(dx,dy);
  else if(shapes[editor.kind(d.i)]?.type==='text'){render();beginText(d.i);return;}
  render();
}
canvas.addEventListener('pointerup',finishPointer);
canvas.addEventListener('pointercancel',()=>{drag=null;resize=null;rotationDrag=null;render();});
function add(kind,x=400,y=280){
  const c=components[kind];if(!c)return;
  const result=editor.add_design(kind,Math.round(x),Math.round(y),c[1],kind===19||kind>=14&&kind<=17?'MERRY XMAS':'');
  status.textContent=result>=0?'已新增元件':'已達上限 100';render();
}
function addPicture(id,x=400,y=300){
  const asset=images.get(id);if(!asset)return;
  const result=editor.add_image(id,Math.round(x-asset.w/2),Math.round(y-asset.h/2));
  status.textContent=result>=0?'已新增圖片':'已達上限 100';render();
}
function icon(kind){
  const c=document.createElement('canvas');c.width=80;c.height=64;
  const g=c.getContext('2d'),s=shapes[kind],color=rgbHex(components[kind][1]);
  if(s.type==='vector')vector(g,kind,10,4,60,56,color);
  else if(s.type==='text'){g.fillStyle='#fff4d6';g.font='bold 32px Georgia';g.textAlign='center';g.fillText('Aa',40,43);}
  else if(s.type==='triangle'){g.fillStyle=color;g.beginPath();g.moveTo(40,5);g.lineTo(73,58);g.lineTo(7,58);g.fill();}
  else if(s.type==='circle'||s.type==='star'){g.fillStyle=color;g.font='42px Georgia';g.textAlign='center';g.fillText(s.type==='star'?'★':'●',40,48);}
  else {g.fillStyle=color;g.fillRect(12,16,56,36);if(s.type==='gift'){g.fillStyle='#D6A94F';g.fillRect(36,16,8,36);g.fillRect(12,30,56,6);}}
  return c;
}
function cardFor(kind){
  const card=document.createElement('div');card.className='component';card.draggable=true;
  card.append(icon(kind),document.createTextNode(components[kind][0]));
  const btn=document.createElement('button');btn.className='plus component-add';btn.textContent='+';
  btn.setAttribute('aria-label','新增'+components[kind][0]);btn.onclick=()=>add(kind,360+editor.count()%5*12,250+editor.count()%5*12);card.append(btn);
  card.ondragstart=ev=>{ev.dataTransfer.setData('application/x-card-kind',String(kind));ev.dataTransfer.effectAllowed='copy';};return card;
}
function buildLibrary(){
  const root=$('#componentList');root.replaceChildren();
  const group=(title,open=false)=>{const d=document.createElement('details');d.open=open;const s=document.createElement('summary');s.textContent=title;d.append(s);root.append(d);const grid=document.createElement('div');grid.className='component-grid';d.append(grid);return grid;};
  const own=templates[activeTemplate].library;
  const current=group(templates[activeTemplate].name,true);own.forEach(k=>current.append(cardFor(k)));
  const common=group('共用元件');shared.forEach(k=>common.append(cardFor(k)));
  const other=document.createElement('details');other.innerHTML='<summary>其他模板</summary>';root.append(other);
  templates.forEach((t,i)=>{if(i===activeTemplate)return;const d=document.createElement('details');const s=document.createElement('summary');s.textContent=t.name;d.append(s);const grid=document.createElement('div');grid.className='component-grid';t.library.forEach(k=>grid.append(cardFor(k)));d.append(grid);other.append(d);});
  const mine=group('我的圖片');
  for(const [id,asset] of images){
    const card=document.createElement('div');card.className='component';card.draggable=true;
    const img=document.createElement('img');img.src=asset.thumb;img.alt=asset.name;card.append(img,document.createTextNode(asset.name));
    const btn=document.createElement('button');btn.className='plus component-add';btn.textContent='+';btn.setAttribute('aria-label','新增 '+asset.name);btn.onclick=()=>addPicture(id);card.append(btn);
    card.ondragstart=ev=>{ev.dataTransfer.setData('application/x-card-image',String(id));ev.dataTransfer.effectAllowed='copy';};mine.append(card);
  }
  if(!images.size)mine.textContent='尚未上傳圖片';
}
canvas.addEventListener('dragover',ev=>ev.preventDefault());
canvas.addEventListener('drop',ev=>{
  ev.preventDefault();const p=point(ev),kind=Number(ev.dataTransfer.getData('application/x-card-kind')),id=Number(ev.dataTransfer.getData('application/x-card-image'));
  if(kind) add(kind,p.x,p.y);else if(id)addPicture(id,p.x,p.y);
});
const choices=$('#templateChoices');
templates.forEach((t,i)=>{
  const b=document.createElement('button');b.className='template-choice';
  const thumb=document.createElement('canvas');thumb.width=160;thumb.height=120;
  const g=thumb.getContext('2d');g.scale(.2,.2);
  for(const p of t.items)draw({...shapes[p.kind],kind:p.kind,x:p.x,y:p.y,color:rgbHex(p.color),scale:p.scale/100,text:p.text},g);
  b.append(thumb,document.createTextNode(t.name));
  b.setAttribute('aria-pressed','false');b.onclick=()=>{
    if(i!==activeTemplate){
      if((editor.stats()[0]||editor.stats()[1])&&!confirm('切換模板會清除目前畫布與復原紀錄，是否繼續？'))return;
      loadTemplate(i);
    }
    $('#templatePanel').hidden=true;$('#templateBtn').setAttribute('aria-expanded','false');
  };choices.append(b);
});
$('#templateBtn').onclick=()=>{const panel=$('#templatePanel');panel.hidden=!panel.hidden;$('#templateBtn').setAttribute('aria-expanded',String(!panel.hidden));};
colors.forEach((color,i)=>{const b=document.createElement('button');b.className='swatch';b.style.background=color;b.title=color;b.setAttribute('aria-label',color);b.onclick=()=>{if(editor.set_color(i))render();};$('#palette').append(b);});

// Preview locally, then commit one snapshot on change.
['#B83A3A','#245C45','#D6A94F'].forEach((hex,slot)=>{
  const wrap=document.createElement('span');wrap.className='custom-slot';
  const picker=document.createElement('input');picker.type='color';picker.value=hex;picker.setAttribute('aria-label',`自訂色 ${slot+1}`);
  const field=document.createElement('input');field.type='text';field.value=hex;field.maxLength=7;field.pattern='#[0-9a-fA-F]{6}';field.setAttribute('aria-label',`自訂色 ${slot+1} HEX`);
  function preview(value){const i=editor.selected();if(i>=0&&editor.kind(i)!==18){previewColor={i,hex:value};render();}}
  function apply(value){if(!/^#[0-9a-f]{6}$/i.test(value))return;picker.value=value;field.value=value.toUpperCase();const i=editor.selected();previewColor=null;if(i>=0&&editor.kind(i)!==18)editor.set_rgb(parseInt(value.slice(1),16));render();}
  picker.oninput=()=>{field.value=picker.value.toUpperCase();preview(picker.value);};
  picker.onchange=()=>apply(picker.value);
  field.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(field.value))preview(field.value);};
  field.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(field.value))apply(field.value);else{previewColor=null;field.value=picker.value.toUpperCase();render();}};
  field.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();field.blur();}};
  wrap.append(picker,field);$('#customColors').append(wrap);
});
$('#resetBtn').onclick=()=>{editor.reset();status.textContent='模板已還原';render();};
$('#uploadBtn').onclick=()=>$('#imageFile').click();
$('#imageFile').onchange=async ev=>{
  const file=ev.target.files[0];ev.target.value='';if(!file)return;
  if(!['image/png','image/jpeg','image/webp','image/gif','image/avif'].includes(file.type)||file.size>10*1024*1024){status.textContent='請選擇 10 MB 以下的支援圖片';alert(status.textContent);return;}
  const url=URL.createObjectURL(file),img=new Image();
  try {
    img.src=url;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw new Error('無效圖片');
    const id=nextImageId++,ratio=Math.min(1,240/img.naturalWidth,180/img.naturalHeight);
    const thumb=document.createElement('canvas');thumb.width=96;thumb.height=Math.max(1,Math.round(96*img.naturalHeight/img.naturalWidth));
    if(thumb.height>96){thumb.height=96;thumb.width=Math.max(1,Math.round(96*img.naturalWidth/img.naturalHeight));}
    thumb.getContext('2d').drawImage(img,0,0,thumb.width,thumb.height);
    // ImageBitmap remains usable after the temporary URL is released.
    const bitmap=await createImageBitmap(img);
    const asset={img:bitmap,name:file.name,thumb:thumb.toDataURL(),w:img.naturalWidth*ratio,h:img.naturalHeight*ratio};
    images.set(id,asset);buildLibrary();render();status.textContent='已加入我的圖片';
  }catch(error){status.textContent='圖片載入失敗';alert(status.textContent);console.error(error);}
  finally{URL.revokeObjectURL(url);}
};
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
function celebrate(){
  const button=$('#exportBtn');button.classList.remove('exported');void button.offsetWidth;button.classList.add('exported');
  const g=$('#greeting');g.classList.remove('show');void g.offsetWidth;g.classList.add('show');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const source=canvas.getBoundingClientRect(),dest=button.getBoundingClientRect();
  const gift=document.createElement('div');gift.className='flying-gift';gift.setAttribute('aria-hidden','true');
  const box=document.createElement('span');box.textContent='🎁';gift.append(box);
  // Mobile uses only the gift icon to avoid copying the canvas.
  if(matchMedia('(min-width: 851px)').matches){
    const card=document.createElement('canvas');card.width=160;card.height=120;
    render(false,false);card.getContext('2d').drawImage(canvas,0,0,160,120);render();
    card.className='gift-card';gift.append(card);
  }
  const x=source.left+source.width/2,y=source.top+source.height/2;
  gift.style.left=x+'px';gift.style.top=y+'px';document.body.append(gift);
  const dx=dest.left+dest.width/2-x,dy=dest.top+dest.height/2-y;
  const animation=gift.animate([
    {transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:0},
    {transform:'translate(-50%,-50%) scale(1.08)',opacity:1,offset:.35},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.25)`,opacity:0,offset:1}
  ],{duration:950,easing:'ease-in-out'});
  animation.finished.then(()=>gift.remove(),()=>gift.remove());
}
$('#exportBtn').onclick=()=>{
  const menu=$('#exportMenu');menu.hidden=!menu.hidden;$('#exportBtn').setAttribute('aria-expanded',String(!menu.hidden));
};
function closeExport(){ $('#exportMenu').hidden=true;$('#exportBtn').setAttribute('aria-expanded','false'); }
document.addEventListener('click',ev=>{if(!ev.target.closest('.export-wrap'))closeExport();});
$('#jpgBtn').onclick=()=>{
  closeExport();
  if(editing>=0)textInput.blur();
  render(false);const a=document.createElement('a');a.download='christmas-card.jpg';a.href=canvas.toDataURL('image/jpeg',.9);a.click();render();
  celebrate();
  status.textContent='JPG 已匯出';
};
let gifJob=null;
function stopGif(){
  if(!gifJob)return;
  gifJob.worker.terminate();gifJob.particles?.free();gifJob=null;
  $('#exportProgress').hidden=true;$('#gifBtn').disabled=false;
}
$('#cancelGif').onclick=()=>{stopGif();status.textContent='已取消 GIF 匯出';};
$('#gifBtn').onclick=()=>{
  closeExport();if(gifJob)return;
  if(editing>=0)textInput.blur();
  // Freeze the card at export time; editing can continue during encoding.
  const base=document.createElement('canvas');base.width=800;base.height=600;
  render(false,false);base.getContext('2d').drawImage(canvas,0,0);render();
  const surface=document.createElement('canvas');surface.width=800;surface.height=600;
  const g=surface.getContext('2d',{willReadFrequently:true});
  const particles=snow?new Editor():null;
  if(particles)particles.init_particles(Number($('#particleCount').value),800,600,0xC0FFEE);
  const worker=new Worker('./gif-worker.js',{type:'module'});
  const job={worker,particles,index:0,started:performance.now(),wind,gravity,scale:particleScale};
  gifJob=job;$('#gifBtn').disabled=true;$('#exportProgress').hidden=false;
  const progress=$('#exportProgress progress'),label=$('#exportProgress span');progress.value=0;label.textContent='GIF 0 / 30';
  function sendFrame(){
    if(gifJob!==job)return;
    try {
      g.drawImage(base,0,0);
      if(particles){
        if(job.index)particles.step_particles(.1,job.wind,job.gravity,800,600);
        // step_particles clamps dt to .05; two steps advance one GIF frame.
        if(job.index)particles.step_particles(.05,job.wind,job.gravity,800,600);
        const p=particles.particle_data();g.save();g.globalAlpha=.72;
        for(let i=0,n=0;i<p.length;i+=5,n++){g.fillStyle=n%3===0?'#F2D78A':'#FFF8E8';g.beginPath();g.arc(p[i],p[i+1],p[i+4]*job.scale,0,Math.PI*2);g.fill();}g.restore();
      }
      const rgba=g.getImageData(0,0,800,600).data;
      worker.postMessage({type:'frame',rgba:rgba.buffer},[rgba.buffer]);
    } catch(error){stopGif();status.textContent='GIF 影格產生失敗';alert(status.textContent);console.error(error);}
  }
  worker.onmessage=({data})=>{
    if(gifJob!==job)return;
    if(data.type==='ready')requestAnimationFrame(sendFrame);
    else if(data.type==='encoded'){
      job.index++;progress.value=job.index;label.textContent=`GIF ${job.index} / 30`;
      if(job.index<30)requestAnimationFrame(sendFrame);else worker.postMessage({type:'finish'});
    } else if(data.type==='done'){
      const blob=new Blob([data.bytes],{type:'image/gif'}),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='christmas-card.gif';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      console.info('GIF export',Math.round(performance.now()-job.started)+' ms',blob.size+' bytes');
      stopGif();celebrate();status.textContent='GIF 已匯出';
    } else if(data.type==='error'){stopGif();status.textContent='GIF 匯出失敗';alert(data.message);}
  };
  worker.onerror=error=>{stopGif();status.textContent='GIF 背景編碼失敗';alert(status.textContent);console.error(error);};
  worker.postMessage({type:'start',width:800,height:600});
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
loadTemplate(0);
window.openStudioDoors?.();
let draftId;
$('#saveDraft').onclick=async()=>{
  try{
    const {save,identify,previewCanvas}=await import('./drafts.js');
    if(editing>=0)textInput.blur();
    const items=[];
    for(let i=0;i<100;i++)if(editor.exists(i))items.push({
      kind:editor.kind(i),x:editor.x(i),y:editor.y(i),color:editor.color(i),
      scale:editor.scale(i),rotation:editor.rotation(i),text:editor.text(i),
      locked:editor.locked(i),image:editor.image_id(i)
    });
    const assets=[];
    for(const [id,a] of images){
      const c=document.createElement('canvas'),ratio=Math.min(1,512/a.img.width,512/a.img.height);
      c.width=Math.max(1,Math.round(a.img.width*ratio));c.height=Math.max(1,Math.round(a.img.height*ratio));
      c.getContext('2d').drawImage(a.img,0,0,c.width,c.height);
      assets.push({id,name:a.name,w:a.w,h:a.h,thumb:a.thumb,src:c.toDataURL('image/webp',.85)});
    }
    render(false,false);const thumbnail=previewCanvas(canvas);render();
    const data={template:activeTemplate,items,assets,snow,wind,gravity,particleScale,particles:Number($('#particleCount').value)};
    draftId=save('image',data,thumbnail,templates[activeTemplate].name,draftId);identify(draftId);
    alert('已加入暫存');
  }catch(error){render();alert(error.message);}
};
async function restoreDraft(){
  const {current}=await import('./drafts.js'),draft=current('image');if(!draft)return;
  const d=draft.data;
  if(!templates[d.template]||!Array.isArray(d.items)||d.items.length>100)throw new Error('暫存資料無效');
  const loaded=[];
  for(const a of d.assets){
    const img=new Image();img.src=a.src;await img.decode();
    loaded.push([a.id,{...a,img:await createImageBitmap(img)}]);
  }
  loadTemplate(d.template);
  for(const [id,a] of loaded)images.set(id,a);
  nextImageId=Math.max(0,...images.keys())+1;
  editor.begin_template();
  d.items.forEach((p,i)=>{
    if(!editor.template_item(p.kind,p.x,p.y,p.color,p.scale,p.text,p.locked))throw new Error('暫存物件無效');
    editor.restore_metadata(i,p.image,p.rotation);
  });
  // Keep the template baseline created by loadTemplate for reset.
  draftId=draft.id;wind=d.wind;gravity=d.gravity;particleScale=d.particleScale;
  $('#wind').value=$('#windValue').value=wind;$('#gravity').value=$('#gravityValue').value=gravity;
  $('#particleSize').value=particleScale;$('#particleSizeValue').value=particleScale.toFixed(1)+'×';
  $('#particleCount').value=d.particles;editor.set_particle_scale(particleScale);
  if(d.snow&&!snow)toggleSnow();
  buildLibrary();render();
}
restoreDraft().catch(error=>{console.error(error);alert('暫存載入失敗：'+error.message);});
