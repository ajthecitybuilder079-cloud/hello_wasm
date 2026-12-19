// Artwork is drawn in a 100 × 100 coordinate system.
export const vectorSizes = {
  20:[260,190],21:[90,90],22:[800,200],23:[85,220],24:[150,210],
  25:[85,65],26:[350,220],27:[65,65],28:[125,95],29:[240,240],30:[90,105],31:[100,75]
};
export function vector(ctx,kind,x,y,w,h,color) {
  ctx.save();ctx.translate(x,y);ctx.scale(w/100,h/100);
  const path=(d,c=color)=>{ctx.fillStyle=c;ctx.fill(new Path2D(d));};
  const circle=(x,y,r,c=color)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  const rect=(x,y,w,h,c=color)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const cream='#FFF4D6',gold='#D6A94F',red='#B83A3A',green='#245C45';
  switch(kind){
    case 20:
      rect(72,9,12,35,'#8D5638');rect(10,39,80,60);
      path('M0 43 L50 0 L100 43 Z','#78412F');
      path('M0 40 L50 0 L100 40 L88 40 L50 12 L12 40 Z',cream);
      rect(42,62,17,37,'#78412F');rect(17,52,18,20,gold);rect(66,52,18,20,gold);
      rect(25,52,2,20,'#78412F');rect(17,61,18,2,'#78412F');break;
    case 21:circle(50,50,48);circle(68,34,40,'#172D49');break;
    case 22:path('M0 35 Q20 0 42 27 T100 20 L100 100 L0 100 Z');break;
    case 23:
      path('M15 98 L15 25 Q15 0 47 0 Q82 0 82 26 L82 38 L64 38 L64 26 Q64 12 47 12 Q34 12 34 27 L34 98 Z');
      path('M15 32 L34 25 L34 35 L15 43 Z M15 52 L34 45 L34 55 L15 63 Z M15 72 L34 65 L34 75 L15 83 Z M15 92 L34 85 L34 95 L15 100 Z M45 0 L56 0 L65 14 L55 10 Z M68 9 L78 17 L65 27 L63 18 Z M64 28 H82 V36 H64 Z',cream);break;
    case 24:
      circle(50,18,17);path('M33 34 Q50 27 67 34 L91 45 Q100 54 89 59 L69 52 L72 70 L86 91 Q88 100 76 99 L53 81 L47 81 L24 99 Q12 100 14 91 L28 70 L31 52 L11 59 Q0 54 9 45 Z');
      circle(44,16,2,cream);circle(56,16,2,cream);path('M42 23 Q50 30 58 23 Q50 35 42 23 Z',cream);
      circle(50,44,4,cream);circle(50,59,4,cream);break;
    case 25:
      path('M30 40 L0 20 L5 80 L30 60 Z M70 40 L100 20 L95 80 L70 60 Z');
      circle(50,50,26);path('M35 31 L44 25 L65 69 L56 75 Z M52 25 L61 30 L75 58 L70 67 Z',cream);break;
    case 26:
      rect(0,0,100,100);path('M0 0 L50 55 L100 0 L100 7 L50 62 L0 7 Z','#C29C63');
      path('M0 100 L40 53 L44 56 L5 100 Z M100 100 L60 53 L56 56 L95 100 Z','#C29C63');break;
    case 27:circle(50,50,48);circle(50,50,36,'#8D2932');path('M50 22 L57 42 L79 42 L61 55 L68 76 L50 63 L32 76 L39 55 L21 42 L43 42 Z',gold);break;
    case 28:
      path('M4 73 Q12 13 58 5 Q90 2 92 38 Q70 24 65 73 Z');
      rect(0,71,76,22,cream);circle(91,40,9,cream);break;
    case 29:
      // A ring of leaves with an open center.
      for(let i=0;i<24;i++){const a=i*Math.PI/12;ctx.save();ctx.translate(50+39*Math.cos(a),50+39*Math.sin(a));ctx.rotate(a+.6);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,0,12,6,0,0,Math.PI*2);ctx.fill();ctx.restore();}
      for(let i=0;i<8;i++){const a=i*Math.PI/4;circle(50+39*Math.cos(a),50+39*Math.sin(a),3,gold);}break;
    case 30:
      circle(50,13,9);path('M17 71 Q26 59 27 37 Q29 18 50 18 Q71 18 73 37 Q74 59 83 71 L92 79 L8 79 Z');
      rect(8,76,84,8,'#B78939');circle(50,88,9);break;
    case 31:
      path('M47 72 Q8 70 0 30 L21 35 L26 10 L42 24 L52 0 Q70 34 52 72 Z');
      path('M50 72 Q56 26 100 23 L88 44 L100 57 L75 61 L78 78 Z');
      circle(43,76,10,red);circle(57,82,10,red);circle(40,91,8,red);break;
  }
  ctx.restore();
}
