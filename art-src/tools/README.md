# 畫像工具

把一張畫著十來個人的水墨畫，變成遊戲裡一個個會眨眼、說話、變老的半身像。遊戲不需要這裡的任何東西；要加人、換圖、修圖時才用。

## 準備（一次就好）

```bash
cd art-src/tools
./fetch.sh                      # 自己的 Python 環境與三個模型（約 260 MB，不進版本庫）
./env/bin/python prepare.py     # 母片放大（一張約一分鐘；可以只寫要用的那幾張）
./env/bin/python frame.py       # 每個人剪下來、擺正：fig/<名字>.npz（可以只寫名字或母片名）
./env/bin/python boatman.py && ./env/bin/python beds.py && ./env/bin/python whole.py && ./env/bin/python barehead.py && ./env/bin/python white.py    # 由別的畫改出來的：老船夫、喜袍、病榻、過了雷劫的胡三娘、摘了冠冕的皇帝、頭髮全白了的衍九
```

## 加一批新的人

1. 用 SpriteCook 畫一張（怎麼說，見下），存成 `art-src/<名字>.webp`，寫進 `art-src/spritecook-assets.json`。
2. `sheets.py` 加一行：幾欄幾列、由左到右由上到下是誰。
3. `prepare.py <母片>`，再 `marks.py <母片>` 找出每張臉的四百七十八個點（存進 `marks.json`），用 `lookmarks.py <輸出.png> [名字…]` 看點有沒有落在眼睛和嘴上。
4. `frame.py <母片>` 剪下來。用 `contact.py <輸出.png> <欄數> 名字…` 一起看，`zoom.py`、`grid.py` 看細處。白衣服被當成紙、背後有光暈、手裡冒煙的，在 `fit.json` 加一筆（`robe`、`halo`、`steam`、`gone`、`poly`）。
5. `hand.json` 每人一筆：
   - `loose`：會隨風動的地方，一塊一個 `[x, y, 橫半徑, 直半徑, 幅度, 快慢差]`，最多五塊；
   - `hair: 1`：頭髮會隨歲數變灰，另外 `beard`（鬍子的範圍）、`long`（長髮披在身上的範圍）、`only`／`nohair`（只在這裡找頭髮／這裡不是頭髮，帽子、頭巾、背帶要避開）；
   - `old: [向誰借皺紋, 深淺]`：沒寫就向老更夫借；女子向宋夫子借、淺一點；
   - `side`（臉朝哪邊）、`neck`、`blind`、`shut`、`still`、`speaks`。
   座標都是人像卡的單位（寬 330、高 372，眼睛在 160,128 附近）。
6. `export.py <遊戲的根目錄>`：寫出 `assets/faces/` 與 `src/art/portrait/painted.js`（約兩分鐘）。之後 `npm run build`（`pictures.json` 列著檔名），再 `npm test`。
7. `src/art/portrait/gallery.js`：把這些人的代用畫像（`AS`）拿掉，或加進 `KINDS`。

`old.py <輸出.png> <欄數> 名字…` 看某人老了的樣子。`title.py <資料夾>` 重做標題畫（去掉畫裡的鶴、做遠近與風的圖）。

## 怎麼說才畫得一樣

人物（一張 16:9，六欄兩列十二人，最便宜的品質就夠）：

> A character sheet of exactly 12 separate half-length portraits of different people, arranged in 6 columns and 2 rows, on a plain pure white background. Every person is shown from the waist up, upright, all at the same scale, head near the top of the cell, body and face turned slightly towards the right side of the picture, the lower end of each figure ending cleanly at the waist. Wide empty white gaps between them; nobody touches or overlaps a neighbour. Ancient Chinese clothing, fully dressed. Row 1, left to right: (1) … Row 2, left to right: (7) … No text, no letters, no numbers, no labels, no seal stamps, no frames, no grid lines, no scenery, no shadows on the background.

風格一欄每次都一樣：

> traditional Chinese ink and light colour figure painting: fine confident ink outlines of uneven thickness made with a soft brush, delicate expressive faces, restrained mineral pigments in translucent washes, soft light from the upper left

物品（五欄五列二十五樣）把開頭換成 `A sheet of exactly 25 separate hand-painted item icons, arranged in a strict grid of 5 columns and 5 rows …`，風格換成 `traditional Chinese ink and light colour painting: confident dark ink outlines of uneven thickness made with a soft brush, restrained mineral pigments in translucent washes, a little dry-brush texture, soft light from the upper left`。

只寫畫裡看得到的東西。遊戲的名字、專案、任何人的資料都不要寫進去。

## 模型從哪裡來

- 剪人：isnet-anime（rembg 專案的發布檔）
- 找五官：MediaPipe Face Landmarker
- 放大：Real-ESRGAN anime 6B

三個都只在這裡用，不隨遊戲散布。各自的授權以原專案為準。
