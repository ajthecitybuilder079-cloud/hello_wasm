export function download(svg,kind,css,bind){
  const html=`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>聖誕賀卡</title><style>body{margin:0;padding:16px;background:#09251f;color:#fff4d6;font-family:system-ui;text-align:center}button{margin:12px;padding:8px 16px}${css}</style></head>
  <body><main id="card" class="stage">${svg}</main><button id="reveal">揭曉祝福</button><button id="replay">重新播放</button>
  <script>const bind=${bind};const stage=document.getElementById('card'),original=stage.innerHTML;let reveal=bind(stage,'${kind}');
  document.getElementById('reveal').onclick=()=>reveal();document.getElementById('replay').onclick=()=>{stage.classList.remove('revealed');stage.innerHTML=original;reveal=bind(stage,'${kind}');};</script></body></html>`;
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='christmas-card.html';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
