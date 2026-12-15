use wasm_bindgen::prelude::*;

// Compact flat records keep the JS/Wasm boundary small. Text and drawing details stay in JS.
const N: usize = 18;
const COLORS: [u32; 6] = [0xB83A3A, 0x245C45, 0xD6A94F, 0xFFF4D6, 0x30343B, 0x9CCFE0];

#[derive(Clone, Copy)]
struct Item { x: i16, y: i16, color: u8, locked: bool }

const TEMPLATE: [Item; N] = [
    Item{x:0,y:0,color:0,locked:true}, 
    Item{x:24,y:24,color:2,locked:false},
    Item{x:84,y:76,color:3,locked:false}, 
    Item{x:190,y:130,color:1,locked:false},
    Item{x:165,y:235,color:1,locked:false}, 
    Item{x:140,y:345,color:1,locked:false},
    Item{x:272,y:492,color:0,locked:false}, 
    Item{x:300,y:126,color:2,locked:false},
    Item{x:226,y:280,color:0,locked:false}, 
    Item{x:352,y:330,color:2,locked:false},
    Item{x:258,y:405,color:5,locked:false}, 
    Item{x:386,y:427,color:0,locked:false},
    Item{x:500,y:398,color:0,locked:false},
    Item{x:590,y:440,color:5,locked:false},
    Item{x:520,y:204,color:3,locked:false},
    Item{x:520,y:260,color:2,locked:false},
    Item{x:520,y:305,color:3,locked:false}, 
    Item{x:400,y:555,color:2,locked:false},
];

#[wasm_bindgen]
pub struct Editor { items: [Item; N], alive: [bool; N], count: u8, selected: i16, clip: Option<Item> }

#[wasm_bindgen]
impl Editor {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Editor {
         Editor { 
            items:TEMPLATE, alive:[true;N], count:N as u8, selected:-1, clip:None 
                } 
        }

    pub fn count(&self) -> u32 { self.count as u32 }
    pub fn selected(&self) -> i32 { self.selected as i32 }
    pub fn x(&self, i:u32) -> i32 { self.get(i).map_or(0, |v|v.x as i32) }
    pub fn y(&self, i:u32) -> i32 { self.get(i).map_or(0, |v|v.y as i32) }
    pub fn color(&self, i:u32) -> u32 { self.get(i).map_or(0, |v| COLORS[v.color as usize]) }
    pub fn color_index(&self, i:u32) -> u32 { self.get(i).map_or(0, |v|v.color as u32) }
    pub fn locked(&self, i:u32) -> bool { self.get(i).map_or(true, |v|v.locked) }
    pub fn exists(&self, i:u32) -> bool { i<N as u32 && self.alive[i as usize] }

    // JS hit-tests with Canvas text metrics, then sends one selected index to Rust.
    pub fn select(&mut self, index:i32) { self.selected = if index >= 0 && (index as usize) < N && self.alive[index as usize] && !self.items[index as usize].locked { index as i16 } else {-1}; }
    pub fn move_by(&mut self, dx:i32, dy:i32) { if let Some(v)=self.current_mut() { v.x=(v.x as i32+dx).clamp(-2000,2000) as i16; v.y=(v.y as i32+dy).clamp(-2000,2000) as i16; } }
    pub fn set_color(&mut self, index:u32) -> bool { if index>=6 {return false} if let Some(v)=self.current_mut(){v.color=index as u8;true}else{false} }
    pub fn delete(&mut self) -> bool { let i=self.selected; if i<0{return false} let i=i as usize; if self.items[i].locked{return false} self.alive[i]=false;self.count-=1;self.selected=-1;true }
    pub fn copy(&mut self) -> bool { if let Some(v)=self.current(){self.clip=Some(v);true}else{false} }
    pub fn cut(&mut self) -> bool { if !self.copy(){return false} self.delete() }
    pub fn paste(&mut self) -> bool { let Some(mut v)=self.clip else{return false}; let Some(i)=self.alive.iter().position(|alive| !alive) else{return false}; v.x=v.x.saturating_add(18);v.y=v.y.saturating_add(18);self.items[i]=v;self.alive[i]=true;self.selected=i as i16;self.count+=1;true }
    pub fn reset(&mut self) { self.items=TEMPLATE;self.alive=[true;N];self.count=N as u8;self.selected=-1;self.clip=None; }
}

impl Editor {
    fn get(&self,i:u32)->Option<&Item>{if i<N as u32 && self.alive[i as usize]{Some(&self.items[i as usize])}else{None}}
    fn current(&self)->Option<Item>{if self.selected>=0 && self.alive[self.selected as usize]{Some(self.items[self.selected as usize])}else{None}}
    fn current_mut(&mut self)->Option<&mut Item>{if self.selected>=0{Some(&mut self.items[self.selected as usize])}else{None}}
}
