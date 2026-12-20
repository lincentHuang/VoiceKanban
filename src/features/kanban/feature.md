# 📋 Feature: 看板與任務管理核心 (Kanban & Task Management)

## 1. 模組概述 (Overview & Purpose)
看板與任務管理是本系統的核心工作區。支援雙向卡片拖曳排序（DnD）、狀態列欄位拖曳重排（Column Reordering via Header Drag / Long Press）、最右側行內極速新增欄位、Lexorank 毫秒級高併發排序鍵、即時插入槽預覽（Drop Slot Placeholder Indicator）、自訂多欄位與 WIP 上限、多選批次操作，以及全功能的任務 CRUD 與詳細編輯彈窗。

---

## 2. 核心功能規格 (Core Capabilities)
1. **狀態列欄位拖曳重排 (Column DnD Reorder)**：
   - 支援抓住欄位 Header（或長按 200ms）進行水平平滑拖曳排序，即時預覽換位並持久化順序。
2. **最右側行內極速新增欄位 (Inline Column Creation)**：
   - 看板橫向末端提供「+ 新增欄位」卡片，行內輸入名稱 Enter 立即建立新狀態欄位。
3. **雙向卡片拖曳、幽靈佔位與素雅灰色預覽槽 (Bi-directional DnD, Ghost Card & Subtle Gray Drop Slot)**：
   - 拖曳卡片時，原始位置保持本體幽靈佔位（Ghost Placeholder，`opacity-35`），杜絕欄位高度瞬間塌陷所導致的跳動與版面位移。
   - 目標切入位置以**素雅灰色塊（Subtle Gray Drop Block）**呈現清晰插槽，高度適中（`h-12`），取代過粗線條或過大方塊。
   - 目標欄位維持常態優雅底色與邊框，不出現干擾性橘色高亮外框。
   - **跨欄拖曳極速頂部定位**：從其他欄位或收件匣拖入新欄位時，預覽插槽直接固定在最上方第一個（Index 0），放開後卡片精準成為第一項。
   - **同欄排序**：基於 `pointerWithin` 與卡片垂直中線（Midpoint Thresholding）幾何判定，拖至最頂端、兩張卡片縫隙或最底端皆能 100% 精準切入。
4. **Lexorank 排序引擎 (Lexorank Engine)**：
   - 任務排序鍵符合 Base36 字元規格，支援任意卡片間隙快速插入與重排。
5. **欄位管理、行內極速編輯與彈跳式圖示選擇器 (Column Management, Inline Rename & Popover Icon Picker)**：
   - **雙軌欄位重新命名**：
     - **標頭就地行內編輯 (Inline Edit)**：支援雙擊標頭文字或點擊懸停鉛筆圖示進入行內編輯輸入框（自動聚焦全選文字）；支援 `Enter` 儲存、`Escape` 取消還原、`Blur` 自動保存；空文字輸入防呆復原原名稱。
     - **選單動作整合**：`ColumnActionMenu` 新增「✏️ 重新命名列表」直接啟動該欄位行內編輯，並新增「⚙️ 管理所有欄位流程...」直通流程管理視窗。
   - **Popover 圖示選擇器 (`ColumnIconPicker`)**：點擊欄位標頭圖示或流程管理彈窗內圖示按鈕，即刻展開精緻 Popover 面板，支援直覺挑選 Emoji 或設為「無圖示 (純文字)」；更換圖示與名稱相互獨立保留不覆蓋。
   - **手勢防衝突隔離**：行內輸入框、編輯按鈕與圖示按鈕全面阻斷指標事件（`onPointerDown` stopPropagation），保證編輯打字時絕不誤觸發欄位 DnD 水平排序。
   - 欄位管理收斂於「看板管理」彈窗 (`BoardManagerModal`) 的「欄位流程」分頁，支援按住左側 `⋮⋮` 把手進行**垂直拖曳（Drag & Drop）直覺排序**，即時預覽並持久化。
   - 變更全欄位柔和淺色主題（清新淺綠、溫暖淺黃、晨曦淺橘、恬靜淺紫、柔霧淺藍、浪漫淺粉等）。
   - 支援刪除欄位與設定 WIP (Work-In-Progress) 數量上限，超過時呈現視覺警示。
