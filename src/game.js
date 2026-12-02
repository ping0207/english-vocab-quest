// 英語單字闖關大冒險 — 主遊戲控制器與四大關卡引擎
// 1. 打地鼠 (中翻英)  2. 射飛鏢 (中翻英)  3. 貪食蛇 (英翻中)  4. 接水果 (英翻中)
// 內建三段速度切換：🐢 慢速（預設）／ 🚶 標準 ／ ⚡ 快速，且全面採用時間差 (dt) 物理校正

(function () {
  const STAGE_META = {
    1: { id: 1, name: "第一關：打地鼠", shortName: "🔨 打地鼠", mode: "zh2en" },
    2: { id: 2, name: "第二關：射飛鏢", shortName: "🎯 射飛鏢", mode: "zh2en" },
    3: { id: 3, name: "第三關：貪食蛇", shortName: "🐍 貪食蛇", mode: "en2zh" },
    4: { id: 4, name: "第四關：接水果", shortName: "🍎 接水果", mode: "en2zh" }
  };

  // 三段速度參數表（預設為對閱讀與操控最友善的 slow 慢速模式）
  const SPEED_PROFILES = {
    slow: {
      label: "🐢 慢速",
      moleWaveMs: 5200,       // 地鼠停留 5.2 秒，從容看清英文單字再敲擊
      moleDurationMs: 25000,  // 每題 25 秒充裕作答
      dartSpeedPx: 65,        // 每秒移動 65px（不受 120Hz/144Hz 螢幕影響）
      dartDurationMs: 24000,
      snakeStepMs: 420,       // 每 0.42 秒前進一格，轉彎穩定不衝過頭
      snakeDurationMs: 40000, // 每題 40 秒
      fruitSpeedPx: 70,       // 水果緩慢飄落（每秒 70px）
      fruitSpawnMs: 1450,
      fruitDurationMs: 26000,
      basketSpeedPx: 380
    },
    normal: {
      label: "🚶 標準",
      moleWaveMs: 3600,
      moleDurationMs: 18000,
      dartSpeedPx: 108,
      dartDurationMs: 18000,
      snakeStepMs: 285,
      snakeDurationMs: 30000,
      fruitSpeedPx: 108,
      fruitSpawnMs: 1120,
      fruitDurationMs: 20000,
      basketSpeedPx: 430
    },
    fast: {
      label: "⚡ 快速",
      moleWaveMs: 2300,
      moleDurationMs: 13000,
      dartSpeedPx: 165,
      dartDurationMs: 13000,
      snakeStepMs: 185,
      snakeDurationMs: 22000,
      fruitSpeedPx: 158,
      fruitSpawnMs: 860,
      fruitDurationMs: 15000,
      basketSpeedPx: 490
    }
  };

  const state = {
    playerName: "",
    gradeKey: "g7",
    unitKey: "Unit 1",
    startIdx: 1,
    endIdx: 29,
    preset: "all",
    speedMode: "slow",
    selectedWords: [],
    gradeAllWords: [],
    bestStars: { 1: null, 2: null, 3: null, 4: null },
    activeStageCleanup: null,
    currentStageId: 1
  };

  function getProfile() {
    return SPEED_PROFILES[state.speedMode] || SPEED_PROFILES.slow;
  }

  // DOM 參照
  const el = {
    screenSetup: document.getElementById("screen-setup"),
    screenLobby: document.getElementById("screen-lobby"),
    screenStage: document.getElementById("screen-stage"),
    screenResult: document.getElementById("screen-result"),
    screenSummary: document.getElementById("screen-summary"),

    hudPlayer: document.getElementById("hud-player"),
    hudPlayerName: document.getElementById("hud-player-name"),
    hudRange: document.getElementById("hud-range"),
    hudRangeText: document.getElementById("hud-range-text"),
    hudTotalStars: document.getElementById("hud-total-stars"),
    hudTotalStarsNum: document.getElementById("hud-total-stars-num"),
    btnBgmToggle: document.getElementById("btn-bgm-toggle"),
    speedBtns: Array.from(document.querySelectorAll("[data-speed]")),

    setupForm: document.getElementById("setup-form"),
    inputPlayerName: document.getElementById("input-player-name"),
    nameError: document.getElementById("name-error"),
    selectGrade: document.getElementById("select-grade"),
    selectUnit: document.getElementById("select-unit"),
    inputStartIdx: document.getElementById("input-start-idx"),
    inputEndIdx: document.getElementById("input-end-idx"),
    unitMaxHint: document.getElementById("unit-max-hint"),
    rangeCountBadge: document.getElementById("range-count-badge"),
    rangeError: document.getElementById("range-error"),
    vocabPreviewList: document.getElementById("vocab-preview-list"),
    presetChips: Array.from(document.querySelectorAll(".chip[data-preset]")),

    btnChangeRange: document.getElementById("btn-change-range"),
    btnViewCert: document.getElementById("btn-view-cert"),
    startStageBtns: Array.from(document.querySelectorAll(".btn-start-stage")),

    btnQuitStage: document.getElementById("btn-quit-stage"),
    stageTitleBadge: document.getElementById("stage-title-badge"),
    stageQProgress: document.getElementById("stage-q-progress"),
    stageLiveStars: document.getElementById("stage-live-stars"),
    timerBar: document.getElementById("timer-bar"),
    promptDirLabel: document.getElementById("prompt-dir-label"),
    promptTargetText: document.getElementById("prompt-target-text"),
    btnSpeakWord: document.getElementById("btn-speak-word"),
    stageFeedback: document.getElementById("stage-feedback"),
    gameArena: document.getElementById("game-arena"),

    resultStageName: document.getElementById("result-stage-name"),
    resultPlayerName: document.getElementById("result-player-name"),
    resultStarsVisual: document.getElementById("result-stars-visual"),
    resultStarsCount: document.getElementById("result-stars-count"),
    resultRankText: document.getElementById("result-rank-text"),
    resultSyncBar: document.getElementById("result-sync-bar"),
    resultSyncText: document.getElementById("result-sync-text"),
    btnRetrySync: document.getElementById("btn-retry-sync"),
    resultMistakesWrap: document.getElementById("result-mistakes-wrap"),
    resultMistakesList: document.getElementById("result-mistakes-list"),
    btnRetryStage: document.getElementById("btn-retry-stage"),
    btnNextStage: document.getElementById("btn-next-stage"),
    btnBackLobby: document.getElementById("btn-back-lobby"),

    summaryPlayerName: document.getElementById("summary-player-name"),
    summaryRangeInfo: document.getElementById("summary-range-info"),
    summaryStagesGrid: document.getElementById("summary-stages-grid"),
    summaryTotalStars: document.getElementById("summary-total-stars"),
    summaryOverallComment: document.getElementById("summary-overall-comment"),
    btnSummaryBack: document.getElementById("btn-summary-back")
  };

  function setSpeedMode(mode) {
    if (!SPEED_PROFILES[mode]) return;
    state.speedMode = mode;
    el.speedBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.speed === mode);
    });
    if (!el.screenStage.classList.contains("hidden") && window.arcadeAudio.bgmPlaying) {
      window.arcadeAudio.startBgm(state.currentStageId, state.speedMode);
    }
  }

  // 依原始規格一字不差回傳評價等級
  function getStarComment(stars) {
    if (stars >= 10) return "Perfect! 非人類境界。";
    if (stars >= 8) return "Awesome! 大神請留步。";
    if (stars >= 6) return "Great! 還算有兩把刷子。";
    if (stars >= 4) return "Good! 低空飛過...";
    if (stars >= 1) return "Keep Trying...志在參加...";
    return "Try again! 完美避開所有得分點，這也是一種天賦!";
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function showScreen(target) {
    [el.screenSetup, el.screenLobby, el.screenStage, el.screenResult, el.screenSummary].forEach(
      (sec) => sec.classList.add("hidden")
    );
    target.classList.remove("hidden");
    document.body.classList.toggle("in-stage-mode", target === el.screenStage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setupHiDPICanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    canvas.style.maxWidth = `${logicalW}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function stopActiveStage() {
    if (typeof state.activeStageCleanup === "function") {
      state.activeStageCleanup();
      state.activeStageCleanup = null;
    }
    window.arcadeAudio.stopBgm();
  }

  // 取得指定年級與單元的單字陣列
  function getUnitWords(gradeKey, unitKey) {
    const gradeObj = window.VOCAB_DB[gradeKey];
    if (!gradeObj) return [];
    if (unitKey === "ALL") {
      const merged = [];
      Object.keys(gradeObj.units).forEach((u) => {
        gradeObj.units[u].forEach(([en, zh]) => {
          merged.push({ en, zh, unit: u, idx: merged.length + 1 });
        });
      });
      return merged;
    }
    const raw = gradeObj.units[unitKey] || [];
    return raw.map(([en, zh], i) => ({ en, zh, unit: unitKey, idx: i + 1 }));
  }

  function populateUnitOptions() {
    const gradeObj = window.VOCAB_DB[state.gradeKey];
    el.selectUnit.innerHTML = "";
    Object.keys(gradeObj.units).forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = `${u}（共 ${gradeObj.units[u].length} 個單字）`;
      el.selectUnit.appendChild(opt);
    });
    const allOpt = document.createElement("option");
    const totalCount = getUnitWords(state.gradeKey, "ALL").length;
    allOpt.value = "ALL";
    allOpt.textContent = `全部單元 Unit 1 ~ Unit 6（共 ${totalCount} 個單字）`;
    el.selectUnit.appendChild(allOpt);
    state.unitKey = el.selectUnit.value;
  }

  function applyPresetRange(preset) {
    state.preset = preset;
    el.presetChips.forEach((c) => c.classList.toggle("active", c.dataset.preset === preset));
    const unitPool = getUnitWords(state.gradeKey, state.unitKey);
    const maxLen = unitPool.length;
    el.inputStartIdx.max = String(maxLen);
    el.inputEndIdx.max = String(maxLen);
    el.unitMaxHint.textContent = `（本範圍上限 ${maxLen} 個）`;

    if (preset === "all") {
      el.inputStartIdx.value = "1";
      el.inputEndIdx.value = String(maxLen);
    } else if (preset === "1-12") {
      el.inputStartIdx.value = "1";
      el.inputEndIdx.value = String(Math.min(12, maxLen));
    } else if (preset === "1-20") {
      el.inputStartIdx.value = "1";
      el.inputEndIdx.value = String(Math.min(20, maxLen));
    }
    refreshPreview();
  }

  function refreshPreview() {
    const unitPool = getUnitWords(state.gradeKey, state.unitKey);
    const maxLen = unitPool.length;
    let s = parseInt(el.inputStartIdx.value, 10);
    let e = parseInt(el.inputEndIdx.value, 10);

    if (Number.isNaN(s) || Number.isNaN(e) || s < 1 || e < s || e > maxLen) {
      el.rangeError.textContent = `請輸入有效的題號範圍（1 ～ ${maxLen}，且結束題號不可小於起始題號）。`;
      el.rangeError.classList.remove("hidden");
      el.rangeCountBadge.textContent = "範圍設定有誤";
      el.vocabPreviewList.innerHTML = "";
      return false;
    }

    el.rangeError.classList.add("hidden");
    const slice = unitPool.slice(s - 1, e);
    el.rangeCountBadge.textContent = `已選 ${slice.length} 個單字`;

    el.vocabPreviewList.innerHTML = slice
      .map(
        (w) =>
          `<div class="preview-item"><span class="preview-idx">#${w.idx}</span><span><strong>${escapeHtml(
            w.en
          )}</strong> — ${escapeHtml(w.zh)}</span></div>`
      )
      .join("");
    return true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateHudAndLobby() {
    el.hudPlayerName.textContent = state.playerName;
    const gradeShort = state.gradeKey === "g7" ? "國一" : "國二";
    const unitShort = state.unitKey === "ALL" ? "全單元" : state.unitKey;
    el.hudRangeText.textContent = `${gradeShort} ${unitShort} (#${state.startIdx}~#${state.endIdx})`;

    const total = [1, 2, 3, 4].reduce((acc, k) => acc + (state.bestStars[k] || 0), 0);
    el.hudTotalStarsNum.textContent = String(total);

    el.hudPlayer.classList.remove("hidden");
    el.hudRange.classList.remove("hidden");
    el.hudTotalStars.classList.remove("hidden");

    [1, 2, 3, 4].forEach((id) => {
      const rec = document.getElementById(`record-stage-${id}`);
      const best = state.bestStars[id];
      if (best === null) {
        rec.textContent = "尚未挑戰（最高 0 / 10 ⭐）";
      } else {
        rec.textContent = `最佳紀錄：${best} / 10 ⭐（${getStarComment(best).split("!")[0]}!）`;
      }
    });
  }

  // 產生一關 10 題（含不重複干擾選項）
  function buildStageQuestions(count = 10) {
    const questions = [];
    let bag = [];
    let lastEn = null;

    for (let i = 0; i < count; i++) {
      if (bag.length === 0) {
        bag = shuffle(state.selectedWords);
        if (bag.length > 1 && bag[0].en === lastEn) {
          [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
        }
      }
      const target = bag.shift();
      lastEn = target.en;

      const candidatePool = [
        ...shuffle(state.selectedWords),
        ...shuffle(state.gradeAllWords)
      ];
      const distractors = [];
      const usedEn = new Set([target.en.toLowerCase()]);
      const usedZh = new Set([target.zh]);

      for (const item of candidatePool) {
        if (distractors.length >= 3) break;
        const enKey = item.en.toLowerCase();
        if (!usedEn.has(enKey) && !usedZh.has(item.zh)) {
          usedEn.add(enKey);
          usedZh.add(item.zh);
          distractors.push(item);
        }
      }

      questions.push({
        target,
        options: shuffle([target, ...distractors])
      });
    }
    return questions;
  }

  // 啟動指定關卡
  function startStage(stageId) {
    stopActiveStage();
    state.currentStageId = stageId;
    const meta = STAGE_META[stageId];
    const questions = buildStageQuestions(10);
    const stageStartTime = performance.now();

    let qIndex = 0;
    let stars = 0;
    const mistakes = [];
    let currentWordForSpeech = "";

    el.stageTitleBadge.textContent = meta.name;
    el.stageLiveStars.textContent = "⭐ 0";
    showScreen(el.screenStage);
    window.arcadeAudio.startBgm(stageId, state.speedMode);

    el.btnSpeakWord.onclick = () => {
      if (currentWordForSpeech) {
        window.arcadeAudio.speakEnglish(currentWordForSpeech);
      }
    };

    function setFeedback(msg, kind = "") {
      el.stageFeedback.textContent = msg;
      el.stageFeedback.className = "stage-feedback" + (kind ? ` ${kind}` : "");
    }

    function nextQuestion() {
      if (typeof state.activeStageCleanup === "function") {
        state.activeStageCleanup();
        state.activeStageCleanup = null;
      }

      if (qIndex >= questions.length) {
        const durationSec = Math.max(1, Math.round((performance.now() - stageStartTime) / 1000));
        finishStage(stageId, stars, mistakes, durationSec);
        return;
      }

      const q = questions[qIndex];
      el.stageQProgress.textContent = `第 ${qIndex + 1} / ${questions.length} 題`;
      el.timerBar.style.width = "100%";

      if (meta.mode === "zh2en") {
        el.promptDirLabel.textContent = "請找出對應的「英文單字」";
        el.promptTargetText.textContent = q.target.zh;
        el.btnSpeakWord.classList.add("hidden");
        currentWordForSpeech = q.target.en;
      } else {
        el.promptDirLabel.textContent = "請找出對應的「中文意思」";
        el.promptTargetText.textContent = q.target.en;
        el.btnSpeakWord.classList.remove("hidden");
        currentWordForSpeech = q.target.en;
        window.arcadeAudio.speakEnglish(q.target.en);
      }

      const onRoundResult = (isCorrect, timeout = false, chosenText = "") => {
        if (typeof state.activeStageCleanup === "function") {
          state.activeStageCleanup();
          state.activeStageCleanup = null;
        }
        if (isCorrect) {
          stars += 1;
          el.stageLiveStars.textContent = `⭐ ${stars}`;
          window.arcadeAudio.playCorrect();
          if (meta.mode === "zh2en") {
            window.arcadeAudio.speakEnglish(q.target.en);
          }
          setFeedback(`✨ 答對了！ ${q.target.en} ＝ ${q.target.zh}（+1 ⭐）`, "ok");
        } else {
          window.arcadeAudio.playWrong();
          mistakes.push({
            qNo: qIndex + 1,
            unit: q.target.unit,
            wordIdx: q.target.idx,
            targetEn: q.target.en,
            targetZh: q.target.zh,
            reason: timeout ? "timeout" : "wrong_choice",
            chosenAnswer: timeout ? "(逾時未作答)" : String(chosenText || ""),
            en: q.target.en,
            zh: q.target.zh
          });
          const prefix = timeout ? "⏰ 時間到！" : "💥 選錯囉！";
          setFeedback(`${prefix} 正確答案：${q.target.en}（${q.target.zh}）`, "bad");
        }
        qIndex += 1;
        const waitTimer = setTimeout(nextQuestion, 1150);
        state.activeStageCleanup = () => clearTimeout(waitTimer);
      };

      if (stageId === 1) {
        setFeedback("🔨 看清楚單字後，敲擊正確的英文單字地鼠！（可於右上角切換速度）");
        state.activeStageCleanup = mountWhackAMole(q, onRoundResult);
      } else if (stageId === 2) {
        setFeedback("🎯 點擊或輕觸移動中的正確英文單字標靶發射飛鏢！");
        state.activeStageCleanup = mountDartTarget(q, onRoundResult);
      } else if (stageId === 3) {
        setFeedback("🐍 貪食蛇在中間安全跑道巡航，看準選項後再按上下左右轉向吃大力丸！");
        state.activeStageCleanup = mountWordSnake(q, onRoundResult);
      } else {
        setFeedback("🍎 移動滑鼠、手指拖曳或按左右鍵，用果籃接住正確中文意思的水果！");
        state.activeStageCleanup = mountFruitCatcher(q, onRoundResult);
      }
    }

    nextQuestion();
  }

  function updateSyncStatusUi(status, message) {
    if (!el.resultSyncBar) return;
    if (status === "disabled" || !message) {
      el.resultSyncBar.classList.add("hidden");
      return;
    }
    el.resultSyncBar.className = `sync-bar ${status}`;
    el.resultSyncText.textContent = message;
    if (status === "queued") {
      el.btnRetrySync.classList.remove("hidden");
    } else {
      el.btnRetrySync.classList.add("hidden");
    }
  }

  function finishStage(stageId, stars, mistakes, durationSec = 0) {
    stopActiveStage();
    window.arcadeAudio.playFanfare(stars);

    if (state.bestStars[stageId] === null || stars > state.bestStars[stageId]) {
      state.bestStars[stageId] = stars;
    }
    updateHudAndLobby();

    const meta = STAGE_META[stageId];
    const rankComment = getStarComment(stars);

    el.resultStageName.textContent = `${meta.name} — 闖關完成`;
    el.resultPlayerName.textContent = state.playerName;
    el.resultStarsCount.textContent = String(stars);
    el.resultRankText.textContent = rankComment;

    let starHtml = "";
    for (let i = 1; i <= 10; i++) {
      starHtml += i <= stars ? "<span>⭐</span>" : '<span class="star-off">⭐</span>';
    }
    el.resultStarsVisual.innerHTML = starHtml;

    const uniqueMistakes = [];
    const seen = new Set();
    mistakes.forEach((m) => {
      if (!seen.has(m.en)) {
        seen.add(m.en);
        uniqueMistakes.push(m);
      }
    });

    if (uniqueMistakes.length === 0) {
      el.resultMistakesWrap.classList.add("hidden");
    } else {
      el.resultMistakesWrap.classList.remove("hidden");
      el.resultMistakesList.innerHTML = uniqueMistakes
        .map(
          (m, idx) => `
          <div class="mistake-item">
            <span><strong>${escapeHtml(m.en)}</strong> — ${escapeHtml(m.zh)}</span>
            <button type="button" class="btn-speak" data-speak-idx="${idx}">🔊</button>
          </div>`
        )
        .join("");
      el.resultMistakesList.querySelectorAll("[data-speak-idx]").forEach((btn) => {
        const wordObj = uniqueMistakes[Number(btn.dataset.speakIdx)];
        btn.addEventListener("click", () => window.arcadeAudio.speakEnglish(wordObj.en));
      });
    }

    if (stageId < 4) {
      el.btnNextStage.textContent = `➡️ 挑戰${STAGE_META[stageId + 1].name}`;
      el.btnNextStage.onclick = () => startStage(stageId + 1);
    } else {
      el.btnNextStage.textContent = "🎖️ 查看四關總成績榮譽榜";
      el.btnNextStage.onclick = () => openSummaryScreen();
    }

    el.btnRetryStage.onclick = () => startStage(stageId);
    showScreen(el.screenResult);

    // 非同步背景回傳闖關成果與錯題明細至 Google Apps Script Web App
    if (window.scoreReporter) {
      const reportPayload = {
        playerName: state.playerName,
        gradeLabel: window.VOCAB_DB[state.gradeKey].label,
        unitName: state.unitKey === "ALL" ? "Unit 1 ~ Unit 6" : state.unitKey,
        rangeText: `${state.startIdx}~${state.endIdx}`,
        stageId: stageId,
        stageName: meta.name,
        stageMode: meta.mode,
        speedMode: state.speedMode,
        totalQuestions: 10,
        stars: stars,
        rankComment: rankComment,
        durationSec: durationSec,
        mistakes: mistakes.map((m) => ({
          qNo: m.qNo,
          unit: m.unit,
          wordIdx: m.wordIdx,
          targetEn: m.targetEn,
          targetZh: m.targetZh,
          reason: m.reason,
          chosenAnswer: m.chosenAnswer
        }))
      };
      window.scoreReporter.submitStageResult(reportPayload, updateSyncStatusUi);
    }
  }

  function openSummaryScreen() {
    stopActiveStage();
    el.summaryPlayerName.textContent = state.playerName;
    el.summaryRangeInfo.textContent = `題庫範圍：${window.VOCAB_DB[state.gradeKey].label} ｜ ${
      state.unitKey === "ALL" ? "Unit 1 ~ Unit 6" : state.unitKey
    }（第 ${state.startIdx} ～ ${state.endIdx} 個單字）`;

    let total = 0;
    el.summaryStagesGrid.innerHTML = [1, 2, 3, 4]
      .map((id) => {
        const s = state.bestStars[id];
        const score = s === null ? 0 : s;
        total += score;
        return `
          <div class="summary-stage-box">
            <div style="font-weight:800;color:#38bdf8;">${STAGE_META[id].name}</div>
            <div style="font-size:1.3rem;margin:6px 0;color:#fbbf24;">${
              s === null ? "尚未挑戰" : `${s} / 10 ⭐`
            }</div>
            <div style="font-size:0.86rem;color:#cbd5e1;">${
              s === null ? "快去挑戰拿星星！" : getStarComment(s)
            }</div>
          </div>`;
      })
      .join("");

    el.summaryTotalStars.textContent = String(total);
    const avgStars = Math.round(total / 4);
    el.summaryOverallComment.textContent = `綜合評價：${getStarComment(avgStars)}`;
    showScreen(el.screenSummary);
  }

  // =========================================================================
  // 關卡一：打地鼠（Whack-a-Mole，中翻英）— 支援即時速度切換與縮頭前預告
  // =========================================================================
  function mountWhackAMole(q, onDone) {
    let elapsedMs = 0;
    let lastTick = performance.now();
    let ended = false;
    let waveTimeout = null;
    let retreatTimeout = null;
    let showTimeout = null;

    el.gameArena.innerHTML = `
      <div class="mole-grid">
        ${[0, 1, 2, 3, 4, 5]
          .map(
            (i) => `
          <div class="mole-hole" data-hole="${i}">
            <button type="button" class="mole-critter" data-mole="${i}">
              <span class="mole-face">🐹</span>
              <span class="mole-word-sign"></span>
            </button>
          </div>`
          )
          .join("")}
      </div>
    `;

    const critters = Array.from(el.gameArena.querySelectorAll(".mole-critter"));
    const holeWordMap = new Array(6).fill(null);

    function scheduleNextWave() {
      if (ended) return;
      critters.forEach((c, i) => {
        c.classList.remove("up", "retreating", "bonked", "wrong-bonk");
        holeWordMap[i] = null;
      });

      const activeIndices = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4);
      const shuffledOptions = shuffle(q.options);

      showTimeout = setTimeout(() => {
        if (ended) return;
        activeIndices.forEach((holeIdx, idx) => {
          const wordObj = shuffledOptions[idx];
          holeWordMap[holeIdx] = wordObj;
          const critter = critters[holeIdx];
          critter.querySelector(".mole-word-sign").textContent = wordObj.en;
          critter.classList.add("up");
        });

        const stayMs = getProfile().moleWaveMs;
        // 縮回洞前 500ms 微蹲提醒，避免正要點擊時突然消失
        retreatTimeout = setTimeout(() => {
          if (ended) return;
          activeIndices.forEach((holeIdx) => critters[holeIdx].classList.add("retreating"));
        }, Math.max(400, stayMs - 500));

        waveTimeout = setTimeout(scheduleNextWave, stayMs);
      }, 220);
    }

    critters.forEach((critter, idx) => {
      critter.addEventListener("click", () => {
        if (ended || !critter.classList.contains("up")) return;
        const picked = holeWordMap[idx];
        if (!picked) return;
        ended = true;
        window.arcadeAudio.playAction();
        const correct = picked.en === q.target.en;
        critter.classList.remove("retreating");
        critter.classList.add(correct ? "bonked" : "wrong-bonk");
        onDone(correct, false, picked.en);
      });
    });

    scheduleNextWave();

    const timerInterval = setInterval(() => {
      const now = performance.now();
      elapsedMs += now - lastTick;
      lastTick = now;
      const durationMs = getProfile().moleDurationMs;
      const pct = Math.max(0, 100 - (elapsedMs / durationMs) * 100);
      el.timerBar.style.width = `${pct}%`;
      if (elapsedMs >= durationMs && !ended) {
        ended = true;
        onDone(false, true);
      }
    }, 60);

    return () => {
      ended = true;
      clearTimeout(showTimeout);
      clearTimeout(retreatTimeout);
      clearTimeout(waveTimeout);
      clearInterval(timerInterval);
    };
  }

  // =========================================================================
  // 關卡二：射飛鏢（Dart Target，中翻英）— 響應式高清大字標靶＋真實時間差 (dt)
  // =========================================================================
  function mountDartTarget(q, onDone) {
    const isMobile = window.innerWidth <= 680;
    const arenaInnerW = Math.max(296, (el.gameArena.clientWidth || 350) - (isMobile ? 16 : 32));
    const W = isMobile ? Math.min(420, arenaInnerW) : 760;
    const H = isMobile ? 304 : 360;
    let elapsedMs = 0;
    let prevNow = performance.now();
    let ended = false;
    let rafId = null;

    el.gameArena.innerHTML = `
      <div class="arcade-canvas-wrap">
        <canvas class="arcade-canvas"></canvas>
      </div>
    `;
    const canvas = el.gameArena.querySelector("canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const baseFontPx = isMobile ? 18 : 20;
    const boxH = isMobile ? 42 : 46;
    const laneTop = isMobile ? 38 : 54;
    const laneGap = isMobile ? 58 : 66;
    const dirSigns = shuffle([1, -1, 1, -1]);

    const targets = q.options.map((opt, idx) => {
      let fontPx = baseFontPx;
      ctx.font = `900 ${fontPx}px 'Microsoft JhengHei', sans-serif`;
      const maxAllowedBoxW = W - 24;
      while (fontPx > 13 && ctx.measureText(opt.en).width + 46 > maxAllowedBoxW) {
        fontPx -= 1;
        ctx.font = `900 ${fontPx}px 'Microsoft JhengHei', sans-serif`;
      }
      const textW = ctx.measureText(opt.en).width;
      const boxW = Math.min(maxAllowedBoxW, Math.max(isMobile ? 124 : 156, textW + 44));
      const margin = boxW / 2 + 10;
      const span = Math.max(8, W - margin * 2);
      const startX = margin + Math.random() * span;

      return {
        opt,
        fontPx,
        x: startX,
        y: laneTop + idx * laneGap,
        dirSign: dirSigns[idx],
        speedFactor: (isMobile ? 0.68 : 0.88) + (idx % 3) * 0.08,
        boxW,
        boxH
      };
    });

    let aimX = W / 2;
    let aimY = H / 2;
    let dart = null;

    function toCanvasCoords(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * W,
        y: ((clientY - rect.top) / rect.height) * H
      };
    }

    function onPointerMove(e) {
      const pt = toCanvasCoords(e.clientX, e.clientY);
      aimX = pt.x;
      aimY = pt.y;
    }

    function onFire(e) {
      if (ended || dart) return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      aimX = pt.x;
      aimY = pt.y;
      window.arcadeAudio.playAction();

      let lockedTarget = null;
      for (const t of targets) {
        const inBox =
          Math.abs(pt.x - t.x) <= t.boxW / 2 + 14 &&
          Math.abs(pt.y - t.y) <= t.boxH / 2 + 12;
        if (inBox) {
          lockedTarget = t;
          break;
        }
      }

      const startX = W / 2;
      const startY = H - 18;
      const angle = Math.atan2(pt.y - startY, pt.x - startX);
      const dartSpeed = isMobile ? 760 : 920;
      dart = {
        x: startX,
        y: startY,
        vx: Math.cos(angle) * dartSpeed,
        vy: Math.sin(angle) * dartSpeed,
        speed: dartSpeed,
        lockedTarget
      };
    }

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onFire);

    function checkHit(t, dx, dy) {
      return Math.abs(dx - t.x) <= t.boxW / 2 + 8 && Math.abs(dy - t.y) <= t.boxH / 2 + 6;
    }

    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      elapsedMs += dt * 1000;

      const prof = getProfile();
      el.timerBar.style.width = `${Math.max(0, 100 - (elapsedMs / prof.dartDurationMs) * 100)}%`;
      if (elapsedMs >= prof.dartDurationMs) {
        ended = true;
        onDone(false, true);
        return;
      }

      ctx.clearRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.lineWidth = 1;
      targets.forEach((t) => {
        ctx.beginPath();
        ctx.moveTo(12, t.y);
        ctx.lineTo(W - 12, t.y);
        ctx.stroke();
      });

      targets.forEach((t) => {
        t.x += t.dirSign * prof.dartSpeedPx * t.speedFactor * dt;
        const margin = t.boxW / 2 + 10;
        if (t.x <= margin) {
          t.x = margin;
          t.dirSign = 1;
        } else if (t.x >= W - margin) {
          t.x = W - margin;
          t.dirSign = -1;
        }

        // 高對比標靶單字牌（左側內嵌紅白靶心，最大化文字顯示空間）
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.4;
        roundRect(ctx, t.x - t.boxW / 2, t.y - t.boxH / 2, t.boxW, t.boxH, 11, true, true);

        const bullX = t.x - t.boxW / 2 + 16;
        ctx.beginPath();
        ctx.arc(bullX, t.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#ef4444";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bullX, t.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f8fafc";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bullX, t.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ef4444";
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${t.fontPx}px 'Microsoft JhengHei', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.opt.en, t.x + 8, t.y + 1);
      });

      const baseX = W / 2;
      const baseY = H - 14;
      const aimAngle = Math.atan2(aimY - baseY, aimX - baseX);
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(aimAngle);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (dart) {
        if (dart.lockedTarget) {
          const ang = Math.atan2(dart.lockedTarget.y - dart.y, dart.lockedTarget.x - dart.x);
          dart.vx = Math.cos(ang) * dart.speed;
          dart.vy = Math.sin(ang) * dart.speed;
        }
        dart.x += dart.vx * dt;
        dart.y += dart.vy * dt;

        ctx.save();
        ctx.translate(dart.x, dart.y);
        ctx.rotate(Math.atan2(dart.vy, dart.vx));
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-11, -6);
        ctx.lineTo(-11, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        for (const t of targets) {
          if (checkHit(t, dart.x, dart.y)) {
            ended = true;
            onDone(t.opt.en === q.target.en, false, t.opt.en);
            return;
          }
        }

        if (dart.x < 0 || dart.x > W || dart.y < 0 || dart.y > H) {
          dart = null;
        }
      }

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);
    return () => {
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onFire);
    };
  }

  // =========================================================================
  // 關卡三：貪食蛇（Word Snake，英翻中）— 手機同屏緊湊棋盤＋滑動手勢＋安全跑道
  // =========================================================================
  function mountWordSnake(q, onDone) {
    const isMobile = window.innerWidth <= 680;
    const COLS = isMobile ? 11 : 16;
    const ROWS = isMobile ? 7 : 9;
    const CELL = isMobile ? 29 : 38;
    const W = COLS * CELL;
    const H = ROWS * CELL;
    const BADGES = [
      { code: "A", color: "#fbbf24" },
      { code: "B", color: "#38bdf8" },
      { code: "C", color: "#f472b6" },
      { code: "D", color: "#a78bfa" }
    ];

    let elapsedMs = 0;
    let lastTick = performance.now();
    let ended = false;
    let stepTimeout = null;

    // 將四顆大力丸配置於上下兩側，保留中央橫排為無障礙看題巡航跑道
    const pills = q.options.map((opt, idx) => ({
      opt,
      code: BADGES[idx].code,
      color: BADGES[idx].color,
      gx: idx % 2 === 0 ? (isMobile ? 2 : 3) : COLS - (isMobile ? 3 : 4),
      gy: idx < 2 ? 1 : ROWS - 2
    }));

    el.gameArena.innerHTML = `
      <div class="arcade-canvas-wrap">
        <canvas class="arcade-canvas"></canvas>
        <div class="snake-legend">
          ${pills
            .map(
              (p) => `
            <div class="legend-pill">
              <span class="legend-tag" style="background:${p.color}">${p.code}</span>
              <span>${escapeHtml(p.opt.zh)}</span>
            </div>`
            )
            .join("")}
        </div>
        <div class="touch-controls">
          <div class="dpad-grid">
            <span></span>
            <button type="button" class="ctrl-btn" data-dir="UP">▲</button>
            <span></span>
            <button type="button" class="ctrl-btn" data-dir="LEFT">◀</button>
            <button type="button" class="ctrl-btn" data-dir="DOWN">▼</button>
            <button type="button" class="ctrl-btn" data-dir="RIGHT">▶</button>
          </div>
        </div>
      </div>
    `;

    const canvas = el.gameArena.querySelector("canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    const midY = Math.floor(ROWS / 2);
    const midX = Math.floor(COLS / 2);
    const snake = [
      { x: midX, y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY }
    ];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };

    function setDirection(nx, ny) {
      if (nx === -dir.x && ny === -dir.y) return;
      nextDir = { x: nx, y: ny };
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") {
        e.preventDefault();
        setDirection(0, -1);
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        setDirection(0, 1);
      } else if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        setDirection(-1, 0);
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        setDirection(1, 0);
      }
    }

    // 支援在貪食蛇畫布上直接手指滑動（Swipe）轉向
    let swipeStart = null;
    function onSwipeStart(e) {
      swipeStart = { x: e.clientX, y: e.clientY };
    }
    function onSwipeEnd(e) {
      if (!swipeStart) return;
      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.hypot(dx, dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        setDirection(dx > 0 ? 1 : -1, 0);
      } else {
        setDirection(0, dy > 0 ? 1 : -1);
      }
    }

    canvas.addEventListener("pointerdown", onSwipeStart);
    canvas.addEventListener("pointerup", onSwipeEnd);
    window.addEventListener("keydown", onKeyDown);

    el.gameArena.querySelectorAll("[data-dir]").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const d = btn.dataset.dir;
        if (d === "UP") setDirection(0, -1);
        if (d === "DOWN") setDirection(0, 1);
        if (d === "LEFT") setDirection(-1, 0);
        if (d === "RIGHT") setDirection(1, 0);
      });
    });

    function drawBoard() {
      ctx.fillStyle = "#090f1d";
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.09)";
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, H);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(W, y * CELL);
        ctx.stroke();
      }

      const pillRadius = isMobile ? 12.5 : 16;
      const labelFontPx = isMobile ? 12.5 : 14;

      pills.forEach((p) => {
        const cx = p.gx * CELL + CELL / 2;
        const cy = p.gy * CELL + CELL / 2;

        ctx.beginPath();
        ctx.arc(cx, cy, pillRadius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        ctx.fillStyle = "#0f172a";
        ctx.font = `900 ${isMobile ? 13 : 15}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.code, cx, cy + 1);

        const label = `${p.code}:${p.opt.zh}`;
        ctx.font = `bold ${labelFontPx}px 'Microsoft JhengHei', sans-serif`;
        const tw = Math.min(W * 0.47, ctx.measureText(label).width + 12);
        const clampedX = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, cx));
        const offset = isMobile ? 22 : 28;
        const labelY = p.gy <= 2 ? cy + offset : cy - offset;

        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        roundRect(ctx, clampedX - tw / 2, labelY - 10, tw, 20, 6, true, true);
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(label, clampedX, labelY + 1, tw - 8);
      });

      snake.forEach((seg, idx) => {
        const pad = idx === 0 ? 2 : 4;
        ctx.fillStyle = idx === 0 ? "#34d399" : "#10b981";
        roundRect(
          ctx,
          seg.x * CELL + pad,
          seg.y * CELL + pad,
          CELL - pad * 2,
          CELL - pad * 2,
          7,
          true,
          false
        );
      });
    }

    function stepSnake() {
      if (ended) return;
      dir = nextDir;
      const head = {
        x: (snake[0].x + dir.x + COLS) % COLS,
        y: (snake[0].y + dir.y + ROWS) % ROWS
      };
      snake.unshift(head);
      snake.pop();

      for (const p of pills) {
        if (head.x === p.gx && head.y === p.gy) {
          ended = true;
          window.arcadeAudio.playAction();
          onDone(p.opt.zh === q.target.zh, false, p.opt.zh);
          return;
        }
      }

      drawBoard();
      stepTimeout = setTimeout(stepSnake, getProfile().snakeStepMs);
    }

    drawBoard();
    stepTimeout = setTimeout(stepSnake, 700);

    const timerInterval = setInterval(() => {
      const now = performance.now();
      elapsedMs += now - lastTick;
      lastTick = now;
      const durationMs = getProfile().snakeDurationMs;
      el.timerBar.style.width = `${Math.max(0, 100 - (elapsedMs / durationMs) * 100)}%`;
      if (elapsedMs >= durationMs && !ended) {
        ended = true;
        onDone(false, true);
      }
    }, 60);

    return () => {
      ended = true;
      clearTimeout(stepTimeout);
      clearInterval(timerInterval);
      canvas.removeEventListener("pointerdown", onSwipeStart);
      canvas.removeEventListener("pointerup", onSwipeEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }

  // =========================================================================
  // 關卡四：接水果（Fruit Catcher，英翻中）— 大圖大字＋真隨機洗牌袋演算法
  // =========================================================================
  function mountFruitCatcher(q, onDone) {
    const isMobile = window.innerWidth <= 680;
    const arenaInnerW = Math.max(296, (el.gameArena.clientWidth || 350) - (isMobile ? 16 : 32));
    const W = isMobile ? Math.min(420, arenaInnerW) : 760;
    const H = isMobile ? 290 : 360;
    const FRUITS = ["🍎", "🍊", "🍋", "🍇", "🍓", "🍑"];
    let elapsedMs = 0;
    let prevNow = performance.now();
    let ended = false;
    let rafId = null;

    el.gameArena.innerHTML = `
      <div class="arcade-canvas-wrap">
        <canvas class="arcade-canvas"></canvas>
        <div class="touch-controls">
          <button type="button" class="ctrl-btn" id="fruit-left">◀ 左移果籃</button>
          <button type="button" class="ctrl-btn" id="fruit-right">右移果籃 ▶</button>
        </div>
      </div>
    `;

    const canvas = el.gameArena.querySelector("canvas");
    const ctx = setupHiDPICanvas(canvas, W, H);

    let basketX = W / 2;
    const basketW = isMobile ? 112 : 146;
    const basketY = H - (isMobile ? 34 : 40);
    let moveLeft = false;
    let moveRight = false;

    const falling = [];
    let sinceSpawnMs = 9999;

    // 真隨機洗牌袋（Shuffle Bag）：每 4 顆水果必定是 4 個選項的隨機排列，第 1~4 顆出現正解機率完全均等 (各 25%)！
    let optionBag = [];
    let emojiBag = [];
    let laneBag = [];
    let lastSpawnedEn = null;

    const emojiFontPx = isMobile ? 34 : 38;
    const labelFontPx = isMobile ? 17 : 18.5;
    const labelBoxH = isMobile ? 31 : 34;

    function spawnFruit() {
      if (optionBag.length === 0) {
        optionBag = shuffle(q.options);
        if (optionBag.length > 1 && optionBag[0].en === lastSpawnedEn) {
          [optionBag[0], optionBag[optionBag.length - 1]] = [
            optionBag[optionBag.length - 1],
            optionBag[0]
          ];
        }
      }
      if (emojiBag.length === 0) {
        emojiBag = shuffle(FRUITS);
      }
      if (laneBag.length === 0) {
        laneBag = shuffle([0, 1, 2]);
      }

      const chosenOpt = optionBag.shift();
      lastSpawnedEn = chosenOpt.en;
      const emoji = emojiBag.shift();
      const lane = laneBag.shift();

      ctx.font = `900 ${labelFontPx}px 'Microsoft JhengHei', sans-serif`;
      const boxW = Math.min(W - 20, Math.max(isMobile ? 88 : 104, ctx.measureText(chosenOpt.zh).width + 24));
      const minX = boxW / 2 + 8;
      const maxX = Math.max(minX, W - boxW / 2 - 8);
      const span = maxX - minX;
      const zoneW = span / 3;
      const spawnX = minX + lane * zoneW + Math.random() * zoneW;

      falling.push({
        opt: chosenOpt,
        emoji,
        boxW,
        x: spawnX,
        y: 34,
        speedFactor: (isMobile ? 0.85 : 0.92) + Math.random() * 0.2
      });
      sinceSpawnMs = 0;
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      basketX = Math.max(basketW / 2 + 6, Math.min(W - basketW / 2 - 6, x));
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") moveLeft = true;
      if (k === "arrowright" || k === "d") moveRight = true;
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") moveLeft = false;
      if (k === "arrowright" || k === "d") moveRight = false;
    }

    const btnLeft = document.getElementById("fruit-left");
    const btnRight = document.getElementById("fruit-right");
    btnLeft.addEventListener("pointerdown", () => (moveLeft = true));
    btnLeft.addEventListener("pointerup", () => (moveLeft = false));
    btnLeft.addEventListener("pointerleave", () => (moveLeft = false));
    btnRight.addEventListener("pointerdown", () => (moveRight = true));
    btnRight.addEventListener("pointerup", () => (moveRight = false));
    btnRight.addEventListener("pointerleave", () => (moveRight = false));

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      elapsedMs += dt * 1000;
      sinceSpawnMs += dt * 1000;

      const prof = getProfile();
      el.timerBar.style.width = `${Math.max(0, 100 - (elapsedMs / prof.fruitDurationMs) * 100)}%`;
      if (elapsedMs >= prof.fruitDurationMs) {
        ended = true;
        onDone(false, true);
        return;
      }

      if (sinceSpawnMs >= prof.fruitSpawnMs) {
        spawnFruit();
      }

      if (moveLeft) basketX = Math.max(basketW / 2 + 6, basketX - prof.basketSpeedPx * dt);
      if (moveRight) basketX = Math.min(W - basketW / 2 - 6, basketX + prof.basketSpeedPx * dt);

      ctx.clearRect(0, 0, W, H);

      ctx.fillStyle = "#14532d";
      ctx.fillRect(0, 0, W, 24);
      for (let cx = 28; cx < W + 20; cx += 56) {
        ctx.beginPath();
        ctx.arc(cx, 22, 19, 0, Math.PI * 2);
        ctx.fillStyle = "#15803d";
        ctx.fill();
      }

      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        f.y += prof.fruitSpeedPx * f.speedFactor * dt;

        ctx.font = `${emojiFontPx}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(f.emoji, f.x, f.y);

        const tagTop = f.y + (isMobile ? 19 : 21);
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 2.2;
        roundRect(ctx, f.x - f.boxW / 2, tagTop, f.boxW, labelBoxH, 9, true, true);

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${labelFontPx}px 'Microsoft JhengHei', sans-serif`;
        ctx.fillText(f.opt.zh, f.x, tagTop + labelBoxH / 2 + 1, f.boxW - 12);

        if (
          tagTop + labelBoxH >= basketY - 4 &&
          f.y <= basketY + 26 &&
          Math.abs(f.x - basketX) <= basketW / 2 + 16
        ) {
          ended = true;
          window.arcadeAudio.playAction();
          onDone(f.opt.zh === q.target.zh, false, f.opt.zh);
          return;
        }

        if (f.y > H + 50) {
          falling.splice(i, 1);
        }
      }

      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(basketX - basketW / 2, basketY);
      ctx.lineTo(basketX + basketW / 2, basketY);
      ctx.lineTo(basketX + basketW / 2 - 12, basketY + 28);
      ctx.lineTo(basketX - basketW / 2 + 12, basketY + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = `900 ${isMobile ? 13.5 : 14.5}px 'Microsoft JhengHei', sans-serif`;
      ctx.fillText("🧺 接字果籃", basketX, basketY + 15);

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // =========================================================================
  // 事件綁定與初始化
  // =========================================================================
  function init() {
    populateUnitOptions();
    applyPresetRange("all");
    setSpeedMode("slow");

    el.speedBtns.forEach((btn) => {
      btn.addEventListener("click", () => setSpeedMode(btn.dataset.speed));
    });

    el.selectGrade.addEventListener("change", () => {
      state.gradeKey = el.selectGrade.value;
      populateUnitOptions();
      applyPresetRange(state.preset === "custom" ? "all" : state.preset);
    });

    el.selectUnit.addEventListener("change", () => {
      state.unitKey = el.selectUnit.value;
      applyPresetRange(state.preset === "custom" ? "all" : state.preset);
    });

    el.presetChips.forEach((chip) => {
      chip.addEventListener("click", () => applyPresetRange(chip.dataset.preset));
    });

    [el.inputStartIdx, el.inputEndIdx].forEach((inp) => {
      inp.addEventListener("input", () => {
        state.preset = "custom";
        el.presetChips.forEach((c) => c.classList.toggle("active", c.dataset.preset === "custom"));
        refreshPreview();
      });
    });

    el.inputPlayerName.addEventListener("input", () => {
      el.nameError.classList.add("hidden");
    });

    el.btnBgmToggle.addEventListener("click", () => {
      const enabled = window.arcadeAudio.toggleMute();
      el.btnBgmToggle.textContent = enabled ? "🔊 緊張配樂：開" : "🔇 緊張配樂：關";
      if (enabled && !el.screenStage.classList.contains("hidden")) {
        window.arcadeAudio.startBgm(state.currentStageId, state.speedMode);
      }
    });

    el.setupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameRes = window.validateChallengerName(el.inputPlayerName.value);
      if (!nameRes.valid) {
        el.nameError.textContent = nameRes.message;
        el.nameError.classList.remove("hidden");
        el.inputPlayerName.focus();
        window.arcadeAudio.playWrong();
        return;
      }
      el.nameError.classList.add("hidden");

      if (!refreshPreview()) {
        window.arcadeAudio.playWrong();
        return;
      }

      const unitPool = getUnitWords(state.gradeKey, state.unitKey);
      const s = parseInt(el.inputStartIdx.value, 10);
      const ed = parseInt(el.inputEndIdx.value, 10);

      state.playerName = nameRes.cleanName;
      state.startIdx = s;
      state.endIdx = ed;
      state.selectedWords = unitPool.slice(s - 1, ed);
      state.gradeAllWords = getUnitWords(state.gradeKey, "ALL");
      state.bestStars = { 1: null, 2: null, 3: null, 4: null };

      window.arcadeAudio.ensureContext();
      window.arcadeAudio.playCorrect();
      updateHudAndLobby();
      showScreen(el.screenLobby);
    });

    el.startStageBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        startStage(Number(btn.dataset.stage));
      });
    });

    el.btnChangeRange.addEventListener("click", () => {
      stopActiveStage();
      showScreen(el.screenSetup);
    });

    el.btnViewCert.addEventListener("click", () => openSummaryScreen());
    el.btnSummaryBack.addEventListener("click", () => showScreen(el.screenLobby));

    el.btnQuitStage.addEventListener("click", () => {
      stopActiveStage();
      showScreen(el.screenLobby);
    });

    if (el.btnRetrySync) {
      el.btnRetrySync.addEventListener("click", () => {
        if (window.scoreReporter) {
          window.scoreReporter.retryLast(updateSyncStatusUi);
        }
      });
    }

    el.btnBackLobby.addEventListener("click", () => {
      stopActiveStage();
      showScreen(el.screenLobby);
    });
  }

  init();
})();
