import init, { GifEncoder } from './pkg/card_core.js';

let encoder;
self.onmessage=async ({data})=>{
  try {
    if(data.type==='start'){
      await init();encoder=new GifEncoder(data.width,data.height);
      self.postMessage({type:'ready'});
    } else if(data.type==='frame'){
      encoder.add_frame(new Uint8Array(data.rgba),10);
      self.postMessage({type:'encoded'});
    } else if(data.type==='finish'){
      const bytes=encoder.finish();encoder.free();encoder=null;
      self.postMessage({type:'done',bytes:bytes.buffer},[bytes.buffer]);
    }
  } catch(error){self.postMessage({type:'error',message:String(error)});}
};