6. **任務全屬性 CRUD (Task CRUD & Modals)**：
   - `AddTaskModal`：快速新增任務（標題、描述、優先級、到期日、標籤、預估時間）。
   - `EditTaskModal`：完整編輯器（含 Markdown 筆記、子任務清單 Checklist、色彩封面 Cover、附件、優先級標籤）。
7. **已完成任務底部折疊收合 (Collapsible Completed Tasks at Column Bottom)**：
   - 每個欄位自動將未完成與已完成任務分離，已完成任務自動沉底。
   - 具備簡約精緻的「已完成 (N)」折疊面板，預設折疊隱藏已完成任務，點擊箭頭或整條按鈕平滑展開。
   - 展開後完整顯示已完成卡片，支援點擊查看詳情與卡片拖曳排序。
8. **多選與批次操作 (Batch Actions & Mobile Responsive Bar)**：
   - 支援勾選多張卡片，底部浮動 `BatchActionBar` 提供批次移動欄位、批次變更優先級、**批次管理標籤 (`BatchTagMenu`)**、批次完成與批次刪除。
   - **批次標籤管理 (`BatchTagMenu`)**：點擊展開專屬標籤浮動面板，支援以關鍵字過濾既有標籤並即時建立全新標籤（內建中文注音輸入法 IME 保護）；針對已選取的任務顯示「全選 ✓ / 部分 – / 未選」三態識別，點擊一鍵批量套用或移除，並於面板底部彙整已套用標籤 Chip 供單鍵快速移除；標籤操作期間保留多選狀態，不突兀關閉操作列。
   - **手機版雙行響應式佈局**：小螢幕（`< sm`）下切換為圓角雙行卡片（Row 1：選取數量徽章、計數文字與「退出多選」按鈕；Row 2：移動至、優先級、標籤、未完成、完成、刪除等操作按鈕，標籤加上 `whitespace-nowrap` 防折行），桌機寬螢幕（`≥ sm`）則維持俐落單行膠囊列。
9. **手機版看板磁力滑動置中與邊緣懸停磁吸切換 (Mobile Scroll Snap & Edge Magnet Drag Navigation)**：
   - 手機小螢幕瀏覽時，看板容器啟用 `snap-x snap-mandatory`，各欄位 `w-[84vw] max-w-[320px] snap-center`，滑動時自動置中於畫面中央並保留兩側鄰欄邊緣預覽。
10. **展開與聚合工作流 (Expand & Aggregate Workflow)**：
    - **任務展開為欄位 (Expand Task to Column)**：在 `EditTaskModal` 詳細視窗中提供「🚀 展開為狀態欄位」按鈕。點擊後主任務標題升級為看板新欄位，其 Checklist 子任務全部提取轉化為該欄位內的獨立任務卡片（保留各自勾選完成狀態），原任務卡片安全移除。
    - **欄位聚合為任務 (Aggregate Column to Task)**：在 `ColumnActionMenu` 下拉選單中提供「📦 聚合為單一任務卡（移至收件匣）」選項。點擊後該狀態欄位名稱轉化為新任務卡片，欄內所有任務卡片轉化為 Checklist 子清單（保留完成狀態），原卡片深層屬性（標籤、到期日、備註）結構化彙整於新任務 Markdown 描述中（零資料遺失），新任務卡片直接存入收件匣（Inbox）並自動開啟收件匣側欄供檢視，原欄位與其內部任務安全除役。
11. **手機端欄位底部與浮動 Dock 安全避讓 (Mobile Dock Clearance & Safe Area)**：
    - 主畫布容器與收件匣內容區配置精準內距 `pb-[54px] sm:pb-16`，徹底消除手機版（`< sm`）因無效類別或高度計算缺失導致欄位底部卡片、「已完成 (N)」折疊條及「+ 新增卡片」按鈕與底部浮動 Dock (`BottomDock`)、語音 FAB 互相疊合的問題。
    - 支援 iOS / Android 原生 Safe Area Insets 避讓，確保卡片內容滾動到底時完整可視且 100% 易於點擊。

---

