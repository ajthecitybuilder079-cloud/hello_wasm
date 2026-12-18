# 聖誕卡片編輯器：Rust + Wasm 局部移植

## 作業協作紀錄

- **切分原因：** 編輯狀態和少量操作可以集中在 Rust；Canvas、字體量測、座標轉換、事件與下載留 JS，避免每次游標移動都跨 Wasm 邊界，也避免把 DOM/Canvas 抽象搬進 Rust。
- **容易出錯：** JS 描述表與 Rust 元素索引順序不一致；顏色索引與十六進位色碼表不同步；刪除後陣列索引位移；剪貼簿是否在重置時清空；UTF-8 中文字串若搬進核心會增加序列化與字型處理複雜度；座標使用 i16 有範圍上限；Canvas CSS 尺寸與 800×600 backing store 的縮放必須一致。
- **效能實際變化：** 本範例只有 18 個元素，線性查找與 JS 陣列操作原本就很快；移植後通常不會有可感知的畫面加速，Wasm 初始化和 JS/Wasm 呼叫反而增加少量成本。只有大量物件或較重的純計算才較可能受益。
- **體積實際變化：** `opt-level=z`、LTO、單一 codegen unit、strip、abort panic 可縮小 release 輸出，但 `wasm-bindgen` runtime/仍有固定成本。本專案目前不提供預設大小數字；以實際編譯後 `.wasm` 和 gzip 檔測量並記錄環境。若只移植十幾個物件的狀態操作，Wasm 很可能比原本新增的 JS 邏輯更大。

 python -m http.server 8765
 http://localhost:8765/
 
  python -m http.server 8766，
  http://localhost:8766/
