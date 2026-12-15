# 聖誕卡片編輯器：Rust + Wasm 局部移植

以你提供的 `christmas-card-editor.html` 為基礎。Rust 核心使用固定長度陣列與整數色盤索引，管理元素座標、鎖定/選取狀態、刪除、剪下/複製/貼上和重置。Canvas 繪圖、文字寬度 hit-test、DOM、指標/鍵盤事件與 JPG 匯出仍由 JavaScript 負責。

## 編譯

需先安裝 Rust 的 `wasm32-unknown-unknown` target 與 wasm-pack：

```powershell
rustup target add wasm32-unknown-unknown
wasm-pack build --target web --release
```

輸出在 `pkg/`，主要檔案是 `pkg/card_core_bg.wasm`。PowerShell 檢查大小：

```powershell
(Get-Item .\pkg\card_core_bg.wasm).Length
```

用 gzip 做部署傳輸大小估算：

```powershell
gzip -k .\pkg\card_core_bg.wasm
(Get-Item .\pkg\card_core_bg.wasm.gz).Length
```

在 HTML module 中載入：

```js
import init, { Editor } from './pkg/card_core.js';
await init();
const editor = new Editor();
```

要接線現有檔案，將 JS 的 `elements` 狀態替換為 `editor`；繪圖時從 `count()`, `x(i)`, `y(i)`, `color(i)` 讀資料。依固定模板索引維護純 JS 的形狀/文字描述，拖曳命中後呼叫 `select(index)`，拖曳移動可在 pointerup 呼叫一次 `move_by(dx,dy)`，避免 pointermove 每幀往返。工具列呼叫 `delete/cut/copy/paste/set_color/reset`，操作成功後重繪。模板索引 0–17 對應原檔 `originalElements` 順序。

本核心為了體積上限將容量設為 18 個元素；刪除後可貼回，但超過容量時貼上會回傳 false。若未來要新增圖形，增加容量並同步 JS 的 shape 描述表。

## 作業協作紀錄

- **切分原因：** 編輯狀態和少量操作可以集中在 Rust；Canvas、字體量測、座標轉換、事件與下載留 JS，避免每次游標移動都跨 Wasm 邊界，也避免把 DOM/Canvas 抽象搬進 Rust。
- **容易出錯：** JS 描述表與 Rust 元素索引順序不一致；顏色索引與十六進位色碼表不同步；刪除後陣列索引位移；剪貼簿是否在重置時清空；UTF-8 中文字串若搬進核心會增加序列化與字型處理複雜度；座標使用 i16 有範圍上限；Canvas CSS 尺寸與 800×600 backing store 的縮放必須一致。
- **效能實際變化：** 本範例只有 18 個元素，線性查找與 JS 陣列操作原本就很快；移植後通常不會有可感知的畫面加速，Wasm 初始化和 JS/Wasm 呼叫反而增加少量成本。只有大量物件或較重的純計算才較可能受益。
- **體積實際變化：** `opt-level=z`、LTO、單一 codegen unit、strip、abort panic 可縮小 release 輸出，但 `wasm-bindgen` runtime/膠水仍有固定成本。本專案目前不提供預設大小數字；以實際編譯後 `.wasm` 和 gzip 檔測量並記錄環境。若只移植十幾個物件的狀態操作，Wasm 很可能比原本新增的 JS 邏輯更大。
- **結論：** 這次移植的主要價值是練習 Rust/Wasm 邊界及建立可重用核心，而非讓迷你編輯器更快。衡量時同時記錄原始 JS、`.wasm`、gzip 大小及冷啟動時間。