## 3. 元件架構 (Components Hierarchy)
```text
src/features/kanban/
├── components/
│   ├── BoardCanvasContainer.tsx   # 看板主畫布容器 (支援視圖切換與篩選)
│   ├── KanbanContainer.tsx        # 看板欄位橫向滾動容器 (含 Scroll Snap、拖曳邊緣磁吸翻頁與行內新增欄位)
│   ├── KanbanColumn.tsx           # 單一欄位容器 (包含標頭拖曳把手、行內標題編輯、圖示挑選、未完成與已完成折疊)
│   ├── TaskCard.tsx               # 單一任務卡片 (支援優先級、標籤、封面、子任務進度、到期狀態)
│   ├── AddTaskModal.tsx           # 新增任務彈窗
│   ├── EditTaskModal.tsx          # 編輯任務彈窗 (完整屬性編輯、子任務排序、展開為獨立欄位)
│   ├── BatchActionBar.tsx         # 多選批次操作懸浮列
│   ├── ColumnIconPicker.tsx       # 獨立欄位圖示 Popover 選擇器 (支援 Emoji 與純文字)
│   ├── ColumnActionMenu.tsx       # 欄位選單分流：桌機為下拉選單，手機 (<640px) 改用 ColumnActionSheet 底部彈出面板
│   └── ColumnManagerModal.tsx     # 欄位管理與自訂彈窗 (含 Popover 圖示選擇器、無圖示支援、垂直拖曳排序)
├── index.ts                       # 模組統一出口
└── feature.md                     # 功能規格與驗收標準文檔
```

---

## 4. UI 5 種狀態規範 (5 UI States)
- **Loading**：看板資料初始載入或同步時呈現骨架屏（Skeleton Loader）。
- **Empty**：欄位無待辦任務時顯示優雅提示（如「所有待辦皆已完成 ✨」）或簡潔 Empty 區域。
- **Error**：操作失敗時 Toast 提示並自動還原樂觀更新（Optimistic Rollback）。
- **Success**：任務標記完成、批次操作、欄位新增、重排、展開為欄位或聚合為任務卡片完成時給予彩帶特效（Confetti）或震動反饋。
- **Active**：已完成區塊點擊平滑展開/收合，卡片或欄位拖曳中呈現 3D 浮空 `DragOverlay`，目標位置呈現高亮與預覽插槽；拖曳靠近邊緣時顯示動態微光導引。

---

12. **看板管理彈窗與安全刪除防呆 (Board Manager Modal & Safe Deletion)**：
    - **統一看板管理入口 (`BoardManagerModal`)**：原「狀態流程管理」彈窗擴充為「看板管理」，以分頁 (Tabs) 整合四大區塊：
      1. **欄位流程**：沿用原欄位拖曳排序、增減與命名。
      2. **一般設定**：看板名稱、Emoji 圖示（或純文字）與描述，並內建「危險區域」刪除看板入口。
      3. **共享協作**：顯示目前共享狀態與協作成員預覽，並可一鍵開啟 `ShareBoardModal` 管理邀請代碼與成員角色。
      4. **背景外觀**：提供 6 組預設漸層背景色（極光紫、深海藍、暮色橘、森林綠、極夜黑、糖果粉）套用於看板畫布，選擇後同步至 Store 與 Firestore。
      彈窗標頭同時顯示看板圖示、名稱與是否共享中徽章，切換分頁不遺失未儲存的編輯內容，點擊「完成」統一提交所有分頁的變更。
    - **精簡看板切換選單 (`BoardSwitcherMenu`)**：下拉選單移除逐項「✏️ 編輯」「🗑️ 刪除」快捷鍵與獨立編輯鉛筆按鈕，僅保留看板清單（含共享徽章）、切換、拖曳左側 ⋮⋮ 調整看板順序、新增看板與加入協作入口；編輯與刪除統一收斂至「看板管理」彈窗處理。
    - **精簡看板 Header**：移除獨立的「編輯看板」與「自訂流程欄位」按鈕，合併為單一「看板管理」入口（桌機寬版工具列圖示 / 手機版更多選單）。
    - **看板刪除安全防呆 (`DeleteBoardConfirmModal`)**：
      - 當系統僅剩最後 1 個看板時，刪除按鈕自動停用或提示不可刪除，確保核心看板資料完整。
      - 刪除前提示明確之確認 Modal（含看板名稱、涵蓋之任務數量、不可復原警告）。
      - 刪除目前正在使用的看板時，系統自動將作用看板切換至剩餘看板中的首個，並安全清理所屬任務後同步雲端。

---

