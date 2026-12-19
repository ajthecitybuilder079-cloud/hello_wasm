use std::collections::HashMap;
use wasm_bindgen::prelude::*;

// GIF89a, a global 3:3:2 RGB palette, and GIF's LSB-first LZW codes.
#[wasm_bindgen]
pub struct GifEncoder {
    width: u16,
    height: u16,
    bytes: Vec<u8>,
}

#[wasm_bindgen]
impl GifEncoder {
    #[wasm_bindgen(constructor)]
    pub fn new(width: u16, height: u16) -> Result<GifEncoder, JsValue> {
        if width == 0 || height == 0 { return Err(JsValue::from_str("Invalid dimensions")); }
        let mut bytes = b"GIF89a".to_vec();
        bytes.extend_from_slice(&width.to_le_bytes());
        bytes.extend_from_slice(&height.to_le_bytes());
        bytes.extend_from_slice(&[0xF7, 0, 0]);
        for i in 0..256u16 {
            bytes.extend_from_slice(&[
                (((i >> 5) & 7) * 255 / 7) as u8,
                (((i >> 2) & 7) * 255 / 7) as u8,
                ((i & 3) * 255 / 3) as u8,
            ]);
        }
        // NETSCAPE2.0, loop forever.
        bytes.extend_from_slice(b"\x21\xFF\x0BNETSCAPE2.0\x03\x01\x00\x00\x00");
        Ok(Self { width, height, bytes })
    }

    pub fn add_frame(&mut self, rgba: &[u8], delay_cs: u16) -> Result<(), JsValue> {
        let pixels = self.width as usize * self.height as usize;
        if rgba.len() != pixels * 4 { return Err(JsValue::from_str("Invalid RGBA length")); }
        let indices: Vec<u8> = rgba.chunks_exact(4)
            .map(|p| (p[0] & 0xE0) | ((p[1] & 0xE0) >> 3) | (p[2] >> 6))
            .collect();
        self.bytes.extend_from_slice(&[0x21, 0xF9, 4, 4]);
        self.bytes.extend_from_slice(&delay_cs.max(1).to_le_bytes());
        self.bytes.extend_from_slice(&[0, 0, 0x2C, 0, 0, 0, 0]);
        self.bytes.extend_from_slice(&self.width.to_le_bytes());
        self.bytes.extend_from_slice(&self.height.to_le_bytes());
        self.bytes.extend_from_slice(&[0, 8]); // no local palette, minimum LZW code size
        let compressed = lzw(&indices);
        for block in compressed.chunks(255) {
            self.bytes.push(block.len() as u8);
            self.bytes.extend_from_slice(block);
        }
        self.bytes.push(0);
        Ok(())
    }

    pub fn finish(&mut self) -> Vec<u8> {
        self.bytes.push(0x3B);
        std::mem::take(&mut self.bytes)
    }
}

struct Bits { bytes: Vec<u8>, value: u32, count: u8 }
impl Bits {
    fn put(&mut self, code: u16, width: u8) {
        self.value |= (code as u32) << self.count;
        self.count += width;
        while self.count >= 8 {
            self.bytes.push(self.value as u8);
            self.value >>= 8;
            self.count -= 8;
        }
    }
    fn finish(mut self) -> Vec<u8> {
        if self.count > 0 { self.bytes.push(self.value as u8); }
        self.bytes
    }
}

fn lzw(data: &[u8]) -> Vec<u8> {
    const CLEAR: u16 = 256;
    const END: u16 = 257;
    let mut bits = Bits { bytes: Vec::new(), value: 0, count: 0 };
    let mut dict: HashMap<(u16, u8), u16> = HashMap::new();
    let mut width = 9;
    let mut next = 258u16;
    bits.put(CLEAR, width);
    let Some((&first, rest)) = data.split_first() else {
        bits.put(END, width); return bits.finish();
    };
    let mut prefix = first as u16;
    for &byte in rest {
        if let Some(&code) = dict.get(&(prefix, byte)) {
            prefix = code;
        } else {
            bits.put(prefix, width);
            // Decoder adds its entry one output code later than the encoder.
            if next == (1 << width) && width < 12 { width += 1; }
            if next < 4096 {
                dict.insert((prefix, byte), next);
                next += 1;
            } else {
                bits.put(CLEAR, width);
                dict.clear(); width = 9; next = 258;
            }
            prefix = byte as u16;
        }
    }
    bits.put(prefix, width);
    if next == (1 << width) && width < 12 { width += 1; }
    bits.put(END, width);
    bits.finish()
}
