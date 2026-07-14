# Flow Desk

日常工作與專案進度追蹤 app。

## 網址

- 管理版：`workflow-tracker.html?mode=admin`
- 唯讀版：`viewer.html`
- 工作分頁唯讀：`workflow-tracker.html?mode=viewer&tab=cat-work`

## 上傳到 GitHub Pages

1. 在 GitHub 建立一個新的 repository。
2. 上傳這個 `publish` 資料夾裡的所有檔案。
3. 到 repository 的 `Settings > Pages`。
4. Source 選 `Deploy from a branch`。
5. Branch 選 `main`，資料夾選 `/root`。
6. 儲存後等待 GitHub 產生 Pages 網址。

## 權限提醒

主管請只分享 `viewer.html` 或 `workflow-tracker.html?mode=viewer&tab=cat-work`。

管理版可以編輯資料。若要避免別人寫入 Sheet，請在 Apps Script 設定 `ADMIN_SECRET`，並只在自己的管理版雲端設定裡填入管理金鑰。

目前 app 已內建 Google Apps Script Web App URL，所以第一次打開 GitHub Pages 時可以直接載入雲端資料。若之後重新部署 Apps Script 並取得新 URL，請同步更新 `workflow-tracker.html` 裡的 `DEFAULT_CLOUD_ENDPOINT`。
