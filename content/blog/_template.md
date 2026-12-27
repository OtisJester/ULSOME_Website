---
title: "文章標題"
date: "2026-12-27" # 顯示日期（也是預設的排程發佈日期，以台灣時間 00:00 計算）
# publishAt: "2027-01-05T09:00:00+08:00" # 選填：指定精確排程時間（需為 draft: false 才會排程自動發佈）
summary: "一兩句簡短摘要，會顯示在列表與社群預覽卡片。"
lang: "zh" # "zh" | "en"
tags: ["devlog", "design"]
draft: true # true = 草稿（正式建置不發佈）；false + 未來日期 = 排程中
relatedGame: "" # 選填，對應 src/locales/dictionary.ts 裡的遊戲 id（例如 loopline、chrono-echo、ring-toss、outnumbered、super-real-ai）
---

在這裡使用標準 Markdown 撰寫內容。支援 **GFM 語法**（表格、任務清單、程式碼區塊、刪除線等）。

## 小標題範例

- 檔名即網址：例如 `my-first-post.md` 會生成 `/blog/my-first-post/`
- 以 `_` 開頭的檔案（例如本範本）與 `README.md` 不會被發佈
- 本地預覽（`npm run dev`）會顯示草稿與排程文章；正式建置（`npm run build`）只會發佈 `draft: false` 且已到期的文章
- 可執行 `npm run blog:status` 查看所有文章狀態與排程時間
