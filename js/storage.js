/**
 * 本地持久化存储模块（基于浏览器 localStorage，无需后端）
 * 负责保存：词条掌握状态、随堂小测与错题记录、浅色/深色主题、默认阅读模式
 */

(function () {
  const STORAGE_KEY = 'ai_jargon_decoder_state_v1';

  const DEFAULT_STATE = {
    // { [conceptId]: 'unlearned' | 'fuzzy' | 'mastered' }
    statuses: {},
    // { [conceptId]: { selectedIndex: number, isCorrect: boolean, wrongCount: number, hasWrong: boolean, updatedAt: number } }
    quizRecords: {},
    // { [scenarioId]: { selectedOptionId: string, isCorrect: boolean, attempts: number, updatedAt: number } }
    scenarioRecords: {},
    // 'light' | 'dark'
    theme: null,
    // 'plain' | 'deep'
    readingMode: 'plain'
  };

  function safeParse(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATE };
      return {
        statuses: parsed.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
        quizRecords:
          parsed.quizRecords && typeof parsed.quizRecords === 'object' ? parsed.quizRecords : {},
        scenarioRecords:
          parsed.scenarioRecords && typeof parsed.scenarioRecords === 'object'
            ? parsed.scenarioRecords
            : {},
        theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : null,
        readingMode: parsed.readingMode === 'deep' ? 'deep' : 'plain'
      };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE, statuses: {}, quizRecords: {}, scenarioRecords: {} };
      return safeParse(raw);
    } catch {
      return { ...DEFAULT_STATE, statuses: {}, quizRecords: {}, scenarioRecords: {} };
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('无法写入 localStorage:', err);
    }
  }

  function getStatus(state, conceptId) {
    const val = state.statuses[conceptId];
    if (val === 'mastered' || val === 'fuzzy') return val;
    return 'unlearned';
  }

  function setStatus(state, conceptId, status) {
    const next = {
      ...state,
      statuses: {
        ...state.statuses,
        [conceptId]: status
      }
    };
    saveState(next);
    return next;
  }

  function recordQuizAnswer(state, conceptId, selectedIndex, isCorrect) {
    const prev = state.quizRecords[conceptId] || {
      wrongCount: 0,
      hasWrong: false
    };

    const nextRecord = {
      selectedIndex,
      isCorrect,
      wrongCount: isCorrect ? prev.wrongCount : prev.wrongCount + 1,
      // 如果答错则进入错题本；若之后答对则移出当前错题本（同时保留历史 wrongCount）
      hasWrong: !isCorrect,
      updatedAt: Date.now()
    };

    const next = {
      ...state,
      quizRecords: {
        ...state.quizRecords,
        [conceptId]: nextRecord
      }
    };
    saveState(next);
    return next;
  }

  function clearQuizAttempt(state, conceptId) {
    const prev = state.quizRecords[conceptId];
    if (!prev) return state;
    const nextRecords = { ...state.quizRecords };
    nextRecords[conceptId] = {
      ...prev,
      selectedIndex: null,
      isCorrect: null
    };
    const next = { ...state, quizRecords: nextRecords };
    saveState(next);
    return next;
  }

  function setTheme(state, theme) {
    const next = { ...state, theme };
    saveState(next);
    return next;
  }

  function setReadingMode(state, readingMode) {
    const next = { ...state, readingMode };
    saveState(next);
    return next;
  }

  function recordScenarioAnswer(state, scenarioId, selectedOptionId, isCorrect) {
    const prev = state.scenarioRecords[scenarioId] || { attempts: 0 };
    const next = {
      ...state,
      scenarioRecords: {
        ...state.scenarioRecords,
        [scenarioId]: {
          selectedOptionId,
          isCorrect,
          attempts: prev.attempts + 1,
          updatedAt: Date.now()
        }
      }
    };
    saveState(next);
    return next;
  }

  function clearScenarioAnswer(state, scenarioId) {
    if (!state.scenarioRecords[scenarioId]) return state;
    const nextRecords = { ...state.scenarioRecords };
    delete nextRecords[scenarioId];
    const next = { ...state, scenarioRecords: nextRecords };
    saveState(next);
    return next;
  }

  function resetScenarioProgress(state) {
    const next = {
      ...state,
      scenarioRecords: {}
    };
    saveState(next);
    return next;
  }

  function resetProgress(state) {
    const next = {
      ...DEFAULT_STATE,
      statuses: {},
      quizRecords: {},
      scenarioRecords: {},
      theme: state.theme,
      readingMode: state.readingMode
    };
    saveState(next);
    return next;
  }

  window.LearningStorage = {
    loadState,
    saveState,
    getStatus,
    setStatus,
    recordQuizAnswer,
    clearQuizAttempt,
    recordScenarioAnswer,
    clearScenarioAnswer,
    resetScenarioProgress,
    setTheme,
    setReadingMode,
    resetProgress
  };
})();
