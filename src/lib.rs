use wasm_bindgen::prelude::*;

mod gif;

// Compact flat records keep the JS/Wasm boundary small. Text and drawing details stay in JS.
const N: usize = 100;
const TEMPLATE_N: usize = 18;
const HISTORY_LIMIT: usize = 50;
const MAX_PARTICLES: usize = 2500;
const PARTICLE_STRIDE: usize = 5;
const COLORS: [u32; 6] = [0xB83A3A, 0x245C45, 0xD6A94F, 0xFFF4D6, 0x30343B, 0x9CCFE0];

#[derive(Clone, Copy, PartialEq, Eq)]
struct Item { x: i16, y: i16, color: u32, locked: bool, kind: u8, image: u32 }

const TEMPLATE: [Item; TEMPLATE_N] = [
    Item{image:0,x:0,y:0,color:0xB83A3A,locked:true,kind:0},
    Item{image:0,x:24,y:24,color:0xD6A94F,locked:false,kind:1},
    Item{image:0,x:84,y:76,color:0xFFF4D6,locked:false,kind:2},
    Item{image:0,x:190,y:130,color:0x245C45,locked:false,kind:3},
    Item{image:0,x:165,y:235,color:0x245C45,locked:false,kind:4},
    Item{image:0,x:140,y:345,color:0x245C45,locked:false,kind:5},
    Item{image:0,x:272,y:492,color:0x8D5638,locked:false,kind:6},
    Item{image:0,x:300,y:126,color:0xD6A94F,locked:false,kind:7},
    Item{image:0,x:226,y:280,color:0xB83A3A,locked:false,kind:8},
    Item{image:0,x:352,y:330,color:0xD6A94F,locked:false,kind:9},
    Item{image:0,x:258,y:405,color:0x9CCFE0,locked:false,kind:10},
    Item{image:0,x:386,y:427,color:0xB83A3A,locked:false,kind:11},
    Item{image:0,x:500,y:398,color:0xB83A3A,locked:false,kind:12},
    Item{image:0,x:590,y:440,color:0x9CCFE0,locked:false,kind:13},
    Item{image:0,x:520,y:204,color:0xFFF4D6,locked:false,kind:14},
    Item{image:0,x:520,y:260,color:0xD6A94F,locked:false,kind:15},
    Item{image:0,x:520,y:305,color:0xFFF4D6,locked:false,kind:16},
    Item{image:0,x:400,y:555,color:0xD6A94F,locked:false,kind:17},
];

#[derive(Clone, PartialEq, Eq)]
struct CardStateSnapshot { items: [Item; N], alive: [bool; N], texts: [String; N], scales: [u16; N], rotations: [i16; N], count: u8, selected: i16 }

#[wasm_bindgen]
pub struct Editor {
    items: [Item; N], alive: [bool; N], texts: [String; N], scales: [u16; N], count: u8, selected: i16,
    rotations: [i16; N], clip_rotation: i16,
    baseline: Option<CardStateSnapshot>,
    clip: Option<Item>, clip_text: Option<String>, clip_scale: u16,
    undo_stack: Vec<CardStateSnapshot>, redo_stack: Vec<CardStateSnapshot>,
    edit_count: u32, color_change_count: u32, delete_count: u32,
    particles: Vec<f32>, particle_rng: u32, particle_scale: f32,
}

#[wasm_bindgen]
impl Editor {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Editor {
         let mut items=[TEMPLATE[0];N]; items[..TEMPLATE_N].copy_from_slice(&TEMPLATE);
         let mut alive=[false;N]; alive[..TEMPLATE_N].fill(true);
         let mut texts: [String;N]=std::array::from_fn(|_|String::new());
         texts[14]="MERRY".into(); texts[15]="XMAS".into();
         texts[16]="願你有溫暖的冬天".into(); texts[17]="SEASON’S GREETINGS".into();
         Editor { items, alive, texts, scales:[100;N], rotations:[0;N], clip_rotation:0, count:TEMPLATE_N as u8, selected:-1, baseline:None, clip:None, clip_text:None, clip_scale:100,
            undo_stack:Vec::new(), redo_stack:Vec::new(), edit_count:0, color_change_count:0, delete_count:0,
            particles:Vec::new(), particle_rng:1, particle_scale:1.0 }
        }

