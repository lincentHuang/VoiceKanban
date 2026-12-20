# Progress

- 2026-10-11：列表選單新增「匯出為 Markdown (.md)」與「複製為 Markdown」，把整欄卡片（標籤、日期、連結、備註、子清單）整理成一份 md（src/features/kanban/utils/columnMarkdown.ts、column-action-menu/useColumnActions.ts）
- 2026-10-11：列表選單新增「從 Markdown 匯入」，可貼上或選 .md 檔，選擇「加入」或「直接覆蓋」；解析器支援本 App 匯出格式與一般 ## 標題／清單（src/features/kanban/utils/columnMarkdownImport.ts、column-action-menu/ColumnImportMarkdownDialog.tsx、useKanbanStore.ts importTasksToColumn）
- 2026-11-01：修正上傳檔案無法跨裝置：已登入一律存 R2、失敗顯示原因、超過 4MB 的圖片自動壓縮、開放 Office／ZIP 類型（uploadUtils.ts、api/upload/route.ts、附件／封面／編輯器元件）
- 2026-11-02：附件支援 25MB：新增 presign 直傳 R2、上傳進度、全站 9GB 上限，並抽出共用上傳規則（api/upload/presign/route.ts、uploadPolicy.ts、r2Storage.ts、uploadUtils.ts）
- 2026-12-20：移動列表到其他看板後改為停留在原看板，不再自動切換（複製維持跳轉）（column-action-menu/useColumnActions.ts）
- 2026-12-20：看板切換選單可拖曳 ⋮⋮ 調整看板順序，順序隨帳號同步（board-canvas/BoardSwitcherList.tsx、core/utils/boardOrder.ts、useKanbanStore.ts、syncService.ts）
