# Orbit CRM · 客戶管理系統

[商機看板](https://jacky33226.github.io/web-20261230-orbit-crm/) · [客戶](https://jacky33226.github.io/web-20261230-orbit-crm/#people) · [跟進](https://jacky33226.github.io/web-20261230-orbit-crm/#tasks) · [報價](https://jacky33226.github.io/web-20261230-orbit-crm/#quotes) · [分析](https://jacky33226.github.io/web-20261230-orbit-crm/#reports)

## 操作方式

1. 以 14 組虛構客戶和商機開始。從客戶管理新增公司、聯絡人、電話與電子郵件，再從詳情新增同一客戶的商機。新增時選定歸屬客戶，既有商機的客戶關聯固定。
2. 看板可拖曳，亦可用鍵盤或手機開啟商機，選取階段並按變更階段。依負責人、文字、成交狀態篩選，依金額、日期或更新時間排序。已成交或失單的商機可以重新開啟。
3. 在商機下新增跟進任務。鈴鐺會列出本機日期今天到期與已逾期的待辦，完成後可復原。這是站內提醒，沒有系統通知。
4. 報價可以有多個品項，輸入正整數數量和單價，逐行相乘後加總為新台幣，報價總額上限為 999,999,999 元。可編輯、變更狀態或列印，亦可在列印視窗選擇另存 PDF。報價保留建立時的客戶和商機名稱，後續改名不追溯。狀態僅作紀錄，接受報價後須自行更新商機金額及成交狀態。
5. 成交分析採全部商機，成交率為已成交筆數除以已成交及已失單筆數總和。匯出 CSV 包含各階段所有商機，對可能被試算表當作公式的文字加上單引號。

本網站是單機示範。請使用虛構資料。資料保存在此瀏覽器的 IndexedDB，同一設定檔的分頁可同步更新，過期的編輯會遭拒絕。無後端、團隊登入、跨裝置同步、寄信或收款。清除網站資料會回到初始範例。介面提供繁中、英文、日文。自訂文字不自動翻譯。

## 選題

2026-12-30 查閱 Upwork 的[電商](https://www.upwork.com/freelance-jobs/e-commerce/) 3,333 件、[CRM](https://www.upwork.com/freelance-jobs/crm/) 1,290 件和[庫存管理](https://www.upwork.com/freelance-jobs/inventory-management/) 188 件分類樣本。類別會重疊，也有非網站工作，這些數字無法代表全球需求排名或每日新案數。本日依指定清單加做此題。

12 月 28 日的[客製 CRM 案](https://www.upwork.com/freelance-jobs/apply/Custom-CRM-Developer-for-Business-Automation_~022137624222971137742/)涵蓋客戶資料、商機、任務及報表。12 月 26 日的[銷售流程與跟進案](https://www.upwork.com/freelance-jobs/apply/CRM-Automation-Expert-Sales-Pipelines-Lead-Nurturing-SMS-Marketing_~022136861864461699823/)重視階段與後續行動。此示範將跟進、報價和成交分析串在同一筆商機下。

## 開發與測試

靜態網站直接由主目錄部署。以 Node.js 22+、Chrome 及 Python 3 驗證。在專案目錄執行下列指令，另開終端機跑測試。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

```sh
npm install --no-save --ignore-scripts --package-lock=false playwright-core@1.66.1 axe-core@4.14.1
node tests/flow.cjs http://127.0.0.1:8080/
node tests/flow.cjs https://jacky33226.github.io/web-20261230-orbit-crm/
```

[流程測試](tests/flow.cjs) 使用新的 Chrome 環境，檢查繁中、英文、日文，320、390、768、1024、1440 像素版面，抽測 axe、重整與跨分頁。尚未驗證 Safari、實體觸控設備和螢幕閱讀器。圖示來自 [Lucide 0.468.0](assets/LUCIDE-LICENSE.txt)。

測試另涵蓋拖曳、聯絡人搜尋、金額上限、逾期任務完成、報價加總、PDF 產出、保留舊報價、成交率、CSV、衝突拒絕與暫時性儲存失敗。

## 12 月 30 日複驗

任務按畫面顯示的版本核對，過期的提醒無法反轉已完成狀態或將刪除的任務轉為新增。報價儲存前重新比對客戶、聯絡人和商機名稱。資料變更時，保留草稿並列出新抬頭，確認後再儲存才會取得編號。期限須等於或晚於實際建立日期。編輯舊報價沿用原始建立日和抬頭。測試含多分頁修改、跨午夜儲存與過期歷史報價。