    pub fn count(&self) -> u32 { self.count as u32 }
    pub fn selected(&self) -> i32 { self.selected as i32 }
    pub fn x(&self, i:u32) -> i32 { self.get(i).map_or(0, |v|v.x as i32) }
    pub fn y(&self, i:u32) -> i32 { self.get(i).map_or(0, |v|v.y as i32) }
    pub fn color(&self, i:u32) -> u32 { self.get(i).map_or(0, |v| v.color) }
    pub fn color_index(&self, i:u32) -> u32 { self.get(i).map_or(0, |v|COLORS.iter().position(|c|*c==v.color).map_or(u32::MAX,|n|n as u32)) }
    pub fn kind(&self, i:u32) -> u32 { self.get(i).map_or(0, |v|v.kind as u32) }
    pub fn text(&self, i:u32) -> String { self.texts.get(i as usize).cloned().unwrap_or_default() }
    pub fn scale(&self, i:u32) -> u32 { self.scales.get(i as usize).copied().unwrap_or(100) as u32 }
    pub fn rotation(&self, i:u32) -> i32 { self.rotations.get(i as usize).copied().unwrap_or(0) as i32 }
    pub fn rotate_selected(&mut self, degrees:i32) -> bool {
        if self.selected<0 {return false}
        let i=self.selected as usize;
        let angle=((degrees.rem_euclid(360)+180)%360-180) as i16;
        if self.rotations[i]==angle{return false}
        self.commit_snapshot();self.rotations[i]=angle;true
    }
    pub fn set_scale(&mut self, scale:u32) -> bool {
        let i=self.selected; if i<0{return false} let i=i as usize;
        let scale=scale.clamp(25,300) as u16; if self.scales[i]==scale{return false}
        self.commit_snapshot(); self.scales[i]=scale; true
    }
    pub fn transform_selected(&mut self, x:i32, y:i32, scale:u32) -> bool {
        let i=self.selected; if i<0{return false} let i=i as usize;
        let x=x.clamp(-2000,2000) as i16; let y=y.clamp(-2000,2000) as i16;
        let scale=scale.clamp(25,300) as u16;
        if self.items[i].x==x && self.items[i].y==y && self.scales[i]==scale{return false}
        self.commit_snapshot();self.items[i].x=x;self.items[i].y=y;self.scales[i]=scale;true
    }
    pub fn locked(&self, i:u32) -> bool { self.get(i).map_or(true, |v|v.locked) }
    pub fn exists(&self, i:u32) -> bool { i<N as u32 && self.alive[i as usize] }
    pub fn stats(&self) -> Vec<u32> { vec![self.undo_stack.len() as u32,self.redo_stack.len() as u32,self.edit_count,self.color_change_count,self.delete_count] }
    pub fn particle_count(&self) -> u32 { (self.particles.len()/PARTICLE_STRIDE) as u32 }
    pub fn particle_data(&self) -> Vec<f32> { self.particles.clone() }
    pub fn set_particle_scale(&mut self, scale:f32) { self.particle_scale=scale.clamp(0.5,1.5); }

    pub fn init_particles(&mut self, count:usize, width:f32, height:f32, seed:u32) {
        let count=count.min(MAX_PARTICLES);
        self.particles.clear();
        self.particles.reserve(count*PARTICLE_STRIDE);
        self.particle_rng=seed;
        for _ in 0..count {
            let x=self.random_unit()*width.max(0.0);
            let y=self.random_unit()*height.max(0.0);
            let radius=1.5+self.random_unit()*2.5;
            let vy=20.0+self.random_unit()*40.0;
            self.particles.extend_from_slice(&[x,y,0.0,vy,radius]);
        }
    }

