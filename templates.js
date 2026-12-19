// Coordinates are Canvas pixels. A component's kind stays stable across templates.
export const components = {
  1:['外框',0xD6A94F],2:['雪點',0xFFF4D6],3:['小樹冠',0x245C45],
  4:['中樹冠',0x245C45],5:['大樹冠',0x245C45],6:['樹幹',0x8D5638],
  7:['星星',0xD6A94F],8:['紅球',0xB83A3A],9:['金球',0xD6A94F],
  10:['藍球',0x9CCFE0],11:['紅球',0xB83A3A],12:['紅禮物',0xB83A3A],
  13:['藍禮物',0x9CCFE0],14:['大文字',0xFFF4D6],15:['標題',0xD6A94F],
  16:['祝福文字',0xFFF4D6],17:['落款',0xD6A94F],19:['文字',0xFFF4D6],
  20:['小屋',0xA96140],21:['月亮',0xF2D78A],22:['雪地',0xDCEFF5],
  23:['糖果杖',0xB83A3A],24:['薑餅人',0xB87942],25:['糖果',0x74BFA4],
  26:['信封',0xF2D9A6],27:['封蠟',0xB83A3A],28:['聖誕帽',0xB83A3A],
  29:['花圈',0x245C45],30:['金鈴鐺',0xD6A94F],31:['冬青葉',0x245C45]
};
const item=(kind,x,y,color,scale=100,text='',locked=false)=>({kind,x,y,color,scale,text,locked});
const bg=color=>item(0,0,0,color,100,'',true);
export const templates = [
  {id:'classic',name:'經典聖誕',color:'#173D35',library:[3,4,5,6,8,9,10,12,13],items:[
    bg(0x173D35),item(1,24,24,0xD6A94F),item(2,84,76,0xFFF4D6),
    item(3,190,130,0x245C45),item(4,165,235,0x245C45),item(5,140,345,0x245C45),
    item(6,272,492,0x8D5638),item(7,300,126,0xD6A94F),item(8,226,280,0xB83A3A),
    item(9,352,330,0xD6A94F),item(10,258,405,0x9CCFE0),item(11,386,427,0xB83A3A),
    item(12,500,398,0xB83A3A),item(13,590,440,0x9CCFE0),
    item(14,520,204,0xFFF4D6,100,'MERRY'),item(15,520,260,0xD6A94F,100,'XMAS'),
    item(16,520,305,0xFFF4D6,100,'願你有溫暖的冬天'),item(17,400,555,0xD6A94F,100,'SEASON’S GREETINGS')]},
  {id:'cabin',name:'雪夜小屋',color:'#172D49',library:[20,21,22,3,4,5,2],items:[
    bg(0x172D49),item(1,24,24,0x9CCFE0),item(21,600,65,0xF2D78A),
    item(2,100,90,0xFFF4D6,180),item(7,250,72,0xD6A94F,55),
    item(22,0,400,0xDCEFF5),item(20,260,235,0xA96140),
    item(3,80,305,0x245C45,55),item(4,620,315,0x245C45,55),
    item(14,400,140,0xFFF4D6,85,'SILENT NIGHT'),item(16,400,540,0x172D49,100,'雪夜平安，聖誕快樂')]},
  {id:'candy',name:'糖果聖誕',color:'#F3D9B8',library:[23,24,25,8,9],items:[
    bg(0xF3D9B8),item(1,24,24,0xB83A3A),item(23,100,160,0xB83A3A,110),
    item(23,610,160,0xB83A3A,110),item(24,320,220,0xB87942,110),
    item(25,185,405,0x74BFA4),item(25,530,405,0xB83A3A),
    item(14,400,115,0xB83A3A,90,'CANDY CHRISTMAS'),item(16,400,535,0x78412F,100,'甜蜜聖誕快樂')]},
  {id:'letter',name:'聖誕來信',color:'#702C38',library:[26,27,28,12,7],items:[
    bg(0x702C38),item(1,24,24,0xD6A94F),item(26,190,165,0xF2D9A6,120),
    item(27,360,315,0xB83A3A),item(28,590,70,0xB83A3A,70),
    item(14,400,130,0xFFF4D6,90,'CHRISTMAS MAIL'),
    item(16,400,500,0xFFF4D6,100,'給親愛的你，聖誕快樂'),item(17,400,548,0xD6A94F,100,'WITH LOVE')]},
  {id:'gold',name:'金色平安夜',color:'#252A30',library:[29,30,31,7,9],items:[
    bg(0x252A30),item(1,24,24,0xD6A94F),item(29,280,95,0x245C45,110),
    item(30,360,345,0xD6A94F,65),item(31,235,200,0x245C45,65),
    item(7,130,125,0xD6A94F,60),item(7,665,150,0xD6A94F,60),
    item(14,400,480,0xD6A94F,90,'MERRY CHRISTMAS'),item(17,400,540,0xFFF4D6,100,'PEACE & JOY')]}
];
export const shared = [1,2,7,12,13,19];