## 3. 元件架構 (Components Hierarchy)
```text
src/features/kanban/
├── components/
│   ├── BoardCanvasContainer.tsx     # 看板主畫布容器 (支援視圖切換與篩選)
│   ├── KanbanContainer.tsx          # 看板欄位橫向滾動容器 (含 Scroll Snap、拖曳邊緣磁吸翻頁與行內新增欄位)
│   ├── KanbanColumn.tsx             # 單一欄位容器 (包含標頭拖曳把手、行內標題編輯、圖示挑選、未完成與已完成折疊)
│   ├── TaskCard.tsx                 # 單一任務卡片 (支援優先級、標籤、封面、子任務進度、到期狀態)
│   ├── AddTaskModal.tsx             # 新增任務彈窗
│   ├── EditTaskModal.tsx            # 編輯任務彈窗 (完整屬性編輯、子任務排序、展開為獨立欄位)
│   ├── DeleteBoardConfirmModal.tsx  # 看板刪除確認彈窗 (包含任務計數警告與最後看板保護)
│   ├── BatchActionBar.tsx           # 多選批次操作懸浮列
│   ├── batch/                       # 批次操作子元件 (BatchMoveMenu, BatchPriorityMenu, BatchTagMenu, BatchActionButtons 等)
│   │   └── BatchTagMenu.tsx         # 多選批次標籤操作面板 (含搜尋過濾、新建標籤、三態指示器)
│   ├── ColumnIconPicker.tsx         # 獨立欄位圖示 Popover 選擇器 (支援 Emoji 與純文字)
│   ├── ColumnActionMenu.tsx         # 欄位選單分流：桌機為下拉選單，手機 (<640px) 改用 ColumnActionSheet 底部彈出面板
│   ├── BoardManagerModal.tsx        # 看板管理彈窗 (取代原狀態流程管理，含分頁：欄位流程／一般設定／共享協作／背景外觀)
│   └── board-manager/               # 看板管理彈窗子元件 (Header、Tabs、各分頁內容、useBoardManagerModal Hook)
├── index.ts                         # 模組統一出口
└── feature.md                       # 功能規格與驗收標準文檔
```

---

## 4. UI 5 種狀態規範 (5 UI States)
- **Loading**：看板資料初始載入或同步時呈現骨架屏（Skeleton Loader）。
- **Empty**：欄位無待辦任務時顯示優雅提示（如「所有待辦皆已完成 ✨」）或簡潔 Empty 區域。
- **Error**：操作失敗時 Toast 提示並自動還原樂觀更新（Optimistic Rollback）。
- **Success**：任務標記完成、批次操作、欄位新增、重排、看板改名/刪除完成時給予震動或視覺反饋。
- **Active**：已完成區塊點擊平滑展開/收合，卡片或欄位拖曳中呈現 3D 浮空 `DragOverlay`，目標位置呈現高亮與預覽插槽；拖曳靠近邊緣時顯示動態微光導引。

---