    pub fn step_particles(&mut self, dt:f32, wind_x:f32, gravity_y:f32, width:f32, height:f32) {
        let dt=dt.clamp(0.0,0.05);
        if dt==0.0 || width<=0.0 || height<=0.0 { return; }
        let follow=(3.0*dt).min(1.0);
        for i in (0..self.particles.len()).step_by(PARTICLE_STRIDE) {
            let x=self.particles[i];
            let y=self.particles[i+1];
            let vx=self.particles[i+2]+(wind_x-self.particles[i+2])*follow;
            let vy=(self.particles[i+3]+gravity_y*dt).clamp(15.0,180.0);
            let mut next_x=x+vx*dt;
            let mut next_y=y+vy*dt;
            if next_x<0.0 { next_x+=width; }
            if next_x>=width { next_x-=width; }
            let mut next_vy=vy;
            if next_y>height {
                next_y=0.0;
                next_x=self.random_unit()*width;
                next_vy=20.0+self.random_unit()*40.0;
            }
            self.particles[i]=next_x;
            self.particles[i+1]=next_y;
            self.particles[i+2]=vx;
            self.particles[i+3]=next_vy;
        }
        self.resolve_particle_collisions(width,height);
    }

    pub fn commit_snapshot(&mut self) {
        let current = self.snapshot();
        // Ignore repeated pre-edit states; they would create no-op undo steps.
        if self.undo_stack.last() != Some(&current) {
            self.undo_stack.push(current);
            if self.undo_stack.len()>HISTORY_LIMIT { self.undo_stack.remove(0); }
        }
        // A real edit after undo must invalidate the abandoned redo branch,
        // even when its pre-edit snapshot already matches the undo top.
        self.redo_stack.clear();
        self.edit_count=self.edit_count.saturating_add(1);
    }
    pub fn undo(&mut self) -> bool {
        let Some(previous)=self.undo_stack.pop() else { return false };
        self.redo_stack.push(self.snapshot());
        if self.redo_stack.len()>HISTORY_LIMIT { self.redo_stack.remove(0); }
        self.restore(previous); true
    }
    pub fn redo(&mut self) -> bool {
        let Some(next)=self.redo_stack.pop() else { return false };
        self.undo_stack.push(self.snapshot());
        if self.undo_stack.len()>HISTORY_LIMIT { self.undo_stack.remove(0); }
        self.restore(next); true
    }

