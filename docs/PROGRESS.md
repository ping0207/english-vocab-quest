# 專案進度紀錄（PROGRESS.md）

## 2026-12-01（收工紀錄）

### 今日完成項目
* 依 `project-workflow` 完成專案初始化（建立 `src/`、`assets/images/`、`docs/`、`.gitignore`、`README.md` 與 GitHub Pages 自動部署設定檔）。
* 依 `notebooklm-source` 完整匯入《英語單字闖關遊戲專案》之國一 Unit 1～6（196 字）與國二 Unit 1～6（249 字）共 445 個單字集。
* 完成挑戰者名字不當字詞、歧視、色情暴力與注音／數字諧音過濾機制。
* 完成「打地鼠、射飛鏢、貪食蛇、接水果」四大互動關卡、Web Audio API 背景音樂合成器、英文語音朗讀與 0～10 星評價結算系統。
* 新增「🐢 慢速（預設）／ 🚶 標準 ／ ⚡ 快速」三段即時速度切換功能，並加入螢幕更新率 `dt` 物理校正與貪食蛇中央安全巡航跑道。
* 串接 Google Apps Script Web App 雲端學習紀錄回傳機制（`src/config.js`、`src/reporter.js`、`docs/GAS_BACKEND.gs`），自動寫入「作答紀錄」與「錯題明細（含誘答選項與逾時原因）」，並支援離線暫存補傳。
* 完成 GitHub 遠端儲存庫建立與 GitHub Pages 自動部署上線：
  * 儲存庫：`https://github.com/ping0207/english-vocab-quest`
  * 公開遊戲網址：`https://ping0207.github.io/english-vocab-quest/`

### 下次待辦建議
* 實際讓學生透過平板／電腦試玩，觀察 Google 試算表回收之「錯題明細」高頻誘答字。
* 未來若有國三或新學期單字 CSV，可依相同格式擴充至 `src/vocab-data.js`。
* 可視課堂需求評估新增「本關錯題單獨重練模式」。