## 5. 驗收標準 (Acceptance Criteria, AC)
- [x] **AC-KANBAN-1**：狀態列欄位支援 Header 拖曳與長按橫向重排，順序即時更新並持久化至 store 與雲端。
- [x] **AC-KANBAN-2**：看板最右側具備行內「+ 新增欄位」功能，可快速自訂名稱、圖示與顏色。
- [x] **AC-KANBAN-3**：跨欄與同欄拖曳卡片時即時顯示預覽插槽，放開後精確插入目標索引。
- [x] **AC-KANBAN-4**：快速揮動拖曳卡片不發生欄位亂跳或閃爍（防抖碰撞策略）。
- [x] **AC-KANBAN-5**：狀態管理彈窗 (`ColumnManagerModal`) 支援按住 `⋮⋮` 垂直拖曳（Drag & Drop）直覺調整欄位順序，即時連動看板與持久化。
- [x] **AC-KANBAN-6**：欄位圖示選擇器改為緊湊 Popover 彈窗，無向下箭頭佔位，並支援無圖示（純文字）設定。
- [x] **AC-KANBAN-7**：任務詳細編輯彈窗完整支援 Markdown 編輯、Checklist、標籤與附件。
- [x] **AC-KANBAN-8**：多選批次操作列功能（批次移動/刪除/改優先級）正常運作，且手機端（`< sm`）以雙行流暢佈局呈現，文字不跑版擠壓，桌機端保持單行膠囊列。
- [x] **AC-KANBAN-9**：欄位顏色套用於整個欄位容器背景與邊框，提供全新柔和淺色選項與高對比勾選識別。
- [x] **AC-KANBAN-10**：各欄位內已完成任務（`completed: true`）自動沉底至最下方，預設收合為「已完成 (N)」折疊面板，點擊流暢展開/收合並支援展開後查看與拖曳。
- [x] **AC-KANBAN-11**：手機版看板左右滑動具備磁力吸附自動置中（`snap-center`），拖曳卡片期間不卡頓且懸停邊緣約 1 秒平滑磁吸切換至下一欄/上一欄。
- [x] **AC-KANBAN-12**：拖曳卡片至目標卡片上下邊緣動態像素區域時精確判定插入點，頂部卡片上緣必定切入最上方（Index 0），底部卡片下緣必定切入最下方（Index Max），無需預留空白即可流暢插入。
- [x] **AC-KANBAN-13**：任務詳細編輯彈窗之子任務待辦清單維持極簡純淨外觀（無多餘把手與箭頭），支援長按 500ms 進行垂直上下拖曳排序，短按快速勾選完成，資料即時持久化與雲端同步。
- [x] **AC-KANBAN-14**：任務詳細視窗支援「展開為狀態欄位（Expand）」將卡片及子任務升級為新欄位與獨立卡片；欄位選單支援「聚合為單一任務卡（Aggregate）」將欄位收斂為收件匣內之單一任務卡片並安全保全深層屬性。
- [x] **AC-KANBAN-15**：桌機版支援在看板畫布空白處、欄位間隙按住滑鼠左鍵自由拖曳滑動（Pan/Scroll），即時 1:1 移動並帶有釋放慣性滑行，與卡片及欄位拖曳、按鈕互動完全隔離防衝突。
- [x] **AC-KANBAN-16**：**安全任務刪除防呆與全平台確認 Modal 一致性 (Safe Task Deletion & Unified Confirmation Modal)**：
  - 卡片本體與各檢視（`TaskCard` 直式卡片、橫列模式、`TableView`、`ListView`）全面移除直接裸露的未確認刪除按鈕，杜絕滑鼠/觸控誤點造成任務誤刪。
  - 任務刪除收斂為兩大安全入口：
    1. 進入卡片詳情頁（`EditTaskModal`）點擊頂部工具列刪除圖示。
    2. 透過批次選取列（`BatchActionBar`）點擊批次刪除圖示。
  - 刪除防呆確認 Modal 於桌機端（Desktop）與手機端（Mobile）維持完全一致的中央彈出視窗（含暗色半透明遮罩、不可復原警告文案、紅色確認與取消按鈕），修復桌機版先前因 `fixed` 座標與 `overflow-hidden` 裁切導致確認視窗無法顯示之問題。
  - 支援 ESC 鍵與點擊遮罩即時取消關閉確認視窗。
  - 雲端同步層（`syncService`）徹底抹除已刪除任務鍵值，杜絕 Firestore `merge: true` 導致已刪除任務被雲端重疊復活之異常。
  - 任務詳細視窗以任務 ID 為 key 重新掛載，刪除確認、封面選擇、移動與展開確認等子視窗狀態不會殘留至下一張卡片（修正刪除後開啟其他任務又跳出刪除確認）；點擊刪除確認外圍僅取消刪除、不連帶關閉任務視窗，預設焦點落在「取消」。
- [x] **AC-KANBAN-17**：**手機端欄位底部與浮動 Dock 安全避讓 (Mobile Column Bottom Dock Clearance & Safe Area)**：
  - 看板主畫布視圖容器與收件匣內容區配置 `pb-[54px] sm:pb-16`，修復先前無效類別導致手機端 0 邊距重疊之問題。
  - 欄位內部之最後一張卡片、已完成任務折疊條（`visibleCompletedTasks`）以及欄位底部「+ 新增卡片」按鈕在各手機尺寸下均 100% 完整露出於浮動 Dock 及語音 FAB 之上，零重疊、易點擊，背景自然透出漸層。