    // JS hit-tests with Canvas text metrics, then sends one selected index to Rust.
    pub fn select(&mut self, index:i32) { self.selected = if index >= 0 && (index as usize) < N && self.alive[index as usize] && !self.items[index as usize].locked { index as i16 } else {-1}; }
    pub fn move_by(&mut self, dx:i32, dy:i32) -> bool {
        if self.current().is_none() || (dx==0 && dy==0) { return false }
        // Save the pre-move state so undo restores the starting position.
        self.commit_snapshot();
        if let Some(v)=self.current_mut() { v.x=(v.x as i32+dx).clamp(-2000,2000) as i16; v.y=(v.y as i32+dy).clamp(-2000,2000) as i16; }
        true
    }
    pub fn set_color(&mut self, index:u32) -> bool {
        if index>=6 {return false}
        if self.current().map_or(true, |v|v.color==COLORS[index as usize]) { return false }
        // Save before changing color; no history entry for a no-op color choice.
        self.commit_snapshot();
        if let Some(v)=self.current_mut(){v.color=COLORS[index as usize];}
        self.color_change_count=self.color_change_count.saturating_add(1);
        true
    }
    pub fn set_rgb(&mut self, rgb:u32) -> bool {
        if rgb>0xFFFFFF || self.current().map_or(true,|v|v.color==rgb){return false}
        self.commit_snapshot();
        if let Some(v)=self.current_mut(){v.color=rgb;}
        self.color_change_count=self.color_change_count.saturating_add(1); true
    }
    // The first template item is the locked, full-canvas background.
    pub fn set_background(&mut self, rgb:u32) -> bool {
        if rgb>0xFFFFFF || !self.alive[0] || !self.items[0].locked || self.items[0].color==rgb {return false}
        self.commit_snapshot();self.items[0].color=rgb;
        self.color_change_count=self.color_change_count.saturating_add(1);true
    }
    pub fn image_id(&self, i:u32) -> u32 { self.get(i).map_or(0,|v|v.image) }
    // Called only while switching templates. Finish saves the new reset target.
    pub fn begin_template(&mut self) {
        self.rotations=[0;N];
        self.items=[TEMPLATE[0];N];self.alive=[false;N];self.scales=[100;N];
        self.texts=std::array::from_fn(|_|String::new());self.count=0;self.selected=-1;
        self.undo_stack.clear();self.redo_stack.clear();self.clip=None;self.clip_text=None;
    }
    pub fn template_item(&mut self, kind:u32,x:i32,y:i32,color:u32,scale:u32,text:String,locked:bool)->bool {
        if self.count as usize>=N || kind>64 || color>0xFFFFFF {return false}
        let i=self.count as usize;
        self.items[i]=Item{x:x.clamp(-2000,2000) as i16,y:y.clamp(-2000,2000) as i16,color,locked,kind:kind as u8,image:0};
        self.alive[i]=true;self.scales[i]=scale.clamp(25,300) as u16;self.texts[i]=text;self.count+=1;true
    }
    pub fn finish_template(&mut self) { self.baseline=Some(self.snapshot()); }
    // Restore saved metadata before finishing a draft load.
    pub fn restore_metadata(&mut self,i:u32,image:u32,rotation:i32)->bool {
        let i=i as usize;if i>=N || !self.alive[i]{return false}
        self.items[i].image=image;
        self.rotations[i]=((rotation.rem_euclid(360)+180)%360-180) as i16;true
    }
    pub fn add_design(&mut self,kind:u32,x:i32,y:i32,color:u32,text:String)->i32 {
        if self.count as usize>=N{return -1}
        if kind==0 || kind>64 || color>0xFFFFFF{return -2}
        let Some(i)=self.alive.iter().position(|a|!*a) else{return -1};
        self.commit_snapshot();self.rotations[i]=0;
        self.items[i]=Item{x:x.clamp(-2000,2000) as i16,y:y.clamp(-2000,2000) as i16,color,locked:false,kind:kind as u8,image:0};
        self.alive[i]=true;self.scales[i]=100;self.texts[i]=text;self.count+=1;self.selected=i as i16;i as i32
    }
    pub fn add_image(&mut self, id:u32, x:i32, y:i32) -> i32 {
        if self.count as usize>=N{return -1}
        if id==0{return -2}
        let Some(slot)=self.alive.iter().position(|a|!*a) else{return -1};
        self.commit_snapshot();
        self.items[slot]=Item{x:x.clamp(-2000,2000) as i16,y:y.clamp(-2000,2000) as i16,color:0xFFFFFF,locked:false,kind:18,image:id};
        self.rotations[slot]=0;
        self.alive[slot]=true;self.scales[slot]=100;self.texts[slot].clear();
        self.count+=1;self.selected=slot as i16;slot as i32
    }
    pub fn delete(&mut self) -> bool {
        let i=self.selected; if i<0{return false} let i=i as usize; if self.items[i].locked{return false}
        // Save before removing the item.
        self.commit_snapshot();
        self.alive[i]=false;self.count-=1;self.selected=-1;
        self.delete_count=self.delete_count.saturating_add(1);
        true
    }
    pub fn copy(&mut self) -> bool {
        let Some(v)=self.current() else{return false};
        let i=self.selected as usize;
        self.clip=Some(v); self.clip_text=Some(self.texts[i].clone()); self.clip_scale=self.scales[i]; self.clip_rotation=self.rotations[i]; true
    }
    pub fn cut(&mut self) -> bool { if !self.copy(){return false} self.delete() }
    pub fn add_component(&mut self, kind:u32, x:i32, y:i32, text:String) -> i32 {
        if self.count as usize>=N { return -1; }
        if kind==0 || kind as usize>=TEMPLATE_N { return -2; }
        let Some(slot)=self.alive.iter().position(|alive| !alive) else { return -1; };
        self.commit_snapshot();
        let mut item=TEMPLATE[kind as usize];
        item.x=x.clamp(-2000,2000) as i16; item.y=y.clamp(-2000,2000) as i16;
        self.items[slot]=item; self.alive[slot]=true; self.scales[slot]=100; self.rotations[slot]=0; self.texts[slot]=if kind>=14 {text} else {String::new()};
        self.count+=1; self.selected=slot as i16; slot as i32
    }
    pub fn set_selected_text(&mut self, text:String) -> bool {
        let Some(item)=self.current() else{return false};
        if !((14..=17).contains(&item.kind) || item.kind==19) || self.texts[self.selected as usize]==text {return false}
        self.commit_snapshot(); self.texts[self.selected as usize]=text; true
    }
    pub fn paste(&mut self) -> bool {
        let Some(mut v)=self.clip else{return false}; let Some(i)=self.alive.iter().position(|alive| !alive) else{return false};
        if self.count as usize>=N {return false}
        // Save before inserting the pasted item.
        self.commit_snapshot();
        v.x=v.x.saturating_add(18);v.y=v.y.saturating_add(18);self.items[i]=v;self.alive[i]=true;self.scales[i]=self.clip_scale;self.rotations[i]=self.clip_rotation;self.texts[i]=self.clip_text.clone().unwrap_or_default();self.selected=i as i16;self.count+=1;
        true
    }
    // Reset preserves statistics and commits one snapshot, so it can be undone.
    pub fn reset(&mut self) {
        if let Some(base)=self.baseline.clone() {
            let current=self.snapshot();
            if current.items==base.items && current.alive==base.alive && current.texts==base.texts && current.scales==base.scales && current.rotations==base.rotations && current.count==base.count {return}
            self.commit_snapshot();self.restore(base);self.clip=None;self.clip_text=None;return
        }
        let is_template = self.items[..TEMPLATE_N] == TEMPLATE && self.scales[..TEMPLATE_N].iter().all(|v|*v==100) && self.alive[..TEMPLATE_N] == [true;TEMPLATE_N] && self.alive[TEMPLATE_N..].iter().all(|v|!*v) && self.count == TEMPLATE_N as u8 && self.selected == -1 && self.texts[14]=="MERRY" && self.texts[15]=="XMAS" && self.texts[16]=="願你有溫暖的冬天" && self.texts[17]=="SEASON’S GREETINGS";
        self.clip = None; self.clip_text=None;
        if is_template { return; }
        // Keep counters and store the pre-reset state, allowing reset to be undone.
        self.commit_snapshot();
        self.items=[TEMPLATE[0];N];self.items[..TEMPLATE_N].copy_from_slice(&TEMPLATE);
        self.alive=[false;N];self.alive[..TEMPLATE_N].fill(true);self.scales=[100;N];self.rotations=[0;N];
        self.texts=std::array::from_fn(|_|String::new());
        self.texts[14]="MERRY".into();self.texts[15]="XMAS".into();self.texts[16]="願你有溫暖的冬天".into();self.texts[17]="SEASON’S GREETINGS".into();
        self.count=TEMPLATE_N as u8;self.selected=-1;
    }
}

