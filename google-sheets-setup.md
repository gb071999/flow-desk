# Flow Desk Google Sheets 串接設定

## 1. 建立 Google Sheet

我已幫你建立 Google Sheet：

`https://docs.google.com/spreadsheets/d/1UeDFDKjcd75WdRuiZt0RRdn7cvFbvQVfh20uoAvbQMk`

在這份 Sheet 裡打開 `Extensions > Apps Script`。

## 2. 貼上 Apps Script

1. 打開本資料夾的 `google-apps-script.gs`。
2. 複製全部內容，貼到 Apps Script 的 `Code.gs`。
3. 在 Apps Script 左側齒輪 `Project Settings` 裡，打開 `Show "appsscript.json" manifest file in editor`。
4. 回到左側檔案，打開 `appsscript.json`，把本資料夾的 `appsscript.json` 內容貼進去。
5. 如果 Apps Script 是從該 Sheet 裡開啟，可以保持：
   `const SPREADSHEET_ID = "";`
6. 建議設定管理金鑰：
   `const ADMIN_SECRET = "你自己設定的一串密碼";`
7. 儲存。

新版會自動建立或補齊這些工作表：`Categories`、`Projects`、`Tasks`、`DeletedProjects`、`DeletedTasks`、`Meta`。如果舊資料沒有分頁或排序欄位，Apps Script 會補上欄位並保留原本資料。

## 3. 部署 Web App

1. 點 `Deploy > New deployment`。
2. Type 選 `Web app`。
3. Execute as 選 `Me`。
4. Who has access 可先選 `Anyone with the link`。
5. 部署後複製 Web App URL。

## 4. 回到 app 設定

1. 打開 `admin.html` 或 `workflow-tracker.html?mode=admin`。
2. 點「雲端設定」。
3. 貼上 Web App URL。
4. 模式選「管理模式」。
5. 管理金鑰填入 Apps Script 裡的 `ADMIN_SECRET`。
6. 按「儲存設定」。
7. 按「同步」把目前資料寫到 Sheet。

## 5. 給主管唯讀網址

給主管：

`viewer.html`

或 GitHub Pages 上的：

`https://你的帳號.github.io/你的repo/viewer.html`

主管版會強制 `mode=viewer`，只能讀取資料，不能新增、編輯、刪除或同步寫入。

目前 `viewer.html` 預設只顯示 `cat-work` 工作分頁。若要讓主管看別的分頁：

1. 在管理版打開該分頁的「編輯分頁」。
2. 勾選「主管唯讀網址可看到這個分頁」。
3. 把主管網址改成 `workflow-tracker.html?mode=viewer&tab=分頁ID`。
