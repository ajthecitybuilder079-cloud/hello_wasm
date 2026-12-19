export function escapeXml(s){
  return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
}
export function cardSvg(template,data){
  const esc=escapeXml,chars=Array.from(data.message),lines=[];
  while(chars.length)lines.push(chars.splice(0,28).join(''));
  const bg=/^#[0-9a-f]{6}$/i.test(data.color)?data.color:'#173d35';
  const rgb=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16));
  const ink=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>155?'#30343B':'#FFF4D6';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="聖誕賀卡">
    <rect width="800" height="600" fill="${bg}"/><rect x="20" y="20" width="760" height="560" rx="18" fill="none" stroke="#D6A94F" stroke-width="3"/>
    <g font-family="Georgia,serif" text-anchor="middle" fill="${ink}">
      <text x="400" y="68" font-size="26">MERRY CHRISTMAS</text>
      <g class="trigger">${template.art}</g>
      <text x="400" y="350" font-size="26">${esc(data.recipient)}</text>
      ${lines.map((line,i)=>`<text x="400" y="${390+i*27}" font-size="22">${esc(line)}</text>`).join('')}
      <text x="400" y="558" font-size="19">${esc(data.sender)}</text>
      <g class="cover"><rect x="65" y="325" width="670" height="235" rx="16" fill="${bg}"/><text x="400" y="445" font-size="25" fill="${ink}">點擊揭曉祝福</text></g>
    </g></svg>`;
}
export const stageCss=`.stage,.web-stage{position:relative;aspect-ratio:4/3;max-width:800px;margin:auto;overflow:hidden}.stage svg,.web-stage svg{display:block;width:100%;height:100%}.cover,.trigger{cursor:pointer}.cover{transition:opacity .35s}.revealed .cover{opacity:0;pointer-events:none}.revealed[data-kind=capsule] .trigger{animation:spin .6s ease}.revealed[data-kind=gift] .trigger,.revealed[data-kind=envelope] .trigger{animation:lift .5s ease}.revealed[data-kind=tree] .trigger{filter:drop-shadow(0 0 8px #D6A94F)}@keyframes spin{50%{transform:rotate(180deg)}}@keyframes lift{50%{transform:translateY(-12px)}}.trigger{transform-origin:50% 33%}.stage canvas,.web-stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}@media(prefers-reduced-motion:reduce){.cover,.trigger{transition:none!important;animation:none!important}}`;

// Kept self-contained so the same interaction runs in the downloaded HTML.
export function bindCard(stage,kind,onReveal=()=>{}){
  let layer=null,down=false;
  stage.dataset.kind=kind;
  function reveal(){stage.classList.add('revealed');layer?.remove();layer=null;onReveal();}
  if(kind==='scratch'){
    layer=document.createElement('canvas');layer.width=800;layer.height=600;stage.append(layer);
    const g=layer.getContext('2d');g.fillStyle='#82928d';g.fillRect(0,0,800,600);
    g.fillStyle='#fff4d6';g.font='bold 32px Georgia,serif';g.textAlign='center';g.fillText('SCRATCH TO REVEAL',400,310);
    function scratch(ev){if(!down||!layer)return;const r=layer.getBoundingClientRect();g.globalCompositeOperation='destination-out';g.beginPath();g.arc((ev.clientX-r.left)*800/r.width,(ev.clientY-r.top)*600/r.height,36,0,Math.PI*2);g.fill();}
    layer.onpointerdown=ev=>{down=true;layer.setPointerCapture(ev.pointerId);scratch(ev);};
    layer.onpointermove=scratch;layer.onpointerup=layer.onpointercancel=()=>{down=false;};
  } else {
    stage.querySelector('.cover')?.addEventListener('click',reveal);
    stage.querySelector('.trigger')?.addEventListener('click',reveal);
  }
  return reveal;
}