- [x] **AC-KANBAN-18**：**統一看板管理彈窗與精簡入口 (Unified Board Manager Modal & Simplified Entry Points)**：
  - 原「狀態流程管理」彈窗更名為「看板管理」(`BoardManagerModal`)，並以分頁整合欄位流程、一般設定（名稱/圖示/描述）、共享協作（狀態、成員預覽、開啟 `ShareBoardModal`）與背景外觀（6 組預設漸層）。
  - 彈窗標頭顯示看板圖示、名稱與共享中徽章；一般設定分頁內建「危險區域」刪除看板入口，觸發 `DeleteBoardConfirmModal`。
  - `BoardSwitcherMenu` 移除逐項編輯／刪除快捷鍵與獨立編輯鉛筆按鈕，看板 Header 移除獨立「編輯看板」與「自訂流程欄位」按鈕，統一收斂為單一「看板管理」入口。
  - `DeleteBoardConfirmModal` 具備刪除防呆（顯示任務數量警告），最後 1 個看板禁用刪除，刪除啟用中看板自動切換至剩餘第一個看板並清理關聯任務與雲端同步。



- [x] **AC-KANBAN-19**：**手機版不提供欄位拖曳換位 (No Column Drag on Mobile)**：
  - 手機（`< 640px`）上欄位標頭不顯示 `⋮⋮` 拖曳把手，長按也不會拖起整個欄位；欄位順序只在「看板管理 → 欄位流程」裡調整。卡片仍可拖進欄位。
  - 桌機維持標頭拖曳重排；欄位拖曳的碰撞判定只比對「欄位」並以游標水平位置決定落點。
- [x] **AC-KANBAN-20**：**欄位移動／複製到其他看板 (Move / Copy Column to Another Board)**：
  - 欄位選單（桌機下拉子選單「移動列表到其他看板」「複製列表到其他看板」、手機底部面板「移動或複製到其他看板」）可把整個欄位連同卡片移到或複製到其他看板。
  - **共享（群組）看板的欄位只能複製出去，不能移動出去**；個人看板的欄位可以移動或複製進共享看板。看板只剩一個欄位時也只能複製。
  - 只列出目前使用者有編輯權限的目標看板（檢視者角色的共享看板不會出現）。
  - 欄位進入新看板時一律換新欄位 id；移動保留卡片 id，複製則產生新卡片 id。
  - 目標為共享看板時，先讀取雲端最新欄位再附加（`appendColumnToSharedBoard`），不以本機可能過期的資料覆蓋其他成員的內容。
  - **移動**完成後停留在原看板、不切換畫面；**複製**完成後自動切換到目標看板並捲動到新欄位。
- [x] **AC-KANBAN-21**：**多選批次標籤功能 (Batch Tag Management)**：
  - 勾選多張卡片後，浮動操作列提供「標籤」按鈕與向上彈出選單（`BatchTagMenu`）。
  - 支援關鍵字即時搜尋既有標籤與建立新標籤（支援中文注音輸入法組字防重複送出保護）。
  - 針對當前選取卡片提供全選（`✓`）、部分選取（`–`）、未選取三種狀態指示，點擊可快速切換。
  - 點擊新增或切換標籤時，所屬變更即時批次套用至所有已選任務並自動觸發雲端同步（`triggerSync`）。
  - 標籤操作期間保持卡片選取狀態，不強制關閉選取列；支援 ESC 鍵先關閉標籤面板，再按關閉多選。
- [x] **AC-KANBAN-22**：**任務詳情標籤管理極速下拉與介面精簡 (Task Detail Inline Tag Combobox & Clean Interface)**：
  - 在卡片詳細編輯視窗（`EditTaskModal`）的「標籤管理」區塊：
  - **標頭介面精簡**：移除右上角冗餘的「管理標籤」按鈕，標頭純淨呈現 `🏷️ 標籤管理`。
  - **點擊即展下拉**：點擊或聚焦「輸入標籤按 Enter...」輸入框時，下方直接展開目前既有標籤下拉面板。
  - **標籤清單與即時建立**：
    - 下拉面板列出全工作區既有標籤、使用頻率計數與勾選狀態（已選中為橘色核取方塊）。
    - 點選標籤即刻切換選取／取消，保持輸入框聚焦可連續選取。
    - 支援即時關鍵字過濾；若輸入非既有標籤名稱，呈現「+ 建立『xxx』」選項，按 Enter 或點擊「新增」或點擊建立選項皆能即時建立並套用。
    - 支援中文輸入法（IME）組字中防抖保護（`e.nativeEvent.isComposing`）。
    - 點擊面板外圍或按 ESC 鍵即刻收合面板。
  - **提示文案精簡**：徹底移除舊版「尚未加上標籤 — 點擊瀏覽既有標籤」冗餘提示文字；當任務已套用標籤時，於下方呈現標籤 Chip 清單（含單鍵移除 `×`）。


