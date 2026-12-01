# 專案進度紀錄（PROGRESS.md）

## 2026-12-01
### 今日完成項目
* 依 `project-workflow` 完成專案初始化（建立 `src/`、`assets/images/`、`docs/`、`.gitignore`、`README.md` 與 GitHub Pages 自動部署設定檔）。
* 依 `notebooklm-source` 完整匯入《英語單字闖關遊戲專案》之國一 Unit 1～6 與國二 Unit 1～6 單字集。
* 完成挑戰者名字不當字詞與諧音過濾機制。
* 完成「打地鼠、射飛鏢、貪食蛇、接水果」四大互動關卡、緊張背景音樂合成器與 0～10 星評價結算系統。
* 新增「🐢 慢速（預設）／ 🚶 標準 ／ ⚡ 快速」三段即時速度切換功能，大幅放慢打地鼠停留節奏（預設 5.2 秒＋縮回預告）、貪食蛇移動速度（預設 420ms／格＋中央安全巡航跑道），並加入螢幕更新率 `dt` 物理校正。
* 串接 Google Apps Script Web App 雲端學習紀錄回傳機制（`src/config.js`、`src/reporter.js`、`docs/GAS_BACKEND.gs`），自動於每關結算非同步寫入「作答紀錄」與「錯題明細（含誘答選項與逾時原因）」，並支援離線暫存補傳。

### 待確認／下一步建議
* 於瀏覽器實測四大關卡操作手感與音量平衡。
* 視需求建立 GitHub 遠端儲存庫並啟用 GitHub Pages 線上連結供學生遊玩。
