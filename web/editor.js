import {cardSvg,bindCard,stageCss} from './card.js';

const $=s=>document.querySelector(s);
const choices=[
  ['scratch','刮刮卡',()=>import('./templates/scratch.js')],
  ['capsule','聖誕轉蛋',()=>import('./templates/capsule.js')],
  ['gift','禮物開箱',()=>import('./templates/gift.js')],
  ['envelope','聖誕信封',()=>import('./templates/envelope.js')],
  ['tree','點亮聖誕樹',()=>import('./templates/tree.js')]
];
const style=document.createElement('style');style.textContent=stageCss;document.head.append(style);
let kind='scratch',template=null,serial=0,reveal=()=>{};
function data(){return {recipient:$('#recipient').value,message:$('#message').value,sender:$('#sender').value,color:$('#webColor').value};}
function render(){
  if(!template)return;
  const stage=$('#preview');stage.classList.remove('revealed');stage.innerHTML=cardSvg(template,data());
  reveal=bindCard(stage,kind);$('#webStatus').textContent=template.hint;
}
async function select(entry){
  const ticket=++serial;$('#webStatus').textContent='載入模板中…';
  try{
    const mod=await entry[2]();if(ticket!==serial)return;
    kind=entry[0];template=mod;
    document.querySelectorAll('.web-choices button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
    render();
  }catch(error){$('#webStatus').textContent='模板載入失敗，請重試。';console.error(error);}
}
for(const entry of choices){
  const b=document.createElement('button');b.type='button';b.textContent=entry[1];b.dataset.kind=entry[0];
  b.onclick=()=>select(entry);$('#templateList').append(b);
}
$('#settings').onsubmit=ev=>ev.preventDefault();
$('#settings').oninput=render;
$('#reveal').onclick=()=>reveal();
$('#replay').onclick=render;
$('#saveHtml').onclick=async()=>{
  if(!template)return;
  const {download}=await import('./export-html.js');
  download(cardSvg(template,data()),kind,stageCss,bindCard.toString());
};
$('#saveJpg').onclick=async()=>{
  if(!template)return;
  const button=$('#saveJpg');button.disabled=true;
  try{
    const {download}=await import('./export-jpg.js');
    // JPG always uses the revealed state.
    await download(cardSvg(template,data()));
    $('#webStatus').textContent='JPG 已下載';
  }catch(error){$('#webStatus').textContent='JPG 匯出失敗';console.error(error);}
  finally{button.disabled=false;}
};
select(choices[0]);
