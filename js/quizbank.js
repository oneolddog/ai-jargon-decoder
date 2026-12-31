/**
 * 综合刷题与错题本模块（独立视图）
 * 功能：
 * 1. 随机抽 10 题快测（题目顺序 + 选项顺序双重打乱，彻底防背位置）
 * 2. 只刷错题本（自动收录所有答错的题，支持答对后自动移出或手动控制）
 * 3. 按模块专项抽题快测
 * 4. 每道题解析区提供“回去重看这个词条”直达按钮
 */

(function () {
  const CONCEPTS = window.AI_CONCEPTS || [];
  const CATEGORIES = window.AI_CATEGORIES || [];
  const Storage = window.LearningStorage;

  const LETTERS = ['A', 'B', 'C', 'D'];
  const categoryMap = new Map(CATEGORIES.map((c) => [c.id, c]));

  // 从全部词条展平所有题目（兼容 quizzes 数组与旧版单题 quiz）
  function buildQuestionPool() {
    const pool = [];
    CONCEPTS.forEach((concept) => {
      const list = Storage.getConceptQuizzes(concept);
      list.forEach((q) => {
        pool.push({
          ...q,
          conceptId: concept.id,
          conceptTerm: concept.term,
          conceptOneLiner: concept.oneLiner,
          category: concept.category
        });
      });
    });
    return pool;
  }

  const ALL_QUESTIONS = buildQuestionPool();

  let callbacks = {
    getState: () => Storage.loadState(),
    setState: () => {},
    onJumpToConcept: () => {},
    onDataChanged: () => {},
    showToast: () => {}
  };

  // 当前刷题会话状态
  const session = {
    mode: 'random10', // 'random10' | 'wrong' | 'category'
    selectedCategory: 'all',
    items: [], // [{ q, shuffledOptions: [{ text, origIdx }], chosenOrigIdx: null|number, wasInWrongBefore: boolean }]
    currentIdx: 0,
    finished: false
  };

  const els = {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function makeSessionItem(q, state) {
    const shuffledOptions = shuffleArray(
      q.options.map((text, origIdx) => ({ text, origIdx }))
    );
    const rec = (state.questionRecords || {})[q.id];
    return {
      q,
      shuffledOptions,
      chosenOrigIdx: null,
      wasInWrongBefore: Boolean(rec && rec.inWrongBook)
    };
  }

  function getWrongQuestions(state) {
    const records = state.questionRecords || {};
    return ALL_QUESTIONS.filter((q) => Boolean(records[q.id] && records[q.id].inWrongBook));
  }

  function startSession(mode, categoryId = 'all') {
    const state = callbacks.getState();
    session.mode = mode;
    session.selectedCategory = categoryId;
    session.currentIdx = 0;
    session.finished = false;

    let candidates = [];
    if (mode === 'wrong') {
      candidates = shuffleArray(getWrongQuestions(state));
    } else if (mode === 'category' && categoryId !== 'all') {
      candidates = shuffleArray(ALL_QUESTIONS.filter((q) => q.category === categoryId)).slice(0, 10);
    } else {
      // 随机 10 题快测：优先从全库随机抽 10 题
      candidates = shuffleArray(ALL_QUESTIONS).slice(0, Math.min(10, ALL_QUESTIONS.length));
    }

    session.items = candidates.map((q) => makeSessionItem(q, state));
    render();
  }

  function cacheElements() {
    els.totalPoolCount = document.getElementById('quizBankTotalCount');
    els.answeredCorrectCount = document.getElementById('quizBankCorrectCount');
    els.wrongBookCount = document.getElementById('quizBankWrongCount');
    els.autoRemoveToggle = document.getElementById('autoRemoveWrongToggle');

    els.startRandom10Btn = document.getElementById('startRandom10Btn');
    els.startWrongBookBtn = document.getElementById('startWrongBookBtn');
    els.wrongBtnBadge = document.getElementById('wrongBtnBadge');
    els.categoryQuizChips = document.getElementById('categoryQuizChips');

    els.sessionContainer = document.getElementById('quizSessionContainer');
  }

  function renderStatsAndControls() {
    const state = callbacks.getState();
    const records = state.questionRecords || {};
    const wrongList = getWrongQuestions(state);
    let answeredCorrect = 0;

    ALL_QUESTIONS.forEach((q) => {
      const rec = records[q.id];
      if (rec && rec.isCorrect === true) answeredCorrect += 1;
    });

    els.totalPoolCount.textContent = `${ALL_QUESTIONS.length} 题`;
    els.answeredCorrectCount.textContent = `${answeredCorrect} 题`;
    els.wrongBookCount.textContent = `${wrongList.length} 题`;
    els.wrongBtnBadge.textContent = String(wrongList.length);
    els.autoRemoveToggle.checked = Boolean(state.autoRemoveWrong);

    // 激活态
    els.startRandom10Btn.classList.toggle('is-mode-active', session.mode === 'random10');
    els.startWrongBookBtn.classList.toggle('is-mode-active', session.mode === 'wrong');

    // 模块专项刷题芯片
    els.categoryQuizChips.innerHTML = CATEGORIES.map((cat) => {
      const count = ALL_QUESTIONS.filter((q) => q.category === cat.id).length;
      const active = session.mode === 'category' && session.selectedCategory === cat.id;
      return `
        <button
          type="button"
          class="filter-chip ${active ? 'active' : ''}"
          data-quiz-cat="${escapeHtml(cat.id)}"
        >
          <span>${escapeHtml(cat.name)}</span>
          <span class="chip-count">${count} 题</span>
        </button>
      `;
    }).join('');
  }

  function renderSummaryCard() {
    const total = session.items.length;
    const correctItems = session.items.filter((it) => it.chosenOrigIdx === it.q.correctIndex);
    const wrongItems = session.items.filter((it) => it.chosenOrigIdx !== it.q.correctIndex);
    const pct = total > 0 ? Math.round((correctItems.length / total) * 100) : 0;

    const wrongSummaryHtml =
      wrongItems.length === 0
        ? '<p class="quiz-summary-perfect">🎉 满分通关！这一轮的 AI 概念坑点你全部稳稳避开了！</p>'
        : `
          <div class="quiz-summary-wrong-list">
            <h4>📕 本轮答错的题目（已自动收录进错题本）</h4>
            <ul>
              ${wrongItems
                .map(
                  (it) => `
                  <li>
                    <div class="summary-wrong-info">
                      <span class="scenario-tag-pill">${escapeHtml(it.q.conceptTerm)}</span>
                      <span>${escapeHtml(it.q.question)}</span>
                    </div>
                    <button type="button" class="btn-ghost-sm" data-qb-jump="${escapeHtml(it.q.conceptId)}">
                      重看词条 →
                    </button>
                  </li>
                `
                )
                .join('')}
            </ul>
          </div>
        `;

    els.sessionContainer.innerHTML = `
      <div class="quiz-summary-card">
        <div class="quiz-summary-head">
          <span class="module-stage-badge accent-indigo">本轮刷题结算</span>
          <h3>本次答对 ${correctItems.length} / ${total} 题（正确率 ${pct}%）</h3>
        </div>
        ${wrongSummaryHtml}
        <div class="quiz-summary-actions">
          <button type="button" class="btn-primary" data-qb-restart="random10">🎲 再来一组随机 10 题</button>
          ${
            wrongItems.length > 0
              ? '<button type="button" class="btn-ghost-sm" data-qb-restart="wrong">📕 立刻重刷错题本</button>'
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderSession() {
    if (session.items.length === 0) {
      if (session.mode === 'wrong') {
        els.sessionContainer.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true">🎉</div>
            <h3>错题本空空如也！</h3>
            <p>你当前没有待消灭的错题。去来一组「随机 10 题快测」检验一下实力吧！</p>
            <button type="button" class="btn-primary" data-qb-restart="random10">🎲 开始随机 10 题快测</button>
          </div>
        `;
      } else {
        els.sessionContainer.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true">📝</div>
            <h3>暂无可用题目</h3>
            <p>请点击上方按钮重新抽题。</p>
          </div>
        `;
      }
      return;
    }

    if (session.finished) {
      renderSummaryCard();
      return;
    }

    const item = session.items[session.currentIdx];
    const q = item.q;
    const cat = categoryMap.get(q.category);
    const hasAnswered = item.chosenOrigIdx !== null;
    const isCorrect = hasAnswered && item.chosenOrigIdx === q.correctIndex;
    const state = callbacks.getState();
    const rec = (state.questionRecords || {})[q.id];
    const currentlyInWrong = Boolean(rec && rec.inWrongBook);

    const modeTitle =
      session.mode === 'wrong'
        ? '📕 错题本专项消灭'
        : session.mode === 'category'
          ? `📚 ${session.selectedCategory} 专项快测`
          : '🎲 随机 10 题快测（题目与选项已打乱）';

    const dotsHtml = session.items
      .map((it, idx) => {
        let cls = '';
        if (it.chosenOrigIdx !== null) {
          cls = it.chosenOrigIdx === it.q.correctIndex ? 'is-pass' : 'is-fail';
        }
        const active = idx === session.currentIdx ? 'is-active' : '';
        return `
          <button type="button" class="stepper-pill ${cls} ${active}" data-qb-goto="${idx}">
            <span>${idx + 1}</span>
          </button>
        `;
      })
      .join('');

    const optionsHtml = item.shuffledOptions
      .map((opt, displayIdx) => {
        let cls = '';
        if (hasAnswered) {
          if (opt.origIdx === q.correctIndex) {
            cls = 'is-correct';
          } else if (opt.origIdx === item.chosenOrigIdx && !isCorrect) {
            cls = 'is-wrong';
          }
        }
        return `
          <button
            type="button"
            class="quiz-option ${cls}"
            data-qb-choose="${opt.origIdx}"
            ${hasAnswered ? 'disabled' : ''}
          >
            <span class="quiz-opt-letter">${LETTERS[displayIdx] || displayIdx + 1}</span>
            <span>${escapeHtml(opt.text)}</span>
          </button>
        `;
      })
      .join('');

    // 找到正确答案在当前打乱顺序中的展示字母
    const correctDisplayIdx = item.shuffledOptions.findIndex(
      (opt) => opt.origIdx === q.correctIndex
    );
    const correctLetter = LETTERS[correctDisplayIdx] || '';

    let feedbackHtml = '';
    if (hasAnswered) {
      let wrongActionHtml = '';
      if (isCorrect && item.wasInWrongBefore) {
        if (!currentlyInWrong) {
          wrongActionHtml = `
            <span class="quiz-status-pill quiz-status-correct">✓ 已自动移出错题本</span>
            <button type="button" class="btn-ghost-sm" data-qb-keep-wrong="${escapeHtml(q.id)}">
              保留在错题本继续练
            </button>
          `;
        } else {
          wrongActionHtml = `
            <button type="button" class="btn-success-sm" data-qb-remove-wrong="${escapeHtml(q.id)}">
              ✓ 确认移出错题本
            </button>
          `;
        }
      } else if (isCorrect && currentlyInWrong) {
        wrongActionHtml = `
          <button type="button" class="btn-success-sm" data-qb-remove-wrong="${escapeHtml(q.id)}">
            ✓ 确认移出错题本
          </button>
        `;
      }

      feedbackHtml = `
        <div class="quiz-feedback ${isCorrect ? 'feedback-correct' : 'feedback-wrong'}">
          <div class="quiz-feedback-title">
            ${
              isCorrect
                ? '✅ 回答正确！掌握得很扎实'
                : `❌ 选错了，正确答案是 ${correctLetter}（已自动收入错题本）`
            }
          </div>
          <p class="quiz-explanation">${escapeHtml(q.explanation)}</p>
          <div class="quiz-feedback-actions">
            <button type="button" class="btn-primary btn-sm" data-qb-jump="${escapeHtml(q.conceptId)}">
              📖 回去重看「${escapeHtml(q.conceptTerm)}」
            </button>
            ${wrongActionHtml}
          </div>
        </div>
      `;
    }

    const isLast = session.currentIdx === session.items.length - 1;
    const allDone = session.items.every((it) => it.chosenOrigIdx !== null);

    els.sessionContainer.innerHTML = `
      <div class="qb-top-bar">
        <span class="qb-mode-label">${escapeHtml(modeTitle)}</span>
        <button type="button" class="btn-ghost-sm" data-qb-reshuffle="1">🔄 重新抽一组</button>
      </div>

      <div class="scenario-stepper qb-stepper">${dotsHtml}</div>

      <div class="scenario-card qb-card">
        <div class="scenario-meta">
          <div class="scenario-meta-left">
            <span class="scenario-index-badge">第 ${session.currentIdx + 1} / ${session.items.length} 题</span>
            <span class="category-pill accent-${cat ? cat.accent : 'indigo'}">${escapeHtml(q.category)}</span>
            <span class="scenario-tag-pill">${escapeHtml(q.type)}</span>
          </div>
          ${
            currentlyInWrong
              ? '<span class="wrong-badge">错题本收录中</span>'
              : ''
          }
        </div>

        <p class="qb-question-text">${escapeHtml(q.question)}</p>

        <div class="quiz-options">${optionsHtml}</div>

        ${feedbackHtml}

        <div class="scenario-nav-footer">
          <button type="button" class="btn-ghost-sm" data-qb-nav="prev" ${session.currentIdx === 0 ? 'disabled' : ''}>
            ← 上一题
          </button>
          <div class="scenario-nav-right">
            ${
              allDone || (isLast && hasAnswered)
                ? '<button type="button" class="btn-primary btn-sm" data-qb-finish="1">查看本轮结算 →</button>'
                : `<button type="button" class="btn-primary btn-sm" data-qb-nav="next" ${isLast ? 'disabled' : ''}>下一题 →</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (!els.sessionContainer) return;
    renderStatsAndControls();
    renderSession();
  }

  function bindEvents() {
    els.startRandom10Btn.addEventListener('click', () => {
      startSession('random10');
      callbacks.showToast('已随机抽取 10 题并打乱选项顺序');
    });

    els.startWrongBookBtn.addEventListener('click', () => {
      startSession('wrong');
    });

    els.autoRemoveToggle.addEventListener('change', (e) => {
      const next = Storage.setAutoRemoveWrong(callbacks.getState(), e.target.checked);
      callbacks.setState(next);
      callbacks.showToast(
        e.target.checked ? '已开启：错题答对后自动移出错题本' : '已切换：答对后由你手动确认移出'
      );
    });

    els.categoryQuizChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quiz-cat]');
      if (!btn) return;
      const catId = btn.getAttribute('data-quiz-cat');
      startSession('category', catId);
    });

    els.sessionContainer.addEventListener('click', (e) => {
      const chooseBtn = e.target.closest('[data-qb-choose]');
      if (chooseBtn && !chooseBtn.disabled) {
        const item = session.items[session.currentIdx];
        if (!item || item.chosenOrigIdx !== null) return;

        const origIdx = Number(chooseBtn.getAttribute('data-qb-choose'));
        item.chosenOrigIdx = origIdx;
        const isCorrect = origIdx === item.q.correctIndex;
        const nextState = Storage.recordQuestionAnswer(
          callbacks.getState(),
          item.q.id,
          origIdx,
          isCorrect
        );
        callbacks.setState(nextState);
        callbacks.onDataChanged();
        render();
        return;
      }

      const gotoBtn = e.target.closest('[data-qb-goto]');
      if (gotoBtn) {
        session.currentIdx = Number(gotoBtn.getAttribute('data-qb-goto'));
        renderSession();
        return;
      }

      const navBtn = e.target.closest('[data-qb-nav]');
      if (navBtn && !navBtn.disabled) {
        const dir = navBtn.getAttribute('data-qb-nav');
        if (dir === 'prev' && session.currentIdx > 0) session.currentIdx -= 1;
        if (dir === 'next' && session.currentIdx < session.items.length - 1) session.currentIdx += 1;
        renderSession();
        return;
      }

      const finishBtn = e.target.closest('[data-qb-finish]');
      if (finishBtn) {
        session.finished = true;
        renderSession();
        return;
      }

      const reshuffleBtn = e.target.closest('[data-qb-reshuffle]');
      if (reshuffleBtn) {
        startSession(session.mode, session.selectedCategory);
        callbacks.showToast('已重新洗牌抽题');
        return;
      }

      const restartBtn = e.target.closest('[data-qb-restart]');
      if (restartBtn) {
        startSession(restartBtn.getAttribute('data-qb-restart'));
        return;
      }

      const removeWrongBtn = e.target.closest('[data-qb-remove-wrong]');
      if (removeWrongBtn) {
        const qid = removeWrongBtn.getAttribute('data-qb-remove-wrong');
        const nextState = Storage.setWrongBookMembership(callbacks.getState(), qid, false);
        callbacks.setState(nextState);
        callbacks.onDataChanged();
        render();
        callbacks.showToast('已移出错题本 🎉');
        return;
      }

      const keepWrongBtn = e.target.closest('[data-qb-keep-wrong]');
      if (keepWrongBtn) {
        const qid = keepWrongBtn.getAttribute('data-qb-keep-wrong');
        const nextState = Storage.setWrongBookMembership(callbacks.getState(), qid, true);
        callbacks.setState(nextState);
        callbacks.onDataChanged();
        render();
        callbacks.showToast('已保留在错题本中，下次继续巩固');
        return;
      }

      const jumpBtn = e.target.closest('[data-qb-jump]');
      if (jumpBtn) {
        const cid = jumpBtn.getAttribute('data-qb-jump');
        callbacks.onJumpToConcept(cid);
      }
    });
  }

  function init(opts) {
    callbacks = { ...callbacks, ...opts };
    cacheElements();
    bindEvents();
    startSession('random10');
  }

  function openWrongBookMode() {
    startSession('wrong');
  }

  function getStats() {
    const state = callbacks.getState();
    return {
      totalQuestions: ALL_QUESTIONS.length,
      wrongQuestionsCount: getWrongQuestions(state).length
    };
  }

  window.QuizBank = {
    init,
    render,
    openWrongBookMode,
    getStats
  };
})();
