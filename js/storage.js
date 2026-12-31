/**
 * 本地持久化存储模块（基于浏览器 localStorage，无需后端）
 * 负责保存：词条掌握状态、一词多题答题与错题本记录、方案选型闯关战绩、主题与阅读偏好
 */

(function () {
  const STORAGE_KEY = 'ai_jargon_decoder_state_v1';

  const DEFAULT_STATE = {
    // { [conceptId]: 'unlearned' | 'fuzzy' | 'mastered' }
    statuses: {},
    // 兼容旧版单题结构（自动迁移到 questionRecords）
    quizRecords: {},
    // 新版一词多题与错题本：{ [questionId]: { selectedIndex, isCorrect, wrongCount, inWrongBook, updatedAt } }
    questionRecords: {},
    // 方案选型模拟器：{ [scenarioId]: { selectedOptionId, isCorrect, attempts, updatedAt } }
    scenarioRecords: {},
    // 错题本答对后是否自动移出
    autoRemoveWrong: true,
    // 'light' | 'dark'
    theme: null,
    // 'plain' | 'deep'
    readingMode: 'plain'
  };

  function safeParse(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return {
          ...DEFAULT_STATE,
          statuses: {},
          quizRecords: {},
          questionRecords: {},
          scenarioRecords: {}
        };
      }

      const legacyQuizRecords =
        parsed.quizRecords && typeof parsed.quizRecords === 'object' ? parsed.quizRecords : {};
      const questionRecords =
        parsed.questionRecords && typeof parsed.questionRecords === 'object'
          ? { ...parsed.questionRecords }
          : {};

      // 向后兼容：把旧版单题记录平滑迁移到 `${conceptId}-q1`
      Object.keys(legacyQuizRecords).forEach((conceptId) => {
        const qid = `${conceptId}-q1`;
        if (!questionRecords[qid]) {
          const old = legacyQuizRecords[conceptId];
          if (old && typeof old === 'object') {
            questionRecords[qid] = {
              selectedIndex: typeof old.selectedIndex === 'number' ? old.selectedIndex : null,
              isCorrect: typeof old.isCorrect === 'boolean' ? old.isCorrect : null,
              wrongCount: Number(old.wrongCount) || 0,
              inWrongBook: Boolean(old.hasWrong),
              updatedAt: old.updatedAt || Date.now()
            };
          }
        }
      });

      return {
        statuses: parsed.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
        quizRecords: legacyQuizRecords,
        questionRecords,
        scenarioRecords:
          parsed.scenarioRecords && typeof parsed.scenarioRecords === 'object'
            ? parsed.scenarioRecords
            : {},
        autoRemoveWrong:
          typeof parsed.autoRemoveWrong === 'boolean' ? parsed.autoRemoveWrong : true,
        theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : null,
        readingMode: parsed.readingMode === 'deep' ? 'deep' : 'plain'
      };
    } catch {
      return {
        ...DEFAULT_STATE,
        statuses: {},
        quizRecords: {},
        questionRecords: {},
        scenarioRecords: {}
      };
    }
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          ...DEFAULT_STATE,
          statuses: {},
          quizRecords: {},
          questionRecords: {},
          scenarioRecords: {}
        };
      }
      return safeParse(raw);
    } catch {
      return {
        ...DEFAULT_STATE,
        statuses: {},
        quizRecords: {},
        questionRecords: {},
        scenarioRecords: {}
      };
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('无法写入 localStorage:', err);
    }
  }

  function getConceptQuizzes(concept) {
    if (!concept) return [];
    if (Array.isArray(concept.quizzes) && concept.quizzes.length > 0) {
      return concept.quizzes.map((q, idx) => ({
        id: q.id || `${concept.id}-q${idx + 1}`,
        type: q.type || '场景实战',
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation
      }));
    }
    if (concept.quiz) {
      return [
        {
          id: `${concept.id}-q1`,
          type: '场景实战',
          question: concept.quiz.question,
          options: concept.quiz.options,
          correctIndex: concept.quiz.correctIndex,
          explanation: concept.quiz.explanation
        }
      ];
    }
    return [];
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

  /**
   * 记录任意一道题的作答结果（同时服务详情抽屉随堂测 & 综合刷题）
   * options.autoRemoveIfCorrect: 答对时是否自动移出错题本（默认读取 state.autoRemoveWrong）
   */
  function recordQuestionAnswer(state, questionId, selectedIndex, isCorrect, options = {}) {
    const prev = state.questionRecords[questionId] || {
      wrongCount: 0,
      inWrongBook: false
    };

    const shouldAutoRemove =
      typeof options.autoRemoveIfCorrect === 'boolean'
        ? options.autoRemoveIfCorrect
        : state.autoRemoveWrong;

    let nextInWrongBook = prev.inWrongBook;
    if (!isCorrect) {
      nextInWrongBook = true;
    } else if (shouldAutoRemove) {
      nextInWrongBook = false;
    }

    const nextRecord = {
      selectedIndex,
      isCorrect,
      wrongCount: isCorrect ? prev.wrongCount : prev.wrongCount + 1,
      inWrongBook: nextInWrongBook,
      updatedAt: Date.now()
    };

    const next = {
      ...state,
      questionRecords: {
        ...state.questionRecords,
        [questionId]: nextRecord
      }
    };
    saveState(next);
    return next;
  }

  function clearQuestionAttempt(state, questionId) {
    const prev = state.questionRecords[questionId];
    if (!prev) return state;
    const next = {
      ...state,
      questionRecords: {
        ...state.questionRecords,
        [questionId]: {
          ...prev,
          selectedIndex: null,
          isCorrect: null
        }
      }
    };
    saveState(next);
    return next;
  }

  function setWrongBookMembership(state, questionId, inWrongBook) {
    const prev = state.questionRecords[questionId] || {
      selectedIndex: null,
      isCorrect: null,
      wrongCount: inWrongBook ? 1 : 0,
      inWrongBook: false
    };
    const next = {
      ...state,
      questionRecords: {
        ...state.questionRecords,
        [questionId]: {
          ...prev,
          inWrongBook: Boolean(inWrongBook),
          updatedAt: Date.now()
        }
      }
    };
    saveState(next);
    return next;
  }

  function setAutoRemoveWrong(state, enabled) {
    const next = {
      ...state,
      autoRemoveWrong: Boolean(enabled)
    };
    saveState(next);
    return next;
  }

  function clearAllWrongBook(state) {
    const nextRecords = {};
    Object.keys(state.questionRecords).forEach((qid) => {
      nextRecords[qid] = {
        ...state.questionRecords[qid],
        inWrongBook: false
      };
    });
    const next = {
      ...state,
      questionRecords: nextRecords
    };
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

  function resetProgress(state) {
    const next = {
      ...DEFAULT_STATE,
      statuses: {},
      quizRecords: {},
      questionRecords: {},
      scenarioRecords: {},
      autoRemoveWrong: state.autoRemoveWrong,
      theme: state.theme,
      readingMode: state.readingMode
    };
    saveState(next);
    return next;
  }

  window.LearningStorage = {
    loadState,
    saveState,
    getConceptQuizzes,
    getStatus,
    setStatus,
    recordQuestionAnswer,
    clearQuestionAttempt,
    setWrongBookMembership,
    setAutoRemoveWrong,
    clearAllWrongBook,
    recordScenarioAnswer,
    clearScenarioAnswer,
    resetScenarioProgress,
    setTheme,
    setReadingMode,
    resetProgress
  };
})();