impl Editor {
    fn resolve_particle_collisions(&mut self,width:f32,height:f32) {
        let cell=16.0_f32;
        let cols=(width/cell).ceil().max(1.0) as usize;
        let rows=(height/cell).ceil().max(1.0) as usize;
        let empty=usize::MAX;
        let mut heads=vec![empty;cols*rows];
        let n=self.particles.len()/PARTICLE_STRIDE;
        let mut next=vec![empty;n];
        for p in 0..n {
            let b=p*PARTICLE_STRIDE;
            let col=((self.particles[b]/cell) as usize).min(cols-1);
            let row=((self.particles[b+1]/cell) as usize).min(rows-1);
            let c=row*cols+col;
            next[p]=heads[c]; heads[c]=p;
        }
        for a in 0..n {
            let ai=a*PARTICLE_STRIDE;
            let col=((self.particles[ai]/cell) as usize).min(cols-1);
            let row=((self.particles[ai+1]/cell) as usize).min(rows-1);
            for oy in -1_i32..=1 {
                let rr=row as i32+oy; if rr<0||rr>=rows as i32 {continue}
                for ox in -1_i32..=1 {
                    let cc=(col as i32+ox).rem_euclid(cols as i32) as usize;
                    let mut b=heads[rr as usize*cols+cc];
                    while b!=empty {
                        if b>a {
                            let bi=b*PARTICLE_STRIDE;
                            let mut dx=self.particles[bi]-self.particles[ai];
                            if dx>width*0.5 {dx-=width} else if dx< -width*0.5 {dx+=width}
                            let dy=self.particles[bi+1]-self.particles[ai+1];
                            let dist2=dx*dx+dy*dy;
                            let min_dist=(self.particles[ai+4]+self.particles[bi+4])*self.particle_scale;
                            if dist2>0.0001&&dist2<min_dist*min_dist {
                                let dist=dist2.sqrt(); let nx=dx/dist; let ny=dy/dist;
                                let overlap=(min_dist-dist)*0.5;
                                self.particles[ai]-=nx*overlap; self.particles[ai+1]-=ny*overlap;
                                self.particles[bi]+=nx*overlap; self.particles[bi+1]+=ny*overlap;
                                let rel=(self.particles[bi+2]-self.particles[ai+2])*nx+(self.particles[bi+3]-self.particles[ai+3])*ny;
                                if rel<0.0 {
                                    self.particles[ai+2]-=rel*nx; self.particles[ai+3]-=rel*ny;
                                    self.particles[bi+2]+=rel*nx; self.particles[bi+3]+=rel*ny;
                                }
                                self.particles[ai]=self.particles[ai].rem_euclid(width);
                                self.particles[bi]=self.particles[bi].rem_euclid(width);
                                self.particles[ai+1]=self.particles[ai+1].clamp(0.0,height);
                                self.particles[bi+1]=self.particles[bi+1].clamp(0.0,height);
                            }
                        }
                        b=next[b];
                    }
                }
            }
        }
    }
    fn random_unit(&mut self)->f32 {
        self.particle_rng=self.particle_rng.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.particle_rng as f64 / 4_294_967_296.0) as f32
    }
    fn snapshot(&self)->CardStateSnapshot { CardStateSnapshot{items:self.items,alive:self.alive,texts:self.texts.clone(),scales:self.scales,rotations:self.rotations,count:self.count,selected:self.selected} }
    fn restore(&mut self,s:CardStateSnapshot) { self.items=s.items;self.alive=s.alive;self.texts=s.texts;self.scales=s.scales;self.rotations=s.rotations;self.count=s.count;self.selected=s.selected; }
    fn get(&self,i:u32)->Option<&Item>{if i<N as u32 && self.alive[i as usize]{Some(&self.items[i as usize])}else{None}}
    fn current(&self)->Option<Item>{if self.selected>=0 && self.alive[self.selected as usize]{Some(self.items[self.selected as usize])}else{None}}
    fn current_mut(&mut self)->Option<&mut Item>{if self.selected>=0{Some(&mut self.items[self.selected as usize])}else{None}}
}

