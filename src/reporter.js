// 學習紀錄雲端回傳模組（Google Apps Script Web App）
// 採用 text/plain;charset=utf-8 簡單請求避免瀏覽器 CORS OPTIONS 預檢阻擋，並內建離線佇列補傳

(function () {
  const STORAGE_KEY = "vocab_arcade_pending_reports_v1";

  function generateAttemptId() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp =
      now.getFullYear() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      "-" +
      pad(now.getHours()) +
      pad(now.getMinutes()) +
      pad(now.getSeconds());
    const rand = Math.random().toString(36).slice(2, 6);
    return `${stamp}-${rand}`;
  }

  function formatTaipeiIso(date = new Date()) {
    const tzOffsetMs = 8 * 60 * 60 * 1000;
    const taipei = new Date(date.getTime() + tzOffsetMs);
    return taipei.toISOString().replace("Z", "+08:00");
  }

  function loadQueue() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveQueue(list) {
    try {
      const maxLen = (window.GAME_CONFIG && window.GAME_CONFIG.maxPendingQueue) || 30;
      const trimmed = list.slice(-maxLen);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (_) {
      // 忽略無痕模式或儲存空間不足錯誤，不阻斷遊戲
    }
  }

  function enqueueReport(payload) {
    const q = loadQueue();
    if (!q.some((item) => item.attemptId === payload.attemptId)) {
      q.push(payload);
      saveQueue(q);
    }
  }

  function dequeueReport(attemptId) {
    const q = loadQueue().filter((item) => item.attemptId !== attemptId);
    saveQueue(q);
  }

  async function postSinglePayload(url, payload, timeoutMs) {
    const bodyText = JSON.stringify(payload);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: bodyText,
        redirect: "follow",
        signal: controller.signal
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      // 嘗試解析 GAS 回傳的 JSON；若為空白或非 JSON 但 HTTP 200 亦視為送達
      const text = await res.text();
      if (text) {
        try {
          const data = JSON.parse(text);
          if (data && data.ok === false) {
            throw new Error(data.error || "GAS returned ok:false");
          }
        } catch (parseErr) {
          if (parseErr.message && parseErr.message.startsWith("GAS returned")) {
            throw parseErr;
          }
        }
      }
      return true;
    } catch (err) {
      // 若在本機 file:// 環境因跨網域 302 轉址被瀏覽器隱藏回應主體，改以 no-cors 補送一次（後端有 attemptId 去重保護）
      if (window.location.protocol === "file:" && err && err.name === "TypeError") {
        const fallbackCtrl = new AbortController();
        const fallbackTimer = setTimeout(() => fallbackCtrl.abort(), timeoutMs);
        try {
          await fetch(url, {
            method: "POST",
            mode: "no-cors",
            headers: {
              "Content-Type": "text/plain;charset=utf-8"
            },
            body: bodyText,
            signal: fallbackCtrl.signal
          });
          return true;
        } finally {
          clearTimeout(fallbackTimer);
        }
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  class ScoreReporter {
    constructor() {
      this.lastFailedPayload = null;
      this.flushing = false;
    }

    isConfigured() {
      const cfg = window.GAME_CONFIG;
      return Boolean(
        cfg &&
          cfg.enableCloudSync &&
          typeof cfg.gasWebAppUrl === "string" &&
          cfg.gasWebAppUrl.startsWith("https://script.google.com/macros/s/")
      );
    }

    createPayload(raw) {
      return {
        attemptId: generateAttemptId(),
        submittedAt: formatTaipeiIso(),
        playerName: String(raw.playerName || "").slice(0, 20),
        gradeLabel: String(raw.gradeLabel || ""),
        unitName: String(raw.unitName || ""),
        rangeText: String(raw.rangeText || ""),
        stageId: Number(raw.stageId || 0),
        stageName: String(raw.stageName || ""),
        stageMode: String(raw.stageMode || ""),
        speedMode: String(raw.speedMode || ""),
        totalQuestions: Number(raw.totalQuestions || 10),
        stars: Number(raw.stars || 0),
        rankComment: String(raw.rankComment || ""),
        durationSec: Number(raw.durationSec || 0),
        mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : []
      };
    }

    async submitStageResult(rawPayload, onStatus) {
      const notify = typeof onStatus === "function" ? onStatus : () => {};
      if (!this.isConfigured()) {
        notify("disabled", "");
        return false;
      }

      const payload = rawPayload.attemptId ? rawPayload : this.createPayload(rawPayload);
      const url = window.GAME_CONFIG.gasWebAppUrl.trim();
      const timeoutMs = window.GAME_CONFIG.requestTimeoutMs || 8000;

      notify("syncing", "☁️ 正在同步闖關紀錄至雲端成績表...");

      try {
        await postSinglePayload(url, payload, timeoutMs);
        dequeueReport(payload.attemptId);
        this.lastFailedPayload = null;
        notify("synced", "✅ 闖關成績與錯題分析已同步記錄！");
        this.flushPendingQueue();
        return true;
      } catch (_) {
        enqueueReport(payload);
        this.lastFailedPayload = payload;
        const pendingCount = loadQueue().length;
        notify(
          "queued",
          `📥 目前網路忙碌或離線，紀錄已暫存於本機（待補傳 ${pendingCount} 筆）`
        );
        return false;
      }
    }

    async retryLast(onStatus) {
      const queue = loadQueue();
      const target = this.lastFailedPayload || queue[queue.length - 1];
      if (!target) {
        if (typeof onStatus === "function") {
          onStatus("synced", "✅ 所有暫存紀錄皆已同步完成！");
        }
        return true;
      }
      return this.submitStageResult(target, onStatus);
    }

    async flushPendingQueue() {
      if (this.flushing || !this.isConfigured()) return;
      const queue = loadQueue();
      if (queue.length === 0) return;

      this.flushing = true;
      const url = window.GAME_CONFIG.gasWebAppUrl.trim();
      const timeoutMs = window.GAME_CONFIG.requestTimeoutMs || 8000;

      try {
        for (const item of queue) {
          try {
            await postSinglePayload(url, item, timeoutMs);
            dequeueReport(item.attemptId);
          } catch (_) {
            break;
          }
        }
      } finally {
        this.flushing = false;
      }
    }
  }

  window.scoreReporter = new ScoreReporter();
  window.addEventListener("online", () => window.scoreReporter.flushPendingQueue());
})();
