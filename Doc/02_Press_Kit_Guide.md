# Press Kit 更新規則 (Press Kit Guide)

本文件說明 `/presskit/` 媒體資料頁的取材原則與更新步驟。之後換新素材、新增遊戲時照這份做。

## 1. 取材原則：少量精選

參考對象：[Sigono《OPUS: Prism Peak》Press Kit](https://www.sigono.com/presskit-opus-prism-peak)。媒體要的是「拿了就能用」的少量精選圖，不是 Steam 後台的全套素材。

| 區塊 | 放什麼 | 不放什麼 |
|---|---|---|
| 主視覺 | **2 張**：橫式主圖（1232×706）＋直式（748×896），中英文各一 | header 920×430、small 462×174、600×900 封面、3840 hero、page background |
| 截圖 | 6–8 張 1920×1080 實機截圖，中英文介面各一套 | 測試畫面、重複機制的截圖 |
| 預告片／GIF | 1 支預告片 MP4＋最多 4 張機制 GIF | 多個剪輯版本 |
| 標誌與圖示 | **不放** | 遊戲 logo、icon |

- 一律使用**最新一版**素材；新舊風格不可混放。某個尺寸沒有新版時，寧可不放，也不要用舊風格補上。
- 簡體中文（`zh_CN`）素材目前網站不使用（網站只有 `en`／`zh_TW`）。
- 例外：920×430 header **只產生縮圖**，因為首頁、作品頁與 Press Kit 列表的遊戲卡片拿它當封面（`src/locales/dictionary.ts`、`src/locales/presskit.ts` 的 `cover`）；它不顯示在主視覺區、也不進下載 zip。

## 2. 檔案位置

| 用途 | 位置 |
|---|---|
| 素材來源（唯讀） | 遊戲 repo，例：`D:\GameDev\setback\build\store\`（`capsules_v10_all/`、`screenshots_v3/`、`screenshots_v3_title/`、`steam_upload/05_trailer/v3/`、`steam_upload/06_gifs/`） |
| 產生腳本 | `scripts/build_presskit_<game>.py`，例：`scripts/build_presskit_forma_setback.py` |
| 網站上的素材 | `public/presskit/<game-id>/`（**由腳本擁有**，每次執行會整個刪掉重建，含 `zip/forma_setback_presskit.zip` 總包與中英文 `factsheet_*.txt`） |
| 頁面 | 手工頁：`src/app/presskit/<game-id>/page.tsx`；模板頁：`src/locales/presskit.ts` 的條目，經 `src/app/presskit/[id]/` 產生 |
| 遊戲卡片封面 | `src/locales/dictionary.ts`、`src/locales/presskit.ts` 的 `cover` |

## 3. 更新步驟（以 Forma Setback 為例）

1. **確認新素材**：看遊戲 repo 最新的 `build/store/capsules_v10_all/_verify/` 總覽圖、`screenshots_v3/`、`screenshots_v3_title/`（由 `tools/capture_title_shots.gd` 另存新資料夾產出，不覆蓋舊圖）、`steam_upload/05_trailer/v3/` 與 `steam_upload/06_gifs/`。
2. **備份**：腳本會先刪掉 `public/presskit/forma-setback/` 整個資料夾；執行前先複製一份到暫存位置。
3. **改腳本來源**：
   - 主視覺：`CAPS_DIR = STORE / "capsules_v10_all"`（`KEYART` 與 `CARD_THUMBS` 都從這裡取）。
   - 截圖：`SHOTS_DIR = STORE / "screenshots_v3"`、`GAMEPLAY_SHOTS` 清單與 `TITLE_SHOTS_DIR = STORE / "screenshots_v3_title"` 要和遊戲 repo 的檔名完全一致。
   - 預告片與 GIF：`TRAILER_DIR = STORE / "steam_upload" / "05_trailer" / "v3"`、`GIFS_DIR = STORE / "steam_upload" / "06_gifs"`。
   - 總壓縮包：`zip/forma_setback_presskit.zip` 會自動打包中英文資料表、4 張主視覺、9 張截圖與 4 張 GIF（不含 MP4 預告片，預告片維持獨立下載）。
4. **同步頁面清單**：`src/app/presskit/forma-setback/page.tsx` 的 `GAMEPLAY_SHOTS`、`GIFS`、`KEYART` 與文案／售價／連結要和腳本一致（輸出檔名不變就不用改）。
5. **執行**：
   ```powershell
   python scripts/build_presskit_forma_setback.py
   ```
   找不到來源檔會直接報錯中止——此時輸出資料夾已被刪，用第 2 步的備份還原或修好後重跑。
6. **本機檢查**：`npm run dev -- -p 3010`，打開 `/presskit/forma-setback/`：
   - 所有圖片載入正常（截圖區切換中英文介面都要看）。
   - 「全部下載」的 zip 都能下載。
   - 首頁、`/games/`、`/presskit/` 的遊戲卡片封面正常。
   - 用 `grep` 確認 `src/` 沒有引用已不存在的素材檔名。
7. **部署**：`npm run deploy:firebase`（會先 `next build` 靜態輸出到 `out/`，再上傳 Firebase Hosting）。

## 4. 新增一款遊戲的 Press Kit

- 優先用模板：在 `src/locales/presskit.ts` 新增一筆（`en`、`zh` 兩個語言都要），頁面會自動出現在 `/presskit/<id>/`。
- 需要特殊版面才建手工資料夾 `src/app/presskit/<id>/`，它會蓋過模板頁。
- 素材用新的 `scripts/build_presskit_<game>.py` 從遊戲 repo 拉取，同樣遵守第 1 節的取材原則；不要手動把檔案丟進 `public/presskit/`。
- 記得把新頁面加進 `public/sitemap.xml`。
