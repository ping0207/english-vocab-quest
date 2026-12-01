/**
 * 《英語單字闖關大冒險》Google Apps Script 後端接收腳本
 *
 * 部署方式（若你的試算表 Apps Script 尚未貼入此程式，請更新後管理部署 -> 建立新版本）：
 * 1. 開啟你的私人 Google 試算表 -> 點選上方「擴充功能 > Apps Script」。
 * 2. 將本檔案內容完整貼入 Code.gs 並儲存。
 * 3. 點選右上角「部署 > 新增部署作業」（或「管理部署作業 > 編輯 > 版本選『新版本』」）：
 *    - 類型：網頁應用程式 (Web App)
 *    - 執行身分：我 (Me)  <-- 試算表可保持私人不公開，學生無法檢視全班成績！
 *    - 誰可以存取：所有人 (Anyone)
 * 4. 將取得的 https://script.google.com/macros/s/.../exec 網址填入 src/config.js。
 */

const SHEET_SUMMARY = "作答紀錄";
const SHEET_MISTAKES = "錯題明細";

// 防止試算表公式注入攻擊（開頭若為 = + - @ Tab 換行，自動前置單引號跳脫）
function sanitizeCell(value, maxLen) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  let str = String(value).trim();
  if (maxLen && str.length > maxLen) {
    str = str.slice(0, maxLen);
  }
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return str;
}

function getOrCreateSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: "英語單字闖關大冒險成績紀錄服務",
    status: "ready"
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (_) {
    return jsonResponse({ ok: false, error: "Server busy, please retry" });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "Empty request body" });
    }

    const data = JSON.parse(e.postData.contents);
    const attemptId = sanitizeCell(data.attemptId, 48);
    if (!attemptId) {
      return jsonResponse({ ok: false, error: "Missing attemptId" });
    }

    // 6 小時內相同 attemptId 防重複寫入（避免網路重試造成重複列）
    const cache = CacheService.getScriptCache();
    const cacheKey = "attempt_" + attemptId;
    if (cache.get(cacheKey)) {
      return jsonResponse({ ok: true, duplicate: true, attemptId: attemptId });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const summaryHeaders = [
      "作答時間",
      "紀錄編號 (attemptId)",
      "挑戰者名字",
      "年級題庫",
      "單元",
      "題號範圍",
      "關卡名稱",
      "速度模式",
      "獲得星數",
      "總題數",
      "評價等級",
      "作答秒數",
      "錯題數",
      "錯題單字摘要"
    ];
    const mistakeHeaders = [
      "作答時間",
      "紀錄編號 (attemptId)",
      "挑戰者名字",
      "關卡名稱",
      "題目方向",
      "題號 (第幾題)",
      "所屬單元",
      "單字編號",
      "目標英文單字",
      "目標中文意思",
      "錯誤原因",
      "學生誤選內容"
    ];

    const summarySheet = getOrCreateSheet(ss, SHEET_SUMMARY, summaryHeaders);
    const mistakeSheet = getOrCreateSheet(ss, SHEET_MISTAKES, mistakeHeaders);

    const submittedAt = sanitizeCell(data.submittedAt || new Date().toISOString(), 40);
    const playerName = sanitizeCell(data.playerName, 20);
    const gradeLabel = sanitizeCell(data.gradeLabel, 40);
    const unitName = sanitizeCell(data.unitName, 30);
    const rangeText = sanitizeCell(data.rangeText, 30);
    const stageName = sanitizeCell(data.stageName, 30);
    const stageModeLabel = data.stageMode === "zh2en" ? "中翻英" : "英翻中";
    const speedMap = { slow: "慢速", normal: "標準", fast: "快速" };
    const speedLabel = speedMap[data.speedMode] || sanitizeCell(data.speedMode, 16);
    const stars = Math.max(0, Math.min(10, Number(data.stars) || 0));
    const totalQuestions = Math.max(1, Math.min(50, Number(data.totalQuestions) || 10));
    const rankComment = sanitizeCell(data.rankComment, 60);
    const durationSec = Math.max(0, Math.min(3600, Number(data.durationSec) || 0));

    const mistakes = Array.isArray(data.mistakes) ? data.mistakes.slice(0, 50) : [];
    const mistakeSummary = mistakes
      .map(function (m) {
        return sanitizeCell(m.targetEn, 40);
      })
      .filter(Boolean)
      .join(", ");

    summarySheet.appendRow([
      submittedAt,
      attemptId,
      playerName,
      gradeLabel,
      unitName,
      rangeText,
      stageName,
      speedLabel,
      stars,
      totalQuestions,
      rankComment,
      durationSec,
      mistakes.length,
      sanitizeCell(mistakeSummary, 500)
    ]);

    if (mistakes.length > 0) {
      const rows = mistakes.map(function (m) {
        const reasonLabel = m.reason === "timeout" ? "逾時未作答" : "選錯干擾項";
        return [
          submittedAt,
          attemptId,
          playerName,
          stageName,
          stageModeLabel,
          Number(m.qNo) || 0,
          sanitizeCell(m.unit, 20),
          Number(m.wordIdx) || 0,
          sanitizeCell(m.targetEn, 60),
          sanitizeCell(m.targetZh, 60),
          reasonLabel,
          sanitizeCell(m.chosenAnswer, 60)
        ];
      });
      mistakeSheet
        .getRange(mistakeSheet.getLastRow() + 1, 1, rows.length, mistakeHeaders.length)
        .setValues(rows);
    }

    cache.put(cacheKey, "1", 21600);
    return jsonResponse({ ok: true, attemptId: attemptId });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : "Unknown error"
    });
  } finally {
    lock.releaseLock();
  }
}
